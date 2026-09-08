'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardHeader } from '@/components/dashboard/header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LatencyChart, RequestVolumeChart } from '@/components/ui/chart';
import { formatCost, formatLatency, formatTokens } from '@/lib/utils';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  DollarSign,
  Flame,
  Layers,
  RefreshCw,
  Server,
  ShieldAlert,
  Zap,
} from 'lucide-react';

export default function DashboardOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('24');

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/metrics?hours=${timeRange}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, [timeRange]);

  const summary = data?.summary || {
    totalRequests: 0,
    successRate: 0,
    rateLimitCount: 0,
    serverErrorCount: 0,
    schemaFailures: 0,
    totalTokens: 0,
    totalCostUsd: 0,
    p50Latency: 0,
    p95Latency: 0,
    p99Latency: 0,
  };

  return (
    <>
      <DashboardHeader
        title="Production Telemetry Overview"
        subtitle="Real-time multi-provider SLA metrics, tail latency, and structured schema conformance"
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Top Control Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Time Window:</span>
            {['1', '6', '12', '24'].map((hrs) => (
              <button
                key={hrs}
                onClick={() => setTimeRange(hrs)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  timeRange === hrs
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {hrs}h
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchMetrics}
              loading={loading}
              className="h-8 text-xs border-slate-800 bg-slate-900/60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link href="/dashboard/traces">
              <Button variant="primary" size="sm" className="h-8 text-xs gap-1">
                <span>View Raw Traces</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Hero Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: P95 Latency */}
          <Card className="border-slate-800/90 bg-gradient-to-b from-[#161F30]/50 to-[#111827]/80 hover:border-indigo-500/30">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-400">P95 Tail Latency</CardTitle>
              <Clock className="w-4 h-4 text-amber-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-white">
                {formatLatency(summary.p95Latency)}
              </div>
              <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                <span>P50: <strong className="text-slate-300">{formatLatency(summary.p50Latency)}</strong></span>
                <span>•</span>
                <span>P99: <strong className="text-slate-300">{formatLatency(summary.p99Latency)}</strong></span>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: 429 Rate Limits */}
          <Card className="border-slate-800/90 bg-gradient-to-b from-[#161F30]/50 to-[#111827]/80 hover:border-rose-500/30">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-400">Rate Limit 429s</CardTitle>
              <Flame className="w-4 h-4 text-rose-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-rose-400">
                {summary.rateLimitCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {summary.serverErrorCount} server 5xx errors recorded
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Schema Corruptions */}
          <Card className="border-slate-800/90 bg-gradient-to-b from-[#161F30]/50 to-[#111827]/80 hover:border-amber-500/30">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-400">Schema Violations</CardTitle>
              <ShieldAlert className="w-4 h-4 text-amber-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-amber-400">
                {summary.schemaFailures}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Invalid JSON or missing fields on 200 OKs
              </div>
            </CardContent>
          </Card>

          {/* Card 4: Tokens & Cost */}
          <Card className="border-slate-800/90 bg-gradient-to-b from-[#161F30]/50 to-[#111827]/80 hover:border-indigo-500/30">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-slate-400">Total Spend & Tokens</CardTitle>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                {formatCost(summary.totalCostUsd)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {formatTokens(summary.totalTokens)} tokens across {summary.totalRequests} calls
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Provider Health & SLA Grid */}
        <div>
          <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Server className="w-4 h-4 text-indigo-400" />
            Upstream Provider SLA Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {(data?.providers || []).map((prov: any) => (
              <Card key={prov.provider} className="border-slate-800/80 bg-slate-900/40 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono font-semibold uppercase text-xs tracking-wider text-slate-200">
                    {prov.provider}
                  </span>
                  <Badge
                    variant={prov.status === 'HEALTHY' ? 'success' : prov.status === 'DEGRADED' ? 'warning' : 'destructive'}
                    size="sm"
                  >
                    {prov.status === 'HEALTHY' && <CheckCircle2 className="w-3 h-3" />}
                    {prov.status === 'DEGRADED' && <AlertTriangle className="w-3 h-3" />}
                    {prov.status}
                  </Badge>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Uptime SLA</span>
                    <span className="font-mono text-slate-200 font-medium">{prov.uptimePercent}%</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Avg Latency</span>
                    <span className="font-mono text-slate-200 font-medium">{formatLatency(prov.avgLatency)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Invocations</span>
                    <span className="font-mono text-slate-200">{prov.totalRequests}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Cost</span>
                    <span className="font-mono text-emerald-400">{formatCost(prov.costUsd)}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Latency Percentiles Curve */}
          <Card className="lg:col-span-2 border-slate-800">
            <CardHeader>
              <CardTitle>Latency Distribution Over Time</CardTitle>
              <CardDescription>
                Comparing P95 tail latency against P50 median across 2-hour sample intervals
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LatencyChart data={data?.timeline || []} />
            </CardContent>
          </Card>

          {/* Request Volume Breakdown */}
          <Card className="border-slate-800">
            <CardHeader>
              <CardTitle>Invocation Volume</CardTitle>
              <CardDescription>
                Request volume and error rates partitioned by time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RequestVolumeChart data={data?.timeline || []} />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
