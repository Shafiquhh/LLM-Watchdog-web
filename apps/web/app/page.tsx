'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  Flame,
  Layers,
  Radio,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

export default function LandingPage() {
  const [sdkTab, setSdkTab] = useState<'openai' | 'anthropic'>('openai');
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0B0F17]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-0.5 shadow-lg shadow-indigo-500/25 flex items-center justify-center">
              <div className="h-full w-full bg-[#0B0F17] rounded-[10px] flex items-center justify-center">
                <Zap className="w-5 h-5 text-indigo-400" />
              </div>
            </div>
            <span className="font-bold text-base text-white tracking-tight">LLM Watchdog</span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs text-slate-400 font-medium">
            <a href="#features" className="hover:text-slate-100 transition-colors">Features</a>
            <a href="#sdk" className="hover:text-slate-100 transition-colors">Client SDK</a>
            <a href="#pricing" className="hover:text-slate-100 transition-colors">Pricing</a>
            <Link href="/dashboard/traces" className="hover:text-slate-100 transition-colors">Trace Explorer</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button variant="primary" size="sm" className="h-9 px-4 text-xs gap-1.5 shadow-indigo-600/30">
                <span>Enter Console</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-24 px-6 border-b border-slate-800/60">
        {/* Glow backdrop effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-indigo-500/10 blur-[130px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[350px] h-[250px] bg-cyan-500/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300 mb-6 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Next-Gen LLM Dependency & Output Observability
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1] mb-6">
            Never let upstream LLM errors{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
              blindside your app
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-400 leading-relaxed mb-8">
            A lightweight, non-blocking telemetry client SDK with transparent wrappers for OpenAI & Anthropic. Track P95/P99 latency spikes, 429 rate limit cascades, token expenditure, and structured JSON schema conformance failures in real-time.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-14">
            <Link href="/dashboard">
              <Button variant="primary" size="lg" className="w-full sm:w-auto text-sm px-6 h-11 gap-2 shadow-xl shadow-indigo-600/30">
                <Activity className="w-4 h-4" />
                <span>Open Live Dashboard</span>
              </Button>
            </Link>
            <Link href="/dashboard/keys">
              <Button variant="outline" size="lg" className="w-full sm:w-auto text-sm px-6 h-11 border-slate-700 bg-slate-900/60 gap-2">
                <Code2 className="w-4 h-4 text-indigo-400" />
                <span>Get API Ingest Key</span>
              </Button>
            </Link>
          </div>

          {/* Live Dependency Health Bar */}
          <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-xl shadow-2xl text-left">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-3 px-1">
              <span className="flex items-center gap-1.5 font-medium text-slate-200">
                <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                Global Upstream LLM Health Status
              </span>
              <span className="font-mono text-[11px] text-slate-500">Live Ingest Telemetry</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17]/80 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-semibold text-slate-200">OPENAI</span>
                  <Badge variant="success" size="sm">99.98%</Badge>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">P95: 780ms • Nominal</div>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-950/10 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-semibold text-slate-200">ANTHROPIC</span>
                  <Badge variant="warning" size="sm">DEGRADED</Badge>
                </div>
                <div className="text-[11px] text-amber-400 font-mono">3x 429 Rate Limits detected</div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0B0F17]/80 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-semibold text-slate-200">GEMINI</span>
                  <Badge variant="success" size="sm">100%</Badge>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">P95: 920ms • Nominal</div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0B0F17]/80 p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-xs font-semibold text-slate-200">GROQ</span>
                  <Badge variant="success" size="sm">100%</Badge>
                </div>
                <div className="text-[11px] text-emerald-400 font-mono">P95: 195ms • Ultra-fast</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive SDK Snippet Section */}
      <section id="sdk" className="py-20 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <Badge variant="purple" className="mb-3">Zero-Friction Integration</Badge>
          <h2 className="text-3xl font-bold tracking-tight text-white mb-3">
            Two lines of code. Zero added user latency.
          </h2>
          <p className="text-slate-400 text-sm max-w-xl mx-auto">
            Our client SDK wraps standard OpenAI and Anthropic SDKs seamlessly. Telemetry packets are buffered and flushed asynchronously in the background.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-[#0B0F17]/80">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSdkTab('openai')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  sdkTab === 'openai'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                OpenAI (TypeScript)
              </button>
              <button
                onClick={() => setSdkTab('anthropic')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  sdkTab === 'anthropic'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Anthropic (TypeScript)
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const text =
                  sdkTab === 'openai'
                    ? `import OpenAI from 'openai';\nimport { initMonitor } from 'llm-watchdog';\n\nconst monitor = initMonitor({ apiKey: process.env.WATCHDOG_API_KEY });\nconst openai = monitor.wrapOpenAI(new OpenAI());\n\n// All completions now tracked with P95 latency & schema verification\nconst completion = await openai.chat.completions.create({\n  model: 'gpt-4o',\n  messages: [{ role: 'user', content: 'Extract invoice JSON' }],\n  response_format: { type: 'json_object' },\n});`
                    : `import Anthropic from '@anthropic-ai/sdk';\nimport { initMonitor } from 'llm-watchdog';\n\nconst monitor = initMonitor({ apiKey: process.env.WATCHDOG_API_KEY });\nconst anthropic = monitor.wrapAnthropic(new Anthropic());\n\nconst msg = await anthropic.messages.create({\n  model: 'claude-3-5-sonnet-20241022',\n  messages: [{ role: 'user', content: 'Summarize ticket' }],\n});`;
                handleCopy(text);
              }}
              className="h-7 px-2.5 text-xs border-slate-700 bg-slate-900"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>

          <pre className="p-6 font-mono text-xs text-slate-300 bg-[#0B0F17] overflow-x-auto leading-relaxed">
            {sdkTab === 'openai' ? (
              <>
                <span className="text-indigo-400">import</span> OpenAI <span className="text-indigo-400">from</span> <span className="text-emerald-400">&apos;openai&apos;</span>;{'\n'}
                <span className="text-indigo-400">import</span> {'{ initMonitor }'} <span className="text-indigo-400">from</span> <span className="text-emerald-400">&apos;llm-watchdog&apos;</span>;{'\n\n'}
                <span className="text-slate-500">// 1. Initialize client watchdog</span>{'\n'}
                <span className="text-indigo-400">const</span> monitor = <span className="text-cyan-400">initMonitor</span>({'{'} apiKey: process.env.WATCHDOG_API_KEY {'}'});{'\n\n'}
                <span className="text-slate-500">// 2. Transparently wrap the official SDK</span>{'\n'}
                <span className="text-indigo-400">const</span> openai = monitor.<span className="text-cyan-400">wrapOpenAI</span>(<span className="text-indigo-400">new</span> OpenAI());{'\n\n'}
                <span className="text-slate-500">// 3. Make completions as usual — latency, tokens & schema diffs are buffered non-blocking!</span>{'\n'}
                <span className="text-indigo-400">const</span> completion = <span className="text-indigo-400">await</span> openai.chat.completions.<span className="text-cyan-400">create</span>({'{'}{'\n'}
                {'  '}model: <span className="text-emerald-400">&apos;gpt-4o&apos;</span>,{'\n'}
                {'  '}messages: [{'{'} role: <span className="text-emerald-400">&apos;user&apos;</span>, content: <span className="text-emerald-400">&apos;Extract invoice JSON&apos;</span> {'}'}],{'\n'}
                {'  '}response_format: {'{'} type: <span className="text-emerald-400">&apos;json_object&apos;</span> {'}'},{'\n'}
                {'}'});
              </>
            ) : (
              <>
                <span className="text-indigo-400">import</span> Anthropic <span className="text-indigo-400">from</span> <span className="text-emerald-400">&apos;@anthropic-ai/sdk&apos;</span>;{'\n'}
                <span className="text-indigo-400">import</span> {'{ initMonitor }'} <span className="text-indigo-400">from</span> <span className="text-emerald-400">&apos;llm-watchdog&apos;</span>;{'\n\n'}
                <span className="text-slate-500">// 1. Initialize client watchdog</span>{'\n'}
                <span className="text-indigo-400">const</span> monitor = <span className="text-cyan-400">initMonitor</span>({'{'} apiKey: process.env.WATCHDOG_API_KEY {'}'});{'\n\n'}
                <span className="text-slate-500">// 2. Wrap Anthropic client instance</span>{'\n'}
                <span className="text-indigo-400">const</span> anthropic = monitor.<span className="text-cyan-400">wrapAnthropic</span>(<span className="text-indigo-400">new</span> Anthropic());{'\n\n'}
                <span className="text-indigo-400">const</span> message = <span className="text-indigo-400">await</span> anthropic.messages.<span className="text-cyan-400">create</span>({'{'}{'\n'}
                {'  '}model: <span className="text-emerald-400">&apos;claude-3-5-sonnet-20241022&apos;</span>,{'\n'}
                {'  '}max_tokens: <span className="text-amber-400">1024</span>,{'\n'}
                {'  '}messages: [{'{'} role: <span className="text-emerald-400">&apos;user&apos;</span>, content: <span className="text-emerald-400">&apos;Summarize ticket&apos;</span> {'}'}],{'\n'}
                {'}'});
              </>
            )}
          </pre>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="py-20 px-6 border-t border-slate-800/80 bg-slate-950/40">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <Badge variant="cyan" className="mb-3">Engine Capabilities</Badge>
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Engineered specifically for production LLM dependencies
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-slate-800 p-6 bg-slate-900/40">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-4">
                <Clock className="w-5 h-5 text-amber-400" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">P95 / P99 Tail Latency Tracking</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Detect when an upstream model is hanging or slowing down before your users complain. Graph P50 vs P95 percentiles across time intervals.
              </p>
            </Card>

            <Card className="border-slate-800 p-6 bg-slate-900/40">
              <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-4">
                <Flame className="w-5 h-5 text-rose-400" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">429 Rate Limit Surge Detection</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Catch unexpected token or request per minute rate limit floods instantly and route traffic to fallbacks before your queues backup.
              </p>
            </Card>

            <Card className="border-slate-800 p-6 bg-slate-900/40">
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
                <ShieldAlert className="w-5 h-5 text-indigo-400" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">JSON Schema Conformance Diffs</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                When an LLM returns a 200 OK but hallucinates invalid JSON types or misses required properties, Watchdog tags the trace and shows the error diff.
              </p>
            </Card>

            <Card className="border-slate-800 p-6 bg-slate-900/40">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
                <Terminal className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">Zero-Overhead Async Dispatch</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Telemetry is buffered in memory and flushed via keepalive fetch requests in the background. Your application code never experiences added blocking latency.
              </p>
            </Card>

            <Card className="border-slate-800 p-6 bg-slate-900/40">
              <div className="h-10 w-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-4">
                <Server className="w-5 h-5 text-cyan-400" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">Multi-Provider SLA Comparison</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Compare OpenAI GPT-4o against Anthropic Claude 3.5 Sonnet and Groq Llama 3 side-by-side on real production traffic with exact token pricing.
              </p>
            </Card>

            <Card className="border-slate-800 p-6 bg-slate-900/40">
              <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-4">
                <Zap className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">Automated Slack Webhook Alerts</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Configurable threshold policies post rich incident blocks to your engineering Slack channels the moment error thresholds are breached.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Matrix Section */}
      <section id="pricing" className="py-20 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <Badge variant="purple" className="mb-3">Transparent Pricing</Badge>
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Start free, scale effortlessly
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Free */}
          <Card className="border-slate-800 bg-slate-900/40 p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Developer</h3>
              <div className="mt-2 mb-4">
                <span className="text-3xl font-bold text-white">$0</span>
                <span className="text-xs text-slate-400"> / month</span>
              </div>
              <p className="text-xs text-slate-400 mb-6">For personal projects and local development.</p>
              <div className="space-y-2.5 text-xs text-slate-300">
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 10,000 monthly traces</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 24h retention</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> OpenAI & Anthropic SDK</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 1 Slack Alert Rule</div>
              </div>
            </div>
            <Link href="/dashboard" className="mt-8">
              <Button variant="outline" className="w-full text-xs">Start Free</Button>
            </Link>
          </Card>

          {/* Scale Pro */}
          <Card className="border-indigo-500 bg-slate-900/80 p-6 flex flex-col justify-between relative shadow-xl shadow-indigo-500/10">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-md">
                Most Popular
              </span>
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Scale Pro</h3>
              <div className="mt-2 mb-4">
                <span className="text-3xl font-bold text-white">$49</span>
                <span className="text-xs text-slate-400"> / month</span>
              </div>
              <p className="text-xs text-slate-400 mb-6">For production apps requiring uptime SLA assurance.</p>
              <div className="space-y-2.5 text-xs text-slate-300">
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 500,000 monthly traces</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 30-day retention</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> P95 / P99 Anomaly Alerts</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Schema Conformance Diffs</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Unlimited Slack Webhooks</div>
              </div>
            </div>
            <Link href="/dashboard" className="mt-8">
              <Button variant="primary" className="w-full text-xs">Launch Scale Pro</Button>
            </Link>
          </Card>

          {/* Enterprise */}
          <Card className="border-slate-800 bg-slate-900/40 p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Enterprise</h3>
              <div className="mt-2 mb-4">
                <span className="text-3xl font-bold text-white">$299</span>
                <span className="text-xs text-slate-400"> / month</span>
              </div>
              <p className="text-xs text-slate-400 mb-6">For multi-team organizations with compliance needs.</p>
              <div className="space-y-2.5 text-xs text-slate-300">
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Unlimited telemetry traces</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 1-year retention</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> PII & Prompt Masking</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Dedicated Solutions Engineer</div>
              </div>
            </div>
            <Link href="/dashboard" className="mt-8">
              <Button variant="outline" className="w-full text-xs">Contact Sales</Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-10 px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-400" />
            <span className="text-slate-300 font-semibold">LLM Watchdog</span>
            <span>— The Observability Layer for Production LLMs</span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <Link href="/dashboard" className="hover:text-white">Console</Link>
            <Link href="/dashboard/traces" className="hover:text-white">Traces</Link>
            <Link href="/dashboard/keys" className="hover:text-white">API Keys</Link>
            <Link href="/dashboard/alerts" className="hover:text-white">Alerts</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
