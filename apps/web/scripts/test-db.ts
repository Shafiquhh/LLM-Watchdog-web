import { db } from '../lib/db';
import { formatCost, formatLatency, formatTokens } from '../lib/utils';

async function runTest() {
  console.log('\n======================================================');
  console.log('🔍 LLM WATCHDOG — PHASE 1 & 2 VERIFICATION INSPECTOR');
  console.log('======================================================\n');

  // 1. Workspace & User
  const workspace = await db.workspace.findFirst({
    include: {
      members: { include: { user: true } },
      apiKeys: true,
      alertRules: true,
    },
  });

  if (!workspace) {
    console.error('❌ No workspace found. Have you run "pnpm --filter web db:seed"?');
    return;
  }

  console.log(`🏢 Workspace: ${workspace.name} (${workspace.slug})`);
  console.log(`   Tier: ${workspace.plan}`);
  console.log(`   Owner: ${workspace.members[0]?.user.name} <${workspace.members[0]?.user.email}>`);
  console.log(`   Active API Keys: ${workspace.apiKeys.length}`);
  workspace.apiKeys.forEach((key) => {
    console.log(`     • ${key.name} (prefix: ${key.keyPrefix}...) - Last used: ${key.lastUsedAt?.toLocaleTimeString() ?? 'Never'}`);
  });

  console.log(`\n🔔 Configured Alert Rules: ${workspace.alertRules.length}`);
  workspace.alertRules.forEach((rule) => {
    console.log(`     • [${rule.metric}] ${rule.name} (Threshold: ${rule.threshold}, Window: ${rule.timeWindowSec}s, Channel: ${rule.channelType})`);
  });

  // 2. Metrics & Aggregations
  const totalTraces = await db.telemetryTrace.count();
  const successfulTraces = await db.telemetryTrace.count({ where: { statusCode: 200 } });
  const rateLimit429s = await db.telemetryTrace.count({ where: { statusCode: 429 } });
  const server5xx = await db.telemetryTrace.count({ where: { statusCode: { gte: 500 } } });
  const schemaFailures = await db.telemetryTrace.count({ where: { schemaValid: false, statusCode: 200 } });

  const allTraces = await db.telemetryTrace.findMany({
    select: { latencyMs: true, costUsd: true, totalTokens: true, provider: true, model: true },
    orderBy: { latencyMs: 'asc' },
  });

  const totalCost = allTraces.reduce((sum, t) => sum + t.costUsd, 0);
  const totalTokens = allTraces.reduce((sum, t) => sum + t.totalTokens, 0);

  // Latency percentiles
  const p50Index = Math.floor(allTraces.length * 0.5);
  const p95Index = Math.floor(allTraces.length * 0.95);
  const p99Index = Math.floor(allTraces.length * 0.99);
  const p50Latency = allTraces[p50Index]?.latencyMs ?? 0;
  const p95Latency = allTraces[p95Index]?.latencyMs ?? 0;
  const p99Latency = allTraces[p99Index]?.latencyMs ?? 0;

  console.log('\n📊 Aggregated LLM Telemetry (Computed from Seeded Database):');
  console.log(`   • Total Invocations:   ${totalTraces}`);
  console.log(`   • 200 OK Requests:     ${successfulTraces} (${((successfulTraces / totalTraces) * 100).toFixed(1)}%)`);
  console.log(`   • 429 Rate Limits:     ${rateLimit429s}`);
  console.log(`   • 5xx Outages:         ${server5xx}`);
  console.log(`   • Schema Violations:   ${schemaFailures} (200 OK responses with invalid JSON structure)`);
  console.log(`   • Total Tokens:        ${formatTokens(totalTokens)}`);
  console.log(`   • Total Cost:          ${formatCost(totalCost)}`);
  console.log(`   • Latency P50:         ${formatLatency(p50Latency)}`);
  console.log(`   • Latency P95:         ${formatLatency(p95Latency)}`);
  console.log(`   • Latency P99:         ${formatLatency(p99Latency)}`);

  // 3. Provider breakdown
  console.log('\n🌐 Provider Breakdown:');
  const providerStats: Record<string, { count: number; cost: number }> = {};
  for (const t of allTraces) {
    if (!providerStats[t.provider]) providerStats[t.provider] = { count: 0, cost: 0 };
    providerStats[t.provider].count += 1;
    providerStats[t.provider].cost += t.costUsd;
  }
  for (const [provider, stat] of Object.entries(providerStats)) {
    console.log(`   • ${provider.toUpperCase()}: ${stat.count} requests (${formatCost(stat.cost)})`);
  }

  // 4. Sample Schema Failure detail
  const failedSchemaTrace = await db.telemetryTrace.findFirst({
    where: { schemaValid: false, statusCode: 200 },
  });

  if (failedSchemaTrace) {
    console.log('\n⚠️ Sample JSON Schema Failure Trace in DB:');
    console.log(`   • Model: ${failedSchemaTrace.provider} / ${failedSchemaTrace.model}`);
    console.log(`   • Raw Output: ${failedSchemaTrace.responseSnippet}`);
    console.log(`   • Schema Error Details:`);
    try {
      const err = JSON.parse(failedSchemaTrace.schemaErrors || '{}');
      console.dir(err, { depth: null });
    } catch {
      console.log(`     ${failedSchemaTrace.schemaErrors}`);
    }
  }

  console.log('\n✅ Verification Test Completed Successfully!\n');
}

runTest()
  .catch(console.error)
  .finally(async () => {
    await db.$disconnect();
  });
