import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthWorkspace } from '@/lib/workspace';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }
    const workspaceId = auth.workspaceId;

    const { searchParams } = new URL(req.url);
    const rangeHours = Number(searchParams.get('hours') || 24);
    const sinceDate = new Date(Date.now() - rangeHours * 60 * 60 * 1000);

    // Fetch all traces for the period
    const traces = await db.telemetryTrace.findMany({
      where: {
        workspaceId,
        timestamp: { gte: sinceDate },
      },
      select: {
        id: true,
        provider: true,
        model: true,
        statusCode: true,
        latencyMs: true,
        promptTokens: true,
        completionTokens: true,
        totalTokens: true,
        costUsd: true,
        schemaValid: true,
        timestamp: true,
      },
      orderBy: { timestamp: 'asc' },
    });

    const totalRequests = traces.length;
    if (totalRequests === 0) {
      return NextResponse.json({
        summary: {
          totalRequests: 0,
          successRate: 100,
          rateLimitCount: 0,
          serverErrorCount: 0,
          schemaFailures: 0,
          totalTokens: 0,
          totalCostUsd: 0,
          p50Latency: 0,
          p95Latency: 0,
          p99Latency: 0,
        },
        providers: [],
        timeline: [],
      });
    }

    const successfulTraces = traces.filter((t) => t.statusCode === 200);
    const rateLimitCount = traces.filter((t) => t.statusCode === 429).length;
    const serverErrorCount = traces.filter((t) => t.statusCode >= 500).length;
    const schemaFailures = traces.filter((t) => !t.schemaValid && t.statusCode === 200).length;

    const totalTokens = traces.reduce((acc, t) => acc + t.totalTokens, 0);
    const totalCostUsd = traces.reduce((acc, t) => acc + t.costUsd, 0);

    // Latency sorting
    const sortedLatencies = [...traces].map((t) => t.latencyMs).sort((a, b) => a - b);
    const p50 = sortedLatencies[Math.floor(sortedLatencies.length * 0.50)] || 0;
    const p95 = sortedLatencies[Math.floor(sortedLatencies.length * 0.95)] || 0;
    const p99 = sortedLatencies[Math.floor(sortedLatencies.length * 0.99)] || 0;

    // Provider status & SLA breakdown
    const providerMap = new Map<string, { total: number; success: number; cost: number; rateLimits: number; latencies: number[] }>();

    for (const t of traces) {
      const p = t.provider.toLowerCase();
      if (!providerMap.has(p)) {
        providerMap.set(p, { total: 0, success: 0, cost: 0, rateLimits: 0, latencies: [] });
      }
      const pData = providerMap.get(p)!;
      pData.total += 1;
      if (t.statusCode === 200) pData.success += 1;
      if (t.statusCode === 429) pData.rateLimits += 1;
      pData.cost += t.costUsd;
      pData.latencies.push(t.latencyMs);
    }

    const providers = Array.from(providerMap.entries()).map(([provider, data]) => {
      const uptimePercent = Number(((data.success / data.total) * 100).toFixed(2));
      const avgLatency = Math.round(data.latencies.reduce((a, b) => a + b, 0) / data.latencies.length);

      let status: 'HEALTHY' | 'DEGRADED' | 'OUTAGE' = 'HEALTHY';
      if (uptimePercent < 90 || data.rateLimits >= 3) {
        status = 'DEGRADED';
      }
      if (uptimePercent < 75) {
        status = 'OUTAGE';
      }

      return {
        provider,
        status,
        uptimePercent,
        avgLatency,
        totalRequests: data.total,
        rateLimits: data.rateLimits,
        costUsd: Number(data.cost.toFixed(4)),
      };
    });

    // Timeline buckets (divide range into ~12 time slots)
    const bucketCount = 12;
    const bucketIntervalMs = (rangeHours * 60 * 60 * 1000) / bucketCount;
    const timeline = [];

    for (let i = 0; i < bucketCount; i++) {
      const bStart = new Date(sinceDate.getTime() + i * bucketIntervalMs);
      const bEnd = new Date(bStart.getTime() + bucketIntervalMs);

      const bucketTraces = traces.filter((t) => t.timestamp >= bStart && t.timestamp < bEnd);
      const bLatencies = bucketTraces.map((t) => t.latencyMs).sort((a, b) => a - b);

      const bP50 = bLatencies[Math.floor(bLatencies.length * 0.5)] || 0;
      const bP95 = bLatencies[Math.floor(bLatencies.length * 0.95)] || 0;
      const errors = bucketTraces.filter((t) => t.statusCode >= 400).length;

      timeline.push({
        time: bStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: bStart.toISOString(),
        requests: bucketTraces.length,
        errors,
        p50Latency: Math.round(bP50),
        p95Latency: Math.round(bP95),
      });
    }

    return NextResponse.json({
      summary: {
        totalRequests,
        successRate: Number(((successfulTraces.length / totalRequests) * 100).toFixed(1)),
        rateLimitCount,
        serverErrorCount,
        schemaFailures,
        totalTokens,
        totalCostUsd: Number(totalCostUsd.toFixed(4)),
        p50Latency: Math.round(p50),
        p95Latency: Math.round(p95),
        p99Latency: Math.round(p99),
      },
      providers,
      timeline,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
