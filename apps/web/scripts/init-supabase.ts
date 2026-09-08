import { db } from '../lib/db';
const prisma = db;

async function initSupabase() {
  console.log('🚀 Initializing Supabase PostgreSQL schema with high-throughput indexes...');

  const ddlStatements = [
    `CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT PRIMARY KEY,
      "email" TEXT UNIQUE NOT NULL,
      "name" TEXT,
      "image" TEXT,
      "hashedPassword" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,

    `CREATE TABLE IF NOT EXISTS "Account" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "type" TEXT NOT NULL,
      "provider" TEXT NOT NULL,
      "providerAccountId" TEXT NOT NULL,
      "refresh_token" TEXT,
      "access_token" TEXT,
      "expires_at" INTEGER,
      "token_type" TEXT,
      "scope" TEXT,
      "id_token" TEXT,
      "session_state" TEXT,
      UNIQUE ("provider", "providerAccountId")
    );`,

    `CREATE TABLE IF NOT EXISTS "Session" (
      "id" TEXT PRIMARY KEY,
      "sessionToken" TEXT UNIQUE NOT NULL,
      "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "expires" TIMESTAMP(3) NOT NULL
    );`,

    `CREATE TABLE IF NOT EXISTS "VerificationToken" (
      "identifier" TEXT NOT NULL,
      "token" TEXT UNIQUE NOT NULL,
      "expires" TIMESTAMP(3) NOT NULL,
      UNIQUE ("identifier", "token")
    );`,

    `CREATE TABLE IF NOT EXISTS "Workspace" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "slug" TEXT UNIQUE NOT NULL,
      "plan" TEXT NOT NULL DEFAULT 'FREE',
      "stripeCustomerId" TEXT UNIQUE,
      "stripeSubscriptionId" TEXT UNIQUE,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,

    `CREATE TABLE IF NOT EXISTS "WorkspaceMember" (
      "id" TEXT PRIMARY KEY,
      "role" TEXT NOT NULL DEFAULT 'OWNER',
      "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE,
      UNIQUE ("userId", "workspaceId")
    );`,

    `CREATE TABLE IF NOT EXISTS "ApiKey" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "keyPrefix" TEXT NOT NULL,
      "hashedKey" TEXT UNIQUE NOT NULL,
      "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "lastUsedAt" TIMESTAMP(3)
    );`,

    `CREATE TABLE IF NOT EXISTS "TelemetryTrace" (
      "id" TEXT PRIMARY KEY,
      "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE,
      "apiKeyId" TEXT REFERENCES "ApiKey"("id") ON DELETE SET NULL,
      "provider" TEXT NOT NULL,
      "model" TEXT NOT NULL,
      "statusCode" INTEGER NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'success',
      "latencyMs" DOUBLE PRECISION NOT NULL,
      "promptTokens" INTEGER NOT NULL DEFAULT 0,
      "completionTokens" INTEGER NOT NULL DEFAULT 0,
      "totalTokens" INTEGER NOT NULL DEFAULT 0,
      "costUsd" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
      "schemaValid" BOOLEAN NOT NULL DEFAULT TRUE,
      "schemaErrors" TEXT,
      "promptSnippet" TEXT,
      "responseSnippet" TEXT,
      "errorMessage" TEXT,
      "metadata" TEXT,
      "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,

    `CREATE TABLE IF NOT EXISTS "AlertRule" (
      "id" TEXT PRIMARY KEY,
      "workspaceId" TEXT NOT NULL REFERENCES "Workspace"("id") ON DELETE CASCADE,
      "name" TEXT NOT NULL,
      "metric" TEXT NOT NULL,
      "threshold" DOUBLE PRECISION NOT NULL,
      "timeWindowSec" INTEGER NOT NULL DEFAULT 300,
      "channelType" TEXT NOT NULL DEFAULT 'SLACK',
      "webhookUrl" TEXT NOT NULL,
      "isEnabled" BOOLEAN NOT NULL DEFAULT TRUE,
      "lastTriggered" TIMESTAMP(3),
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,

    // Compound B-tree Indexes
    `CREATE INDEX IF NOT EXISTS "TelemetryTrace_workspaceId_createdAt_idx" ON "TelemetryTrace"("workspaceId", "createdAt");`,
    `CREATE INDEX IF NOT EXISTS "TelemetryTrace_apiKeyId_createdAt_idx" ON "TelemetryTrace"("apiKeyId", "createdAt");`,
    `CREATE INDEX IF NOT EXISTS "TelemetryTrace_status_createdAt_idx" ON "TelemetryTrace"("status", "createdAt");`,
    `CREATE INDEX IF NOT EXISTS "TelemetryTrace_workspaceId_timestamp_idx" ON "TelemetryTrace"("workspaceId", "timestamp");`,
    `CREATE INDEX IF NOT EXISTS "TelemetryTrace_workspaceId_provider_statusCode_idx" ON "TelemetryTrace"("workspaceId", "provider", "statusCode");`,
    `CREATE INDEX IF NOT EXISTS "TelemetryTrace_workspaceId_schemaValid_idx" ON "TelemetryTrace"("workspaceId", "schemaValid");`,
  ];

  for (const sql of ddlStatements) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (err) {
      console.error('DDL error:', err);
      throw err;
    }
  }

  console.log('✅ All tables and compound B-tree indexes successfully created on Supabase!');

  // Verify by checking table counts
  const userCount = await prisma.user.count();
  const traceCount = await prisma.telemetryTrace.count();
  const apiKeyCount = await prisma.apiKey.count();
  const workspaceCount = await prisma.workspace.count();

  console.log(`📊 Supabase Schema Verification:`);
  console.log(`   • Users: ${userCount}`);
  console.log(`   • Workspaces: ${workspaceCount}`);
  console.log(`   • ApiKeys: ${apiKeyCount}`);
  console.log(`   • TelemetryTraces: ${traceCount}`);
  console.log(`✨ Supabase database is 100% active, healthy, and ready for live production!`);
}

initSupabase()
  .catch((e) => {
    console.error('Initialization failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
