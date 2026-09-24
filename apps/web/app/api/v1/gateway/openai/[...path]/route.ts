import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashApiKey } from '@/lib/api-keys';
import { calculateTraceCost } from '@/lib/pricing';
import {
  getCachedAuth,
  setCachedAuth,
  timingSafeKeyCompare,
  scrubSecrets,
  validateEndpointPath,
  checkIpAuthRateLimit,
  checkKeyThroughputRateLimit,
  readStreamWithLimit,
  PayloadTooLargeError,
} from '@/lib/gateway-security';

export const runtime = 'nodejs';

// ============================================================================
// CORS Helper (Fail-Closed Policy)
// ============================================================================

function getCorsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get('origin');
  if (!origin) return {}; // Server-to-server calls don't need CORS

  const allowedOrigins = [
    process.env.NEXTAUTH_URL,
    'http://localhost:3000',
    'https://llm-watchdog-web.vercel.app',
  ].filter(Boolean);

  if (allowedOrigins.some((allowed) => allowed && origin.startsWith(allowed))) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-watchdog-key, x-watchdog-tags',
      'Access-Control-Max-Age': '86400',
    };
  }

  // Fail-closed for unknown third-party browser origins
  return {};
}

export async function OPTIONS(req: NextRequest) {
  const corsHeaders = getCorsHeaders(req);
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

// ============================================================================
// Gateway POST Handler
// ============================================================================

export async function POST(
  req: NextRequest,
  { params }: { params: { path: string[] } }
) {
  const startTime = performance.now();
  const corsHeaders = getCorsHeaders(req);
  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';

  // 1. SSRF & Path Allowlist Check
  const { isValid, sanitizedPath } = validateEndpointPath(params.path);
  if (!isValid) {
    return NextResponse.json(
      { error: 'Bad Request: Invalid or unsupported AI gateway endpoint path' },
      { status: 400, headers: corsHeaders }
    );
  }

  // 2. Stream Byte-Counter Limit (Anti-Spoofing 10MB Guardrail)
  let rawBodyBytes: Uint8Array;
  try {
    rawBodyBytes = await readStreamWithLimit(req.body);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return NextResponse.json(
        { error: 'Payload Too Large: Request body exceeds 10MB limit' },
        { status: 413, headers: corsHeaders }
      );
    }
    return NextResponse.json(
      { error: 'Bad Request: Unable to read request stream' },
      { status: 400, headers: corsHeaders }
    );
  }

  let body: any = {};
  if (rawBodyBytes.length > 0) {
    try {
      const text = new TextDecoder().decode(rawBodyBytes);
      body = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: 'Bad Request: Invalid JSON body' },
        { status: 400, headers: corsHeaders }
      );
    }
  }

  // 3. Extract & Validate Watchdog Key
  const watchdogHeader = req.headers.get('x-watchdog-key') || req.headers.get('watchdog-api-key');
  let rawWatchdogKey = watchdogHeader?.trim() || '';

  // Fallback: If client passed Watchdog key in Authorization Bearer
  const authHeader = req.headers.get('authorization')?.trim() || '';
  if (!rawWatchdogKey && authHeader.startsWith('Bearer saas_live_')) {
    rawWatchdogKey = authHeader.substring(7).trim();
  }

  if (!rawWatchdogKey || !rawWatchdogKey.startsWith('saas_live_')) {
    if (!checkIpAuthRateLimit(clientIp)) {
      return NextResponse.json(
        { error: 'Too Many Requests: Rate limit exceeded for failed authentication' },
        { status: 429, headers: corsHeaders }
      );
    }
    return NextResponse.json(
      { error: 'Unauthorized: Missing or invalid x-watchdog-key header' },
      { status: 401, headers: corsHeaders }
    );
  }

  const hashedWatchdogKey = hashApiKey(rawWatchdogKey);

  // 4. Timing-Safe Key Verification with High-Speed Auth Cache
  let authRecord = getCachedAuth(hashedWatchdogKey);

  if (!authRecord) {
    const keyPrefix = rawWatchdogKey.substring(0, 16);
    const keyInDb = await db.apiKey.findFirst({
      where: { keyPrefix },
      select: {
        id: true,
        hashedKey: true,
        workspaceId: true,
        workspace: { select: { plan: true } },
      },
    });

    if (!keyInDb || !timingSafeKeyCompare(hashedWatchdogKey, keyInDb.hashedKey)) {
      if (!checkIpAuthRateLimit(clientIp)) {
        return NextResponse.json(
          { error: 'Too Many Requests: Rate limit exceeded for failed authentication' },
          { status: 429, headers: corsHeaders }
        );
      }
      return NextResponse.json(
        { error: 'Unauthorized: API key not recognized or revoked' },
        { status: 401, headers: corsHeaders }
      );
    }

    authRecord = {
      workspaceId: keyInDb.workspaceId,
      apiKeyId: keyInDb.id,
      plan: keyInDb.workspace.plan,
      expiresAt: Date.now() + 60_000,
    };
    setCachedAuth(hashedWatchdogKey, authRecord);
  }

  // 5. Per-Key Throughput Rate Limiter (120 req/min for standard keys)
  if (!checkKeyThroughputRateLimit(authRecord.apiKeyId, 120)) {
    return NextResponse.json(
      { error: 'Too Many Requests: Workspace gateway throughput quota exceeded' },
      {
        status: 429,
        headers: {
          ...corsHeaders,
          'Retry-After': '60',
        },
      }
    );
  }

  // 6. Extract OpenAI Key (Zero-Log isolated local variable)
  let rawOpenAiKey = '';
  if (authHeader.startsWith('Bearer sk-')) {
    rawOpenAiKey = authHeader.substring(7).trim();
  } else if (req.headers.get('x-openai-key')) {
    rawOpenAiKey = req.headers.get('x-openai-key')!.trim();
  }

  if (!rawOpenAiKey) {
    return NextResponse.json(
      { error: 'Unauthorized: Missing OpenAI API key in Authorization header (Bearer sk-... required)' },
      { status: 401, headers: corsHeaders }
    );
  }

  // 7. Prepare Downstream Request to OpenAI
  const targetUrl = `https://api.openai.com/v1/${sanitizedPath}`;
  const model = body.model || 'unknown';
  const isStreaming = body.stream === true;

  if (isStreaming) {
    body.stream_options = { include_usage: true };
  }

  // Parse optional custom telemetry metadata
  const rawTags = req.headers.get('x-watchdog-tags');
  let metadata = {};
  if (rawTags) {
    try {
      metadata = JSON.parse(rawTags);
    } catch {
      /* ignore parse error */
    }
  }

  const outboundHeaders = new Headers();
  outboundHeaders.set('Content-Type', 'application/json');
  outboundHeaders.set('Authorization', `Bearer ${rawOpenAiKey}`);

  // 8. Forward to OpenAI with 60s AbortSignal Timeout
  let openAiResponse: Response;
  try {
    openAiResponse = await fetch(targetUrl, {
      method: 'POST',
      headers: outboundHeaders,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000), // 60-second hard timeout
    });
  } catch (err: any) {
    const latencyMs = Math.round(performance.now() - startTime);
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';

    // Log-and-drop: record failure trace asynchronously
    db.telemetryTrace.create({
      data: {
        workspaceId: authRecord.workspaceId,
        apiKeyId: authRecord.apiKeyId,
        provider: 'openai',
        model,
        statusCode: isTimeout ? 504 : 502,
        status: isTimeout ? 'timeout' : 'error',
        latencyMs,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        costUsd: 0,
        errorMessage: scrubSecrets(err?.message || 'Upstream connection error').slice(0, 1000),
        metadata: JSON.stringify(metadata),
      },
    }).catch((dbErr) => {
      console.error('[Watchdog Telemetry Drop]', scrubSecrets(dbErr.message));
    });

    return NextResponse.json(
      {
        error: isTimeout
          ? 'Gateway Timeout: Upstream AI provider timed out after 60 seconds'
          : 'Bad Gateway: Failed to reach upstream AI provider',
      },
      { status: isTimeout ? 504 : 502, headers: corsHeaders }
    );
  }

  const statusCode = openAiResponse.status;

  // 9. Handle Non-OK Responses from OpenAI (e.g. 401 Invalid Key, 429 Rate Limit)
  if (!openAiResponse.ok) {
    const latencyMs = Math.round(performance.now() - startTime);
    const errorJson = await openAiResponse.json().catch(() => ({}));
    const rawErrorMessage = errorJson.error?.message || JSON.stringify(errorJson);
    const sanitizedErrorMessage = scrubSecrets(rawErrorMessage).slice(0, 1000);

    db.telemetryTrace.create({
      data: {
        workspaceId: authRecord.workspaceId,
        apiKeyId: authRecord.apiKeyId,
        provider: 'openai',
        model,
        statusCode,
        status: statusCode === 429 ? 'rate_limit' : 'error',
        latencyMs,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        costUsd: 0,
        errorMessage: sanitizedErrorMessage,
        metadata: JSON.stringify(metadata),
      },
    }).catch((dbErr) => {
      console.error('[Watchdog Telemetry Drop]', scrubSecrets(dbErr.message));
    });

    return NextResponse.json(errorJson, { status: statusCode, headers: corsHeaders });
  }

  // 10. Handle Successful Non-Streaming Response
  if (!isStreaming) {
    const data = await openAiResponse.json();
    const latencyMs = Math.round(performance.now() - startTime);

    const usage = data.usage || {};
    const promptTokens = usage.prompt_tokens || 0;
    const completionTokens = usage.completion_tokens || 0;
    const totalTokens = usage.total_tokens || promptTokens + completionTokens;
    const costUsd = calculateTraceCost(model, promptTokens, completionTokens);

    let responseSnippet = null;
    if (data.choices?.[0]?.message?.content) {
      responseSnippet = scrubSecrets(String(data.choices[0].message.content)).slice(0, 2000);
    }

    // Failure isolation: Log-and-drop telemetry never affects the 200 response to client
    db.telemetryTrace.create({
      data: {
        workspaceId: authRecord.workspaceId,
        apiKeyId: authRecord.apiKeyId,
        provider: 'openai',
        model,
        statusCode,
        status: 'success',
        latencyMs,
        promptTokens,
        completionTokens,
        totalTokens,
        costUsd,
        responseSnippet,
        metadata: JSON.stringify(metadata),
      },
    }).catch((dbErr) => {
      console.error('[Watchdog Telemetry Drop]', scrubSecrets(dbErr.message));
    });

    return NextResponse.json(data, { status: 200, headers: corsHeaders });
  }

  // 11. Handle Successful Streaming Response
  const transformStream = new TransformStream({
    async transform(chunk, controller) {
      controller.enqueue(chunk);
      const text = new TextDecoder().decode(chunk);
      const lines = text.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ') && line !== 'data: [DONE]') {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.usage) {
              const latencyMs = Math.round(performance.now() - startTime);
              const promptTokens = data.usage.prompt_tokens || 0;
              const completionTokens = data.usage.completion_tokens || 0;
              const totalTokens = data.usage.total_tokens || promptTokens + completionTokens;
              const costUsd = calculateTraceCost(model, promptTokens, completionTokens);

              db.telemetryTrace.create({
                data: {
                  workspaceId: authRecord!.workspaceId,
                  apiKeyId: authRecord!.apiKeyId,
                  provider: 'openai',
                  model,
                  statusCode: 200,
                  status: 'success',
                  latencyMs,
                  promptTokens,
                  completionTokens,
                  totalTokens,
                  costUsd,
                  metadata: JSON.stringify(metadata),
                },
              }).catch((dbErr) => {
                console.error('[Watchdog Telemetry Drop]', scrubSecrets(dbErr.message));
              });
            }
          } catch {
            // Ignore incomplete chunks
          }
        }
      }
    },
  });

  return new NextResponse(openAiResponse.body?.pipeThrough(transformStream), {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
