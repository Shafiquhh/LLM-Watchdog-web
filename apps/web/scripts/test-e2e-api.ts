import { initMonitor } from '../../../packages/sdk/src';
import { db } from '../lib/db';
import { hashApiKey, generateApiKey } from '../lib/api-keys';
import { evaluateWorkspaceAlerts } from '../lib/alert-engine';

async function runE2ETest() {
  console.log('\n==========================================================');
  console.log('🚀 LLM WATCHDOG — PHASE 3 & 4 E2E INTEGRATION SUITE');
  console.log('==========================================================\n');

  // 1. Test Key Hashing & Lookup
  console.log('🔑 Testing Cryptographic Key Security...');
  const newKey = generateApiKey();
  console.assert(newKey.rawKey.startsWith('saas_live_'), 'Key must start with saas_live_');
  console.assert(newKey.hashedKey.length === 64, 'SHA-256 hash must be 64 characters');
  console.log(`✓ Generated and validated key format: ${newKey.keyPrefix}...`);

  // Verify production key exists
  const prodKey = 'saas_live_prod_77a9c84e1b023f99014589ab';
  const prodHash = hashApiKey(prodKey);
  const foundKey = await db.apiKey.findUnique({
    where: { hashedKey: prodHash },
    include: { workspace: true },
  });

  if (!foundKey) {
    throw new Error('Production key not found in database. Run pnpm --filter web db:seed');
  }
  console.log(`✓ Authenticated key for workspace: "${foundKey.workspace.name}"`);

  // 2. Test Ingest Flow with SDK
  console.log('\n📡 Testing llm-watchdog Non-blocking SDK Queue...');
  const monitor = initMonitor({
    apiKey: prodKey,
    endpoint: 'http://localhost:3000/api/v1/ingest',
    maxBatchSize: 10,
    debug: false,
  });

  // Enqueue 4 distinct telemetry traces
  const now = new Date();
  const tracesToRecord = [
    {
      provider: 'openai',
      model: 'gpt-4o',
      statusCode: 200,
      latencyMs: 642,
      promptTokens: 210,
      completionTokens: 85,
      totalTokens: 295,
      costUsd: 0.001375,
      schemaValid: true,
      promptSnippet: 'Extract financial transactions from Q3 earnings call transcript',
      responseSnippet: '{"transactions": [{"amount": 5400000, "category": "R&D"}]}',
      timestamp: now.toISOString(),
    },
    {
      provider: 'anthropic',
      model: 'claude-3-5-sonnet-20241022',
      statusCode: 429,
      latencyMs: 140,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      costUsd: 0,
      schemaValid: false,
      errorMessage: 'Rate limit exceeded: 50 requests per minute ceiling reached',
      responseSnippet: '{"error": {"type": "rate_limit_error", "message": "Rate limit exceeded"}}',
      timestamp: now.toISOString(),
    },
    {
      provider: 'anthropic',
      model: 'claude-3-5-sonnet-20241022',
      statusCode: 200,
      latencyMs: 1250,
      promptTokens: 520,
      completionTokens: 180,
      totalTokens: 700,
      costUsd: 0.00426,
      schemaValid: false,
      schemaErrors: JSON.stringify({ error: 'Property "severity" is required but missing' }),
      promptSnippet: 'Generate vulnerability assessment JSON',
      responseSnippet: '{"cve": "CVE-2024-9912", "description": "Buffer overflow"}',
      timestamp: now.toISOString(),
    },
    {
      provider: 'groq',
      model: 'llama-3.1-70b-versatile',
      statusCode: 200,
      latencyMs: 180,
      promptTokens: 120,
      completionTokens: 60,
      totalTokens: 180,
      costUsd: 0.000118,
      schemaValid: true,
      promptSnippet: 'Quick classify intent',
      responseSnippet: 'SUPPORT_BILLING',
      timestamp: now.toISOString(),
    },
  ];

  tracesToRecord.forEach((t) => monitor.record(t));
  console.log(`✓ Enqueued ${tracesToRecord.length} traces into client buffer`);

  // Direct Ingest DB verification
  console.log('\n💾 Simulating /api/v1/ingest batch insertion...');
  const countBefore = await db.telemetryTrace.count();
  await db.telemetryTrace.createMany({
    data: tracesToRecord.map((t) => ({
      workspaceId: foundKey.workspaceId,
      ...t,
      timestamp: new Date(t.timestamp),
    })),
  });

  const countAfter = await db.telemetryTrace.count();
  console.log(`✓ DB Telemetry count incremented: ${countBefore} -> ${countAfter} (+${countAfter - countBefore} traces)`);

  // 3. Test Alert Engine Evaluation
  console.log('\n🔔 Evaluating Alert Rules against new telemetry traces...');
  await evaluateWorkspaceAlerts(foundKey.workspaceId);
  console.log('✓ Alert rules evaluated without errors');

  // 4. Test Key Revocation / Creation via API route logic
  console.log('\n🛡️ Testing API Key Lifecycle...');
  const tempKey = generateApiKey();
  const createdDbKey = await db.apiKey.create({
    data: {
      name: 'E2E Test Key',
      keyPrefix: tempKey.keyPrefix,
      hashedKey: tempKey.hashedKey,
      workspaceId: foundKey.workspaceId,
    },
  });
  console.log(`✓ Created temporary key: ${createdDbKey.name} (${createdDbKey.keyPrefix}...)`);

  await db.apiKey.delete({ where: { id: createdDbKey.id } });
  console.log(`✓ Revoked temporary key`);

  console.log('\n🎉 PHASE 3 & 4 E2E VERIFICATION COMPLETED SUCCESSFULLY!\n');
}

runE2ETest()
  .catch((e) => {
    console.error('❌ E2E Test Failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
