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
    const page = Math.max(1, Number(searchParams.get('page') || 1));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get('pageSize') || 25)));
    const skip = (page - 1) * pageSize;

    const provider = searchParams.get('provider')?.trim();
    const model = searchParams.get('model')?.trim();
    const statusCode = searchParams.get('statusCode');
    const schemaValid = searchParams.get('schemaValid');
    const search = searchParams.get('search')?.trim();

    const where: any = { workspaceId };

    if (provider && provider !== 'all') {
      where.provider = provider.toLowerCase();
    }
    if (model && model !== 'all') {
      where.model = model;
    }
    if (statusCode && statusCode !== 'all') {
      where.statusCode = Number(statusCode);
    }
    if (schemaValid === 'true') {
      where.schemaValid = true;
    } else if (schemaValid === 'false') {
      where.schemaValid = false;
    }

    if (search) {
      where.OR = [
        { promptSnippet: { contains: search } },
        { responseSnippet: { contains: search } },
        { errorMessage: { contains: search } },
        { model: { contains: search } },
      ];
    }

    const [traces, total] = await Promise.all([
      db.telemetryTrace.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        skip,
        take: pageSize,
      }),
      db.telemetryTrace.count({ where }),
    ]);

    return NextResponse.json({
      traces,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message }, { status: 500 });
  }
}
