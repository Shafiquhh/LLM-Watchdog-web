import { NextResponse } from 'next/server';

/**
 * Production Guard: The mock simulator is disabled in production.
 * All telemetry traces must originate from live SDK calls (@llm-watchdog) or /api/v1/ingest.
 */
export async function POST() {
  return NextResponse.json(
    {
      error: 'Simulator is disabled in production mode. Live telemetry must be ingested via the SDK or /api/v1/ingest.',
    },
    { status: 403 }
  );
}
