import { NextRequest, NextResponse } from 'next/server';
import { dispatchSlackAlert } from '@/lib/alert-engine';
import { getAuthWorkspace } from '@/lib/workspace';

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const body = await req.json();
    const webhookUrl = body?.webhookUrl?.trim();
    const ruleName = body?.ruleName?.trim() || 'Synthetic Verification Test Alert';

    if (!webhookUrl) {
      return NextResponse.json({ error: 'Webhook URL required' }, { status: 400 });
    }

    const sent = await dispatchSlackAlert({
      ruleName,
      metric: 'TEST_DISPATCH',
      threshold: 100,
      actualValue: 'Verification Ping (Status 200 OK)',
      timeWindowSec: 60,
      workspaceName: auth.workspaceName,
      webhookUrl,
    });

    return NextResponse.json({
      success: true,
      delivered: sent,
      message: 'Test notification triggered successfully',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
