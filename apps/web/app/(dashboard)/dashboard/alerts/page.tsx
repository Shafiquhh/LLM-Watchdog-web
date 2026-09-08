'use client';

import React, { useEffect, useState } from 'react';
import { DashboardHeader } from '@/components/dashboard/header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import {
  BellRing,
  Plus,
  Trash2,
  Send,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Flame,
  Activity,
  Webhook,
} from 'lucide-react';

export default function AlertsPage() {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testSuccessMessage, setTestSuccessMessage] = useState<string | null>(null);

  // New Rule Form
  const [name, setName] = useState('');
  const [metric, setMetric] = useState('LATENCY_P95');
  const [threshold, setThreshold] = useState('2500');
  const [timeWindowSec, setTimeWindowSec] = useState('300');
  const [webhookUrl, setWebhookUrl] = useState('');

  const fetchRules = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/alerts');
      if (res.ok) {
        const json = await res.json();
        setRules(json.rules || []);
      }
    } catch (err) {
      console.error('Failed to load alert rules:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !webhookUrl.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          metric,
          threshold: Number(threshold),
          timeWindowSec: Number(timeWindowSec),
          webhookUrl: webhookUrl.trim(),
          channelType: 'SLACK',
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setName('');
        setWebhookUrl('');
        fetchRules();
      }
    } catch (err) {
      console.error('Failed to create alert rule:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (rule: any) => {
    try {
      const res = await fetch('/api/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: rule.id, isEnabled: !rule.isEnabled }),
      });
      if (res.ok) {
        setRules((prev) =>
          prev.map((r) => (r.id === rule.id ? { ...r, isEnabled: !r.isEnabled } : r))
        );
      }
    } catch (err) {
      console.error('Failed to toggle rule:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this alert rule?')) return;
    try {
      const res = await fetch(`/api/alerts?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setRules((prev) => prev.filter((r) => r.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete rule:', err);
    }
  };

  const handleTestAlert = async (rule: any) => {
    setTestingId(rule.id);
    setTestSuccessMessage(null);
    try {
      const res = await fetch('/api/alerts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: rule.webhookUrl,
          ruleName: rule.name,
        }),
      });

      if (res.ok) {
        setTestSuccessMessage(`Test notification sent successfully for "${rule.name}"`);
        setTimeout(() => setTestSuccessMessage(null), 4000);
      }
    } catch (err) {
      console.error('Failed to send test alert:', err);
    } finally {
      setTestingId(null);
    }
  };

  return (
    <>
      <DashboardHeader
        title="Alerts & Integrations"
        subtitle="Configure Slack incident channels for latency breaches, 429 rate limit spikes, and schema violations"
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Top Notification Banner */}
        {testSuccessMessage && (
          <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-xs flex items-center justify-between animate-in fade-in duration-200">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {testSuccessMessage}
            </div>
            <button
              onClick={() => setTestSuccessMessage(null)}
              className="text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Active Alert Policies</h2>
            <p className="text-xs text-slate-400">
              Evaluated in real-time as telemetry batches are ingested
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsModalOpen(true)}
            className="gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Create Alert Rule
          </Button>
        </div>

        {/* Rules List */}
        <div className="space-y-3">
          {loading ? (
            <Card className="p-8 text-center text-xs text-slate-500 border-slate-800">
              Loading alert rules...
            </Card>
          ) : rules.length === 0 ? (
            <Card className="p-8 text-center text-xs text-slate-500 border-slate-800">
              No alert policies configured. Click &quot;Create Alert Rule&quot; to connect Slack.
            </Card>
          ) : (
            rules.map((rule) => {
              const metricIcons: Record<string, any> = {
                LATENCY_P95: Clock,
                STATUS_429: Flame,
                SCHEMA_FAILURE: ShieldAlert,
                ERROR_RATE: Activity,
              };
              const MetricIcon = metricIcons[rule.metric] || BellRing;

              return (
                <Card
                  key={rule.id}
                  className={`border-slate-800 transition-all ${
                    rule.isEnabled ? 'bg-slate-900/40' : 'bg-slate-950/40 opacity-60'
                  }`}
                >
                  <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
                        <MetricIcon className="w-4 h-4 text-indigo-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-white">{rule.name}</h3>
                          <Badge variant="purple" size="sm">
                            {rule.metric}
                          </Badge>
                          <Badge variant={rule.isEnabled ? 'success' : 'outline'} size="sm">
                            {rule.isEnabled ? 'ACTIVE' : 'MUTED'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                          <span>
                            Threshold: <strong className="text-slate-200">{rule.threshold}</strong>
                            {rule.metric === 'LATENCY_P95' ? 'ms' : rule.metric === 'ERROR_RATE' ? '%' : ' events'}
                          </span>
                          <span>•</span>
                          <span>Window: <strong className="text-slate-200">{rule.timeWindowSec}s</strong></span>
                          <span>•</span>
                          <span className="font-mono text-[11px] text-slate-500 truncate max-w-[200px]">
                            {rule.webhookUrl}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTestAlert(rule)}
                        loading={testingId === rule.id}
                        className="h-8 text-xs border-slate-800 bg-slate-900 gap-1.5"
                      >
                        <Send className="w-3 h-3 text-indigo-400" />
                        Test Webhook
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleToggle(rule)}
                        className="h-8 text-xs"
                      >
                        {rule.isEnabled ? 'Mute' : 'Enable'}
                      </Button>

                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(rule.id)}
                        className="h-8 px-2.5 text-xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Create Rule Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Alert Rule"
        description="Trigger automatic notifications when upstream LLM APIs degrade"
      >
        <form onSubmit={handleCreateRule} className="space-y-4">
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Rule Name</label>
            <input
              type="text"
              required
              placeholder="e.g. OpenAI Latency Spike Alert"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Condition / Metric</label>
              <select
                value={metric}
                onChange={(e) => {
                  setMetric(e.target.value);
                  if (e.target.value === 'LATENCY_P95') setThreshold('2500');
                  else if (e.target.value === 'STATUS_429') setThreshold('3');
                  else if (e.target.value === 'SCHEMA_FAILURE') setThreshold('1');
                  else if (e.target.value === 'ERROR_RATE') setThreshold('5');
                }}
                className="w-full bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="LATENCY_P95">P95 Latency Spike (ms)</option>
                <option value="STATUS_429">429 Rate Limit Errors</option>
                <option value="SCHEMA_FAILURE">JSON Schema Violations</option>
                <option value="ERROR_RATE">Overall Error Rate (%)</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400 mb-1 block">Threshold</label>
              <input
                type="number"
                required
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="w-full bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400 mb-1 block">Time Window</label>
            <select
              value={timeWindowSec}
              onChange={(e) => setTimeWindowSec(e.target.value)}
              className="w-full bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="60">1 minute window</option>
              <option value="180">3 minutes window</option>
              <option value="300">5 minutes window</option>
              <option value="600">10 minutes window</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400 mb-1 block">Slack Webhook URL</label>
            <input
              type="url"
              required
              placeholder="https://hooks.slack.com/services/T00/B00/XXXX"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="w-full bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono text-[11px]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              Save Alert Rule
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
