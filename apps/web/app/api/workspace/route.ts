import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthWorkspace } from '@/lib/workspace';

export async function GET() {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyTraces = await db.telemetryTrace.count({
      where: {
        workspaceId: auth.workspaceId,
        createdAt: { gte: startOfMonth },
      },
    });

    return NextResponse.json({
      workspaceId: auth.workspaceId,
      workspaceName: auth.workspaceName,
      plan: auth.plan || 'FREE',
      monthlyTraces,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch workspace' }, { status: 500 });
  }
}
