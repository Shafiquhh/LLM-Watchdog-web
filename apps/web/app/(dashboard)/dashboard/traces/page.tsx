'use client';

import React, { useEffect, useState } from 'react';
import { DashboardHeader } from '@/components/dashboard/header';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { formatCost, formatLatency, formatTokens } from '@/lib/utils';
import {
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Code2,
  Terminal,
  ShieldAlert,
} from 'lucide-react';

export default function TraceInspectorPage() {
  const [traces, setTraces] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [provider, setProvider] = useState('all');
  const [statusCode, setStatusCode] = useState('all');
  const [schemaValid, setSchemaValid] = useState('all');

  // Selected trace for detail drawer
  const [selectedTrace, setSelectedTrace] = useState<any | null>(null);

  const fetchTraces = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '15',
        provider,
        statusCode,
        schemaValid,
      });
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/traces?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTraces(data.traces || []);
        setTotal(data.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to load traces:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTraces();
  }, [page, provider, statusCode, schemaValid]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchTraces();
  };

  return (
    <>
      <DashboardHeader
        title="Telemetry Trace Inspector"
        subtitle="Searchable log explorer for LLM prompts, model outputs, token expenditure, and schema conformance"
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Filter Controls Card */}
        <Card className="p-4 border-slate-800 bg-slate-900/40">
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search bar */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search prompts, responses, or error messages..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#0B0F17] border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            {/* Filter dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={provider}
                onChange={(e) => { setProvider(e.target.value); setPage(1); }}
                className="bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Providers</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="gemini">Gemini</option>
                <option value="groq">Groq</option>
              </select>

              <select
                value={statusCode}
                onChange={(e) => { setStatusCode(e.target.value); setPage(1); }}
                className="bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Status</option>
                <option value="200">200 OK</option>
                <option value="429">429 Rate Limit</option>
                <option value="503">503 Gateway Timeout</option>
              </select>

              <select
                value={schemaValid}
                onChange={(e) => { setSchemaValid(e.target.value); setPage(1); }}
                className="bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="all">All Conformance</option>
                <option value="true">Schema Valid</option>
                <option value="false">Schema Violations</option>
              </select>

              <Button type="submit" variant="secondary" size="sm" className="h-8 text-xs">
                Search
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={fetchTraces}
                className="h-8 text-xs text-slate-400"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </form>
        </Card>

        {/* Traces Table */}
        <Card className="border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 font-medium">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Provider / Model</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Latency</th>
                  <th className="py-3 px-4">Tokens</th>
                  <th className="py-3 px-4">Cost</th>
                  <th className="py-3 px-4">Schema Conformance</th>
                  <th className="py-3 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      Loading telemetry traces...
                    </td>
                  </tr>
                ) : traces.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      No traces match current filter criteria.
                    </td>
                  </tr>
                ) : (
                  traces.map((trace) => {
                    const is200 = trace.statusCode === 200;
                    const is429 = trace.statusCode === 429;
                    const latencyColor =
                      trace.latencyMs < 500
                        ? 'text-emerald-400'
                        : trace.latencyMs < 2000
                        ? 'text-amber-400'
                        : 'text-rose-400';

                    return (
                      <tr
                        key={trace.id}
                        className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                        onClick={() => setSelectedTrace(trace)}
                      >
                        <td className="py-3 px-4 font-mono text-slate-400 text-[11px] whitespace-nowrap">
                          {new Date(trace.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          <span className="text-slate-600 block text-[10px]">
                            {new Date(trace.timestamp).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-200 uppercase text-[11px] font-mono">
                            {trace.provider}
                          </div>
                          <div className="text-slate-400 text-[11px] truncate max-w-[180px]">
                            {trace.model}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={is200 ? 'success' : is429 ? 'destructive' : 'destructive'}
                            size="sm"
                          >
                            {trace.statusCode}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 font-mono font-medium">
                          <span className={latencyColor}>{formatLatency(trace.latencyMs)}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-300 text-[11px]">
                          {formatTokens(trace.totalTokens)}
                          <span className="text-[10px] text-slate-500 block">
                            {trace.promptTokens} in / {trace.completionTokens} out
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-emerald-400 text-[11px]">
                          {formatCost(trace.costUsd)}
                        </td>
                        <td className="py-3 px-4">
                          {trace.schemaValid ? (
                            <Badge variant="success" size="sm">
                              <CheckCircle2 className="w-3 h-3" />
                              Valid
                            </Badge>
                          ) : (
                            <Badge variant="warning" size="sm">
                              <ShieldAlert className="w-3 h-3" />
                              Violation
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-slate-400 hover:text-white"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTrace(trace);
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-800 text-xs text-slate-400">
            <div>
              Showing {traces.length > 0 ? (page - 1) * 15 + 1 : 0} to {Math.min(page * 15, total)} of{' '}
              <strong className="text-slate-200">{total}</strong> traces
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="h-7 px-2 border-slate-800"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </Button>
              <span className="font-mono text-[11px] px-2">Page {page}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={page * 15 >= total}
                onClick={() => setPage(page + 1)}
                className="h-7 px-2 border-slate-800"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Trace Detail Modal */}
      {selectedTrace && (
        <Modal
          isOpen={!!selectedTrace}
          onClose={() => setSelectedTrace(null)}
          title={`Trace Details: ${selectedTrace.provider.toUpperCase()} / ${selectedTrace.model}`}
          description={`ID: ${selectedTrace.id} • Latency: ${formatLatency(selectedTrace.latencyMs)} • Cost: ${formatCost(selectedTrace.costUsd)}`}
          size="lg"
        >
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            {/* Status & Conformance Header */}
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">HTTP Status</span>
                <span className="font-mono text-sm font-bold text-slate-200">{selectedTrace.statusCode}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">Duration</span>
                <span className="font-mono text-sm font-bold text-amber-400">{formatLatency(selectedTrace.latencyMs)}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">Tokens</span>
                <span className="font-mono text-sm font-bold text-indigo-400">{selectedTrace.totalTokens}</span>
              </div>
              <div className="h-6 w-px bg-slate-800" />
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">Schema Check</span>
                {selectedTrace.schemaValid ? (
                  <Badge variant="success" size="sm">Valid</Badge>
                ) : (
                  <Badge variant="destructive" size="sm">Violated</Badge>
                )}
              </div>
            </div>

            {/* Schema Errors Diff Box (if violation) */}
            {selectedTrace.schemaErrors && (
              <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-950/20">
                <div className="text-xs font-semibold text-rose-400 flex items-center gap-1.5 mb-2">
                  <ShieldAlert className="w-4 h-4" />
                  JSON Schema Conformance Violation Details
                </div>
                <pre className="font-mono text-[11px] text-rose-200 bg-black/50 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap">
                  {(() => {
                    try {
                      return JSON.stringify(JSON.parse(selectedTrace.schemaErrors), null, 2);
                    } catch {
                      return selectedTrace.schemaErrors;
                    }
                  })()}
                </pre>
              </div>
            )}

            {/* Prompt Snippet */}
            <div>
              <div className="text-xs font-medium text-slate-400 mb-1 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                Prompt / User Input
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3 text-xs text-slate-300 font-mono overflow-x-auto">
                {selectedTrace.promptSnippet || '<No prompt payload captured>'}
              </div>
            </div>

            {/* Response Output Snippet */}
            <div>
              <div className="text-xs font-medium text-slate-400 mb-1 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-emerald-400" />
                Raw Model Response Output
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-3 text-xs text-slate-300 font-mono max-h-48 overflow-y-auto whitespace-pre-wrap">
                {selectedTrace.responseSnippet || selectedTrace.errorMessage || '<Empty response>'}
              </div>
            </div>

            {/* Custom Metadata Tags */}
            {selectedTrace.metadata && (
              <div>
                <div className="text-xs font-medium text-slate-400 mb-1">Trace Context & Metadata</div>
                <pre className="font-mono text-[11px] text-slate-400 bg-[#0B0F17] p-3 rounded-xl border border-slate-800">
                  {selectedTrace.metadata}
                </pre>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
