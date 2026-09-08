import { db } from '../lib/db';

async function clearTraces() {
  console.log('🧹 Clearing fake seed traces from database...');

  const tracesCountBefore = await db.telemetryTrace.count();
  const deleted = await db.telemetryTrace.deleteMany({});
  const tracesCountAfter = await db.telemetryTrace.count();

  const keys = await db.apiKey.findMany({
    select: { name: true, keyPrefix: true, lastUsedAt: true },
  });

  const alertRules = await db.alertRule.count();
  const workspaces = await db.workspace.count();

  console.log(`✅ Telemetry traces reset: ${tracesCountBefore} records deleted.`);
  console.log(`📊 Current Traces Count: ${tracesCountAfter}`);
  console.log(`🔑 Preserved API Keys (${keys.length}):`);
  keys.forEach((k) => {
    console.log(`   • ${k.name} (Prefix: ${k.keyPrefix}...)`);
  });
  console.log(`🔔 Preserved Alert Rules: ${alertRules}`);
  console.log(`🏢 Preserved Workspaces: ${workspaces}`);
  console.log('\n✨ Database is now clean and ready for live telemetry ingestion!');
}

clearTraces()
  .catch((e) => {
    console.error('❌ Error clearing traces:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
