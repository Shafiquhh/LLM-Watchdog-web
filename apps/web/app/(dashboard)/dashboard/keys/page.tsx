'use client';

import React, { useEffect, useState } from 'react';
import { DashboardHeader } from '@/components/dashboard/header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import {
  KeyRound,
  Plus,
  Copy,
  Check,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Terminal,
  Code2,
  ExternalLink,
} from 'lucide-react';

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Key creation state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [createdKeyData, setCreatedKeyData] = useState<any | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Quickstart tab selection
  const [sdkTab, setSdkTab] = useState<'gateway' | 'typescript' | 'python' | 'java' | 'curl'>('gateway');

  const fetchKeys = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/keys');
      if (res.ok) {
        const json = await res.json();
        setKeys(json.keys || []);
      }
    } catch (err) {
      console.error('Failed to load keys:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeys();
  }, []);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName.trim() }),
      });

      if (res.ok) {
        const json = await res.json();
        setCreatedKeyData(json.key);
        fetchKeys();
      }
    } catch (err) {
      console.error('Failed to create key:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteKey = async (id: string) => {
    if (!confirm('Are you sure you want to revoke this API key? Applications using it will be rejected.')) {
      return;
    }

    try {
      const res = await fetch(`/api/keys?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setKeys((prev) => prev.filter((k) => k.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete key:', err);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeKeyPrefix = keys[0]?.keyPrefix || 'saas_live_...';

  return (
    <>
      <DashboardHeader
        title="API Key Management"
        subtitle="Manage custom ingestion tokens and setup your llm-watchdog SDK integration"
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Top Header Card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Active Ingestion Keys</h2>
            <p className="text-xs text-slate-400">
              Pass your API key in the <code className="text-indigo-400 font-mono">Authorization: Bearer &lt;key&gt;</code> header.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setNewKeyName('');
              setCreatedKeyData(null);
              setIsModalOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Generate New Key
          </Button>
        </div>

        {/* Keys Table Card */}
        <Card className="border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 font-medium">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Key Prefix</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4">Last Ingestion</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      Loading API keys...
                    </td>
                  </tr>
                ) : keys.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No API keys generated yet. Click &quot;Generate New Key&quot; to start ingesting telemetry.
                    </td>
                  </tr>
                ) : (
                  keys.map((key) => (
                    <tr key={key.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4 font-medium text-slate-200 flex items-center gap-2">
                        <KeyRound className="w-3.5 h-3.5 text-indigo-400" />
                        {key.name}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-[11px]">
                          {key.keyPrefix}••••••••••••••••
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {new Date(key.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {key.lastUsedAt ? (
                          <span className="text-emerald-400 flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            {new Date(key.lastUsedAt).toLocaleTimeString()}
                          </span>
                        ) : (
                          <span className="text-slate-500">Never</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteKey(key.id)}
                          className="h-7 px-2.5 text-xs gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          Revoke
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Integration Quickstart Card */}
        <Card className="border-slate-800">
          <CardHeader>
            <CardTitle className="text-sm">
              <Code2 className="w-4 h-4 text-indigo-400" />
              Quickstart Integration Code
            </CardTitle>
            <CardDescription>
              Drop non-blocking telemetry into your TypeScript, Python, Java, or REST backend
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-indigo-950/20 border border-indigo-500/20 rounded-xl text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <Terminal className="w-4 h-4 text-indigo-400" />
                <span className="font-medium">Step 1: Install Official SDK:</span>
                <code className="font-mono text-indigo-300 bg-indigo-900/40 px-2 py-0.5 rounded border border-indigo-500/30">
                  npm install llm-watchdog
                </code>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleCopy('npm install llm-watchdog')}
                  className="text-slate-400 hover:text-white flex items-center gap-1 text-[11px] transition-colors"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
                <a
                  href="https://www.npmjs.com/package/llm-watchdog"
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-400 hover:underline text-[11px] flex items-center gap-1"
                >
                  npm page <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              {(['gateway', 'typescript', 'python', 'java', 'curl'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSdkTab(tab)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    sdkTab === tab
                      ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab === 'gateway'
                    ? '⚡ AI Gateway (No SDK Needed)'
                    : tab === 'typescript'
                    ? 'TypeScript SDK'
                    : tab === 'python'
                    ? 'Python'
                    : tab === 'java'
                    ? 'Java'
                    : 'cURL / REST API'}
                </button>
              ))}
            </div>

            <div className="relative">
              <pre className="font-mono text-xs text-slate-300 bg-[#0B0F17] p-4 rounded-xl border border-slate-800 overflow-x-auto leading-relaxed">
                {sdkTab === 'gateway' && `// 1-Line Helicone-style Proxy: Zero SDK install, works in any language!
import OpenAI from 'openai';

const openai = new OpenAI({
  baseURL: 'https://llm-watchdog-web.vercel.app/api/v1/gateway/openai',
  apiKey: process.env.OPENAI_API_KEY, // Standard OpenAI key
  defaultHeaders: {
    'x-watchdog-key': '${activeKeyPrefix}...', // Your LLM-Watchdog ingestion key
  },
});

// Telemetry, latency, token usage & cost are tracked automatically
const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Explain quantum computing in one sentence.' }],
});`}

                {sdkTab === 'typescript' && `import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { initMonitor } from 'llm-watchdog';

// 1. Initialize telemetry watchdog
const monitor = initMonitor({
  apiKey: process.env.WATCHDOG_API_KEY || '${activeKeyPrefix}...',
});

// 2. Wrap your OpenAI or Google Gemini client instance (1-line wrapper!)
const openai = monitor.wrapOpenAI(new OpenAI({ apiKey: process.env.OPENAI_API_KEY }));
const genAI = monitor.wrapGemini(new GoogleGenerativeAI(process.env.GEMINI_API_KEY!));

// 3. Make LLM calls normally — tokens, latency & costs are buffered non-blocking!
const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Generate structured JSON' }],
  response_format: { type: 'json_object' },
});`}

                {sdkTab === 'python' && `import time, threading, requests
