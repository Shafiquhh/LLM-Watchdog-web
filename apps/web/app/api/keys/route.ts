import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateApiKey } from '@/lib/api-keys';
import { getAuthWorkspace } from '@/lib/workspace';
import { invalidateAuthCache } from '@/lib/gateway-security';

export async function GET() {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const keys = await db.apiKey.findMany({
      where: { workspaceId: auth.workspaceId },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        createdAt: true,
        lastUsedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ keys, workspaceName: auth.workspaceName });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to load keys' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const body = await req.json();
    const name = body?.name?.trim() || 'Default Service Key';

    const { rawKey, keyPrefix, hashedKey } = generateApiKey();

    const created = await db.apiKey.create({
      data: {
        name,
        keyPrefix,
        hashedKey,
        workspaceId: auth.workspaceId,
      },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        createdAt: true,
      },
    });

    // Return rawKey only upon initial generation so user can copy it
    return NextResponse.json({
      key: {
        ...created,
        rawKey,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to create key' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await getAuthWorkspace();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const keyId = searchParams.get('id');

    if (!keyId) {
      return NextResponse.json({ error: 'Key ID required' }, { status: 400 });
    }

    // Secure multi-tenant check: ensure key belongs to this user's workspace
    const existing = await db.apiKey.findFirst({
      where: { id: keyId, workspaceId: auth.workspaceId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'API key not found in your workspace' }, { status: 404 });
    }

    await db.apiKey.delete({
      where: { id: keyId },
    });

    // Event-driven instant cache invalidation ("Revoke means Revoke")
    invalidateAuthCache(existing.hashedKey);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Failed to delete key' }, { status: 500 });
  }
}
