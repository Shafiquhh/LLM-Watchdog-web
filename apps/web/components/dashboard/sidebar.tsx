'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import {
  Activity,
  Terminal,
  KeyRound,
  BellRing,
  CreditCard,
  Radio,
  LogOut,
  Zap,
  User,
} from 'lucide-react';

const navItems = [
  { name: 'Overview', href: '/dashboard', icon: Activity },
  { name: 'Trace Inspector', href: '/dashboard/traces', icon: Terminal },
  { name: 'API Keys', href: '/dashboard/keys', icon: KeyRound },
  { name: 'Alerts & Integrations', href: '/dashboard/alerts', icon: BellRing },
  { name: 'Billing & Plans', href: '/dashboard/settings', icon: CreditCard },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const userInitials = session?.user?.name
    ? session.user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : session?.user?.email?.slice(0, 2).toUpperCase() ?? '??';

  const displayName = session?.user?.name || session?.user?.email?.split('@')[0] || 'My Account';
  const workspaceName = `${displayName}'s Workspace`;

  return (
    <aside className="w-64 border-r border-slate-800/80 bg-[#0B0F17]/90 flex flex-col justify-between p-4 shrink-0 min-h-screen">
      <div>
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 px-2 py-3 mb-6 group">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-0.5 shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform flex items-center justify-center">
            <div className="h-full w-full bg-[#0B0F17] rounded-[10px] flex items-center justify-center">
              <Zap className="w-5 h-5 text-indigo-400" />
            </div>
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
              LLM Watchdog
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-400 font-mono">
                v1.0
              </span>
            </div>
            <div className="text-[11px] text-slate-400">Dependency Monitor</div>
          </div>
        </Link>

        {/* Workspace Selector Pill */}
        <div className="mb-6 px-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="h-7 w-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-xs font-semibold text-indigo-300 shrink-0">
                {userInitials}
              </div>
              <div className="truncate">
                <div className="text-xs font-medium text-white truncate">{workspaceName}</div>
                <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Active Workspace
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                )}
              >
                <Icon className={cn('w-4 h-4', isActive ? 'text-indigo-400' : 'text-slate-400')} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="pt-4 border-t border-slate-800/80 px-2 space-y-3">
        {/* User pill + sign out */}
        {session?.user && (
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="h-7 w-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                {userInitials}
              </div>
              <div className="truncate">
                <div className="text-xs font-medium text-white truncate">{displayName}</div>
                <div className="text-[10px] text-slate-500 truncate">{session.user.email}</div>
              </div>
            </div>
            <button
              id="sidebar-signout"
              onClick={() => signOut({ callbackUrl: '/login' })}
              title="Sign out"
              className="shrink-0 text-slate-500 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Telemetry status */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              Ingest Engine
            </span>
            <span className="text-emerald-400 font-medium">ONLINE</span>
          </div>
          <p className="text-[10px] text-slate-500 leading-tight">
            Non-blocking telemetry active on <code className="text-slate-400 font-mono">/api/v1/ingest</code>
          </p>
        </div>
      </div>
    </aside>
  );
}

