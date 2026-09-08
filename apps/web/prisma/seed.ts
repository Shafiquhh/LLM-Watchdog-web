import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Production Guard: Seeding mock telemetry data is disabled.
 * LLM Watchdog operates strictly on live telemetry from real OpenAI/Anthropic API calls.
 */
async function main() {
  console.log('🌱 Seed script invoked.');
  console.log('ℹ️ Mock data generation is purged and disabled for production.');
  console.log('   Create real accounts via /register and send live traces via the llm-watchdog SDK.');
}

main()
  .catch((e) => {
    console.error('Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
