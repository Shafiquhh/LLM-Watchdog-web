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
  Mail,
  MessageSquare,
  Radio,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

export default function LandingPage() {
  const [sdkTab, setSdkTab] = useState<'typescript' | 'python' | 'java' | 'curl'>('typescript');
  const [copied, setCopied] = useState(false);

  // Contact Form State
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);
  const [contactError, setContactError] = useState('');

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail || !contactMessage) return;
    setContactSubmitting(true);
    setContactError('');
    setContactSuccess(false);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          message: contactMessage,
        }),
      });

      if (res.ok) {
        setContactSuccess(true);
        setContactName('');
        setContactEmail('');
        setContactMessage('');
      } else {
        const data = await res.json();
        setContactError(data.error || 'Failed to send message.');
      }
    } catch {
      setContactError('Network error. Please try again.');
    } finally {
      setContactSubmitting(false);
    }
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

          {/* Quick Install Pill */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            <div className="flex items-center gap-2.5 bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-full px-4 py-2 text-xs font-mono text-slate-300 shadow-xl backdrop-blur-md">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-slate-500">$</span>
              <span className="text-indigo-200">npm install llm-watchdog</span>
              <button
                onClick={() => handleCopy('npm install llm-watchdog')}
                className="ml-2 text-slate-400 hover:text-white transition-colors"
                title="Copy install command"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <a
              href="https://www.npmjs.com/package/llm-watchdog"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-800 bg-slate-900/40 text-xs text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
            >
              <span>npm v0.1.0</span>
              <ExternalLink className="w-3 h-3 text-indigo-400" />
            </a>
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
          <p className="text-slate-400 text-sm max-w-xl mx-auto mb-4">
            Install via npm or stream telemetry directly over HTTP. Our client SDK wraps OpenAI, Google Gemini, and Anthropic seamlessly.
          </p>
          <div className="inline-flex items-center gap-2 bg-[#0B0F17] border border-slate-800 rounded-full px-4 py-1.5 text-xs font-mono text-slate-300 shadow-inner">
            <span className="text-slate-500">$</span>
            <span className="text-indigo-400">npm install llm-watchdog</span>
            <button
              onClick={() => handleCopy('npm install llm-watchdog')}
              className="text-slate-500 hover:text-white ml-1 transition-colors"
              title="Copy install command"
            >
              <Copy className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-[#0B0F17]/80">
            <div className="flex items-center gap-2">
              {(['typescript', 'python', 'java', 'curl'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSdkTab(tab)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    sdkTab === tab
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab === 'typescript'
                    ? 'TypeScript / Node.js'
                    : tab === 'python'
                    ? 'Python'
                    : tab === 'java'
                    ? 'Java'
                    : 'cURL / REST API'}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const text =
                  sdkTab === 'typescript'
                    ? `import OpenAI from 'openai';\nimport { initMonitor } from 'llm-watchdog';\n\nconst monitor = initMonitor({ apiKey: process.env.WATCHDOG_API_KEY });\nconst openai = monitor.wrapOpenAI(new OpenAI());\n\n// All completions now tracked with P95 latency & schema verification\nconst completion = await openai.chat.completions.create({\n  model: 'gpt-4o',\n  messages: [{ role: 'user', content: 'Extract invoice JSON' }],\n  response_format: { type: 'json_object' },\n});`
                    : sdkTab === 'python'
                    ? `from openai import OpenAI\nfrom watchdog import LLMWatchdog\n\nclient = OpenAI()\nLLMWatchdog(client, api_key="saas_live_...")\n\n# Completions automatically intercepted and telemetry pushed non-blocking\nresponse = client.chat.completions.create(\n    model="gpt-4o",\n    messages=[{"role": "user", "content": "Explain quantum physics"}]\n)`
                    : sdkTab === 'java'
                    ? `HttpClient client = HttpClient.newHttpClient();\nString payload = "{\\"provider\\":\\"openai\\",\\"model\\":\\"gpt-4o\\",\\"latencyMs\\":420,\\"promptTokens\\":15,\\"completionTokens\\":30,\\"status\\":\\"success\\"}";\nHttpRequest request = HttpRequest.newBuilder().uri(URI.create("https://llm-watchdog-web.vercel.app/api/v1/ingest")).header("Authorization", "Bearer saas_live_...").header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString(payload)).build();\nclient.sendAsync(request, HttpResponse.BodyHandlers.discarding());`
                    : `curl -X POST https://llm-watchdog-web.vercel.app/api/v1/ingest \\\n  -H "Authorization: Bearer saas_live_..." \\\n  -H "Content-Type: application/json" \\\n  -d '{"provider":"gemini","model":"gemini-3.6-flash","latencyMs":350,"promptTokens":20,"completionTokens":45,"status":"success","promptSnippet":"Explain black holes"}'`;
                handleCopy(text);
              }}
              className="h-7 px-2.5 text-xs border-slate-700 bg-slate-900"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>

          <pre className="p-6 font-mono text-xs text-slate-300 bg-[#0B0F17] overflow-x-auto leading-relaxed">
            {sdkTab === 'typescript' && `import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { initMonitor } from 'llm-watchdog';

// 1. Initialize client watchdog
const monitor = initMonitor({ apiKey: process.env.WATCHDOG_API_KEY });

// 2. Transparently wrap any client SDK (1 line of code)
const openai = monitor.wrapOpenAI(new OpenAI());
const genAI = monitor.wrapGemini(new GoogleGenerativeAI(process.env.GEMINI_API_KEY!));

// 3. Make completions as usual — latency, tokens & schema diffs are buffered non-blocking!
const completion = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Extract invoice JSON' }],
  response_format: { type: 'json_object' },
});`}

            {sdkTab === 'python' && `import time, threading, requests
from openai import OpenAI

# 1. Drop-in non-blocking LLM Watchdog wrapper for Python
class LLMWatchdog:
    def __init__(self, client, api_key="saas_live_...", endpoint="https://llm-watchdog-web.vercel.app/api/v1/ingest"):
        self.api_key = api_key
        self.endpoint = endpoint
        self._orig = client.chat.completions.create
        client.chat.completions.create = self._intercept

    def _intercept(self, *args, **kwargs):
        start = time.time()
        res = self._orig(*args, **kwargs)
        latency_ms = int((time.time() - start) * 1000)
        usage = getattr(res, "usage", None)

        # Dispatch telemetry asynchronously in background thread
        payload = {
            "provider": "openai",
            "model": kwargs.get("model", "gpt-4o"),
            "promptTokens": usage.prompt_tokens if usage else 0,
            "completionTokens": usage.completion_tokens if usage else 0,
            "latencyMs": latency_ms,
            "status": "success"
        }
        threading.Thread(
            target=requests.post,
            args=(self.endpoint,),
            kwargs={"headers": {"Authorization": f"Bearer {self.api_key}"}, "json": payload},
            daemon=True
        ).start()
        return res

# 2. Call OpenAI normally in your app
client = OpenAI()
LLMWatchdog(client, api_key="saas_live_...")

response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Explain quantum physics"}]
)`}

            {sdkTab === 'java' && `import java.net.URI;
import java.net.http.*;

// Send trace from Java (Spring Boot, Micronaut, Quarkus, or Plain Java 11+)
HttpClient client = HttpClient.newHttpClient();

String payload = """
{
  "provider": "openai",
  "model": "gpt-4o",
  "latencyMs": 420,
  "promptTokens": 15,
  "completionTokens": 30,
  "status": "success"
}
""";

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://llm-watchdog-web.vercel.app/api/v1/ingest"))
    .header("Content-Type", "application/json")
    .header("Authorization", "Bearer saas_live_...")
    .POST(HttpRequest.BodyPublishers.ofString(payload))
    .build();

client.sendAsync(request, HttpResponse.BodyHandlers.discarding());`}

            {sdkTab === 'curl' && `curl -X POST https://llm-watchdog-web.vercel.app/api/v1/ingest \\
  -H "Authorization: Bearer saas_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "provider": "gemini",
    "model": "gemini-3.6-flash",
    "latencyMs": 350,
    "promptTokens": 20,
    "completionTokens": 45,
    "status": "success",
    "promptSnippet": "Explain black holes",
    "responseSnippet": "A black hole is formed when massive matter collapses..."
  }'`}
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
            <Link href="#contact" className="mt-8">
              <Button variant="outline" className="w-full text-xs">Contact Sales</Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 px-6 border-t border-slate-800/80 bg-slate-950/60">
        <div className="max-w-2xl mx-auto text-center">
          <Badge variant="purple" className="mb-3">
            <Mail className="w-3.5 h-3.5 mr-1 text-indigo-400" /> Contact Engineering
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-white mb-3">
            Get in touch with our team
          </h2>
          <p className="text-slate-400 text-sm mb-8">
            Have questions about custom model integrations, enterprise volume, or architecture? Send a message and we will respond directly.
          </p>

          <Card className="border-slate-800 bg-[#0B0F17]/90 text-left p-6 sm:p-8 backdrop-blur-md shadow-2xl">
            {contactSuccess ? (
              <div className="text-center py-8 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-white">Message Delivered!</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Thank you for reaching out. We have received your inquiry and our team will get back to you shortly.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setContactSuccess(false)}
                  className="mt-4 text-xs border-slate-700 text-slate-300"
                >
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                {contactError && (
                  <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-lg">
                    {contactError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Your Name <span className="text-slate-500">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Alex Smith"
                    className="w-full bg-slate-900/80 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email Address <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full bg-slate-900/80 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Message <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Describe your project, expected volume, or questions..."
                    className="w-full bg-slate-900/80 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={contactSubmitting}
                  variant="primary"
                  className="w-full text-xs py-2.5 flex items-center justify-center gap-2"
                >
                  {contactSubmitting ? (
                    'Sending Message...'
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Send Message
                    </>
                  )}
                </Button>
              </form>
            )}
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
            <Link href="#contact" className="hover:text-white">Contact</Link>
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
