'use client';

import React from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { KeyRound, ExternalLink, User } from 'lucide-react';

export function DashboardHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const { data: session } = useSession();

  const userInitials = session?.user?.name
    ? session.user.name
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : session?.user?.email?.slice(0, 2).toUpperCase() ?? 'U';

  const displayName = session?.user?.name || session?.user?.email?.split('@')[0] || 'Account';
  const displayEmail = session?.user?.email || 'Logged In';

  return (
    <header className="h-16 border-b border-slate-800/80 bg-[#0B0F17]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      <div>
        <h1 className="text-base font-semibold text-white tracking-tight flex items-center gap-2">
          {title}
        </h1>
        {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {/* Quick Ingest key link */}
        <Link href="/dashboard/keys">
          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 border-slate-700">
            <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
            <span>Ingest Key</span>
          </Button>
        </Link>

        {/* Public Landing Link */}
        <Link href="/">
          <Button variant="ghost" size="sm" className="h-8 text-xs gap-1 text-slate-400 hover:text-white">
            <span>Public Site</span>
            <ExternalLink className="w-3 h-3" />
          </Button>
        </Link>

        <div className="h-4 w-px bg-slate-800" />

        {/* Dynamic Authenticated User Pill */}
        <div className="flex items-center gap-2 pl-1">
          <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-semibold text-white ring-2 ring-indigo-500/20 shadow-sm shadow-indigo-500/30">
            {userInitials}
          </div>
          <div className="hidden sm:block text-left text-xs">
            <div className="font-medium text-slate-200 leading-tight truncate max-w-[140px]">
              {displayName}
            </div>
            <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
              {displayEmail}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
