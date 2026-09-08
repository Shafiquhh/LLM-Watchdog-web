import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthWorkspace } from '@/lib/workspace';

export async function GET() {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const rules = await db.alertRule.findMany({
      where: { workspaceId: auth.workspaceId },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ rules });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const body = await req.json();

    if (!body?.name || !body?.metric || !body?.webhookUrl) {
      return NextResponse.json({ error: 'Missing required alert rule fields' }, { status: 400 });
    }

    const rule = await db.alertRule.create({
      data: {
        workspaceId: auth.workspaceId,
        name: body.name.trim(),
        metric: body.metric,
        threshold: Number(body.threshold || 0),
        timeWindowSec: Number(body.timeWindowSec || 300),
        channelType: body.channelType || 'SLACK',
        webhookUrl: body.webhookUrl.trim(),
        isEnabled: body.isEnabled ?? true,
      },
    });

    return NextResponse.json({ rule });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const body = await req.json();
    const { id, isEnabled } = body;

    if (!id) {
      return NextResponse.json({ error: 'Alert Rule ID required' }, { status: 400 });
    }

    const existing = await db.alertRule.findFirst({
      where: { id, workspaceId: auth.workspaceId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Alert rule not found in your workspace' }, { status: 404 });
    }

    const updated = await db.alertRule.update({
      where: { id },
      data: { isEnabled: Boolean(isEnabled) },
    });

    return NextResponse.json({ rule: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const ruleId = searchParams.get('id');

    if (!ruleId) {
      return NextResponse.json({ error: 'Alert Rule ID required' }, { status: 400 });
    }

    const existing = await db.alertRule.findFirst({
      where: { id: ruleId, workspaceId: auth.workspaceId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Alert rule not found in your workspace' }, { status: 404 });
    }

    await db.alertRule.delete({
      where: { id: ruleId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
