import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashApiKey } from '@/lib/api-keys';
import { evaluateWorkspaceAlerts } from '@/lib/alert-engine';
import { calculateTraceCost } from '@/lib/pricing';

export async function POST(req: NextRequest) {
  const startTime = performance.now();

  try {
    // 1. Extract API key from Authorization header or x-api-key
    const authHeader = req.headers.get('authorization');
    const xApiKey = req.headers.get('x-api-key');

    let rawKey: string | null = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      rawKey = authHeader.substring(7).trim();
    } else if (xApiKey) {
      rawKey = xApiKey.trim();
    }

    if (!rawKey || !rawKey.startsWith('saas_live_')) {
      return NextResponse.json(
        { error: 'Unauthorized: Missing or invalid API key format (must start with saas_live_)' },
        { status: 401 }
      );
    }

    // 2. Hash key & look up active workspace
    const hashedKey = hashApiKey(rawKey);
    const apiKeyRecord = await db.apiKey.findUnique({
      where: { hashedKey },
      select: { id: true, workspaceId: true },
    });

    if (!apiKeyRecord) {
      return NextResponse.json(
        { error: 'Unauthorized: API key not recognized or revoked' },
        { status: 401 }
      );
    }

    // Update lastUsedAt asynchronously
    db.apiKey.update({
      where: { id: apiKeyRecord.id },
      data: { lastUsedAt: new Date() },
    }).catch((err) => console.error('[Ingest API] Failed to update lastUsedAt:', err));

    // 3. Parse request payload (supports single trace or array of traces)
    const body = await req.json();
    const rawTraces = Array.isArray(body?.traces) ? body.traces : (body ? [body] : []);

    if (rawTraces.length === 0) {
      return NextResponse.json(
        { error: 'Bad Request: No telemetry traces provided' },
        { status: 400 }
      );
    }

    // 4. Format and sanitize traces for database insertion
    const recordsToInsert = rawTraces.map((t: any) => {
      const promptTokens = Number(t.promptTokens ?? 0);
      const completionTokens = Number(t.completionTokens ?? 0);
      const suppliedCost = Number(t.costUsd ?? 0);
      const costUsd = suppliedCost > 0
        ? suppliedCost
        : calculateTraceCost(String(t.model || ''), promptTokens, completionTokens);

      return {
        workspaceId: apiKeyRecord.workspaceId,
        apiKeyId: apiKeyRecord.id,
        provider: String(t.provider || 'custom').toLowerCase(),
        model: String(t.model || 'unknown'),
        statusCode: Number(t.statusCode ?? 200),
        status: String(
          t.status ||
          (Number(t.statusCode ?? 200) === 429
            ? 'rate_limit'
            : Number(t.statusCode ?? 200) >= 400
            ? 'error'
            : 'success')
        ),
        latencyMs: Number(t.latencyMs ?? 0),
        promptTokens,
        completionTokens,
        totalTokens: Number(t.totalTokens ?? (promptTokens + completionTokens)),
        costUsd,
        schemaValid: t.schemaValid !== false,
        schemaErrors: t.schemaErrors ? (typeof t.schemaErrors === 'string' ? t.schemaErrors : JSON.stringify(t.schemaErrors)) : null,
        promptSnippet: t.promptSnippet ? String(t.promptSnippet).slice(0, 1000) : null,
        responseSnippet: t.responseSnippet ? String(t.responseSnippet).slice(0, 2000) : null,
        errorMessage: t.errorMessage ? String(t.errorMessage).slice(0, 1000) : null,
        metadata: t.metadata ? (typeof t.metadata === 'string' ? t.metadata : JSON.stringify(t.metadata)) : null,
        timestamp: t.timestamp ? new Date(t.timestamp) : new Date(),
        createdAt: t.timestamp ? new Date(t.timestamp) : new Date(),
      };
    });

    // Batch create traces in DB
    const result = await db.telemetryTrace.createMany({
      data: recordsToInsert,
    });

    // 5. Evaluate alerts asynchronously (non-blocking)
    evaluateWorkspaceAlerts(apiKeyRecord.workspaceId).catch((err) => {
      console.error('[Ingest API] Background alert check error:', err);
    });

    const elapsed = Math.round(performance.now() - startTime);

    return NextResponse.json({
      success: true,
      ingested: result.count,
      workspaceId: apiKeyRecord.workspaceId,
      processingTimeMs: elapsed,
    });
  } catch (error: any) {
    console.error('[Ingest API] Internal error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', details: error?.message },
      { status: 500 }
    );
  }
}