from openai import OpenAI

# 1. Non-blocking LLM Watchdog wrapper for Python
class LLMWatchdog:
    def __init__(self, client, api_key="${activeKeyPrefix}...", endpoint="https://llm-watchdog-web.vercel.app/api/v1/ingest"):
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

# 2. Call OpenAI as usual in your application
client = OpenAI()
LLMWatchdog(client, api_key="${activeKeyPrefix}...")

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
    .header("Authorization", "Bearer ${activeKeyPrefix}...")
    .POST(HttpRequest.BodyPublishers.ofString(payload))
    .build();

client.sendAsync(request, HttpResponse.BodyHandlers.discarding());`}

                {sdkTab === 'curl' && `curl -X POST https://llm-watchdog-web.vercel.app/api/v1/ingest \\
  -H "Authorization: Bearer ${activeKeyPrefix}..." \\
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

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const code =
                    sdkTab === 'gateway'
                      ? `import OpenAI from 'openai';\n\nconst openai = new OpenAI({\n  baseURL: 'https://llm-watchdog-web.vercel.app/api/v1/gateway/openai',\n  apiKey: process.env.OPENAI_API_KEY,\n  defaultHeaders: {\n    'x-watchdog-key': '${activeKeyPrefix}...',\n  },\n});`
                      : sdkTab === 'typescript'
                      ? `import OpenAI from 'openai';\nimport { initMonitor } from 'llm-watchdog';\nconst monitor = initMonitor({ apiKey: '${activeKeyPrefix}...' });\nconst openai = monitor.wrapOpenAI(new OpenAI());`
                      : sdkTab === 'python'
                      ? `from openai import OpenAI\nfrom watchdog import LLMWatchdog\nclient = OpenAI()\nLLMWatchdog(client, api_key='${activeKeyPrefix}...')`
                      : sdkTab === 'java'
                      ? `HttpRequest request = HttpRequest.newBuilder().uri(URI.create("https://llm-watchdog-web.vercel.app/api/v1/ingest")).header("Authorization", "Bearer ${activeKeyPrefix}...").build();`
                      : `curl -X POST https://llm-watchdog-web.vercel.app/api/v1/ingest -H "Authorization: Bearer ${activeKeyPrefix}..." -H "Content-Type: application/json" -d '{"provider":"openai","model":"gpt-4o","promptTokens":10,"completionTokens":20}'`;
                  handleCopy(code);
                }}
                className="absolute top-3 right-3 h-7 px-2.5 text-xs bg-slate-900/80 border-slate-700"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Generate Key Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Generate Ingestion API Key"
        description="Creates a new cryptographically signed token for your services"
      >
        {createdKeyData ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs">
              <div className="flex items-center gap-2 font-semibold text-emerald-400 mb-1">
                <ShieldCheck className="w-4 h-4" />
                API Key Created Successfully
              </div>
              <p className="text-slate-300">
                Please copy this key now. For security purposes, you will not be able to view it again.
              </p>
            </div>

            <div>
              <label className="text-xs text-slate-400 mb-1 block">API Token</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={createdKeyData.rawKey}
                  className="w-full bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-emerald-400 focus:outline-none select-all"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleCopy(createdKeyData.rawKey)}
                  className="shrink-0 h-9"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateKey} className="space-y-4">
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">Key Label / Service Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Production Ingestion Gateway"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                className="w-full bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                Generate Key
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
