import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export interface SessionWorkspace {
  userId: string;
  userEmail: string;
  userName: string | null;
  workspaceId: string;
  workspaceName: string;
  plan: string;
}

/**
 * Resolves the authenticated user and their isolated workspace.
 * Ensures strict multi-tenant isolation across all dashboard API endpoints.
 */
export async function getAuthWorkspace(): Promise<SessionWorkspace | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return null;
  }

  // Look up user along with their workspace memberships
  const user = await db.user.findUnique({
    where: session.user.id ? { id: session.user.id } : { email: session.user.email.toLowerCase() },
    include: {
      memberships: {
        include: {
          workspace: true,
        },
      },
    },
  });

  if (!user) return null;

  // Retrieve user's primary workspace membership
  let member = user.memberships[0];

  // Self-heal: If user somehow does not have a workspace yet, create an isolated one automatically
  if (!member) {
    const displayName = user.name || user.email.split('@')[0];
    const newWs = await db.workspace.create({
      data: {
        name: `${displayName}'s Workspace`,
        slug: `ws-${user.id.slice(-8)}-${Date.now().toString().slice(-4)}`,
      },
    });

    member = await db.workspaceMember.create({
      data: {
        userId: user.id,
        workspaceId: newWs.id,
        role: 'OWNER',
      },
      include: {
        workspace: true,
      },
    });
  }

  return {
    userId: user.id,
    userEmail: user.email,
    userName: user.name,
    workspaceId: member.workspaceId,
    workspaceName: member.workspace.name,
    plan: member.workspace.plan || 'FREE',
  };
}
