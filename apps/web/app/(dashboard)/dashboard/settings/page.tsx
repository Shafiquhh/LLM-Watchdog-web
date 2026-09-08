'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { DashboardHeader } from '@/components/dashboard/header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  CreditCard,
  Check,
  Zap,
  ShieldCheck,
  Layers,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

interface WorkspaceInfo {
  workspaceId: string;
  workspaceName: string;
  plan: string;
  monthlyTraces: number;
}

export default function SettingsBillingPage() {
  const { data: session } = useSession();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [workspaceData, setWorkspaceData] = useState<WorkspaceInfo | null>(null);

  // Check if Stripe publishable key is present and not a placeholder mock
  const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const isStripeConfigured = Boolean(
    stripeKey &&
    stripeKey.trim() !== '' &&
    !stripeKey.includes('mock')
  );

  useEffect(() => {
    fetch('/api/workspace')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setWorkspaceData(data);
      })
      .catch(() => {});
  }, []);

  const displayName = session?.user?.name || session?.user?.email?.split('@')[0] || 'My Account';
  const workspaceName = workspaceData?.workspaceName || `${displayName}'s Workspace`;
  const activeTier = (workspaceData?.plan || 'FREE').toUpperCase();

  const handleCheckout = (tier: string) => {
    setLoadingPlan(tier);
    setTimeout(() => {
      alert(`Stripe Checkout initiated for plan ${tier}. In production, this redirects to Stripe Checkout.`);
      setLoadingPlan(null);
    }, 600);
  };

  const handlePlanAction = (tier: string, isPaid: boolean) => {
    if (!isStripeConfigured && isPaid) {
      alert(
        'Automated checkout is disabled because Stripe is not configured on this instance.\n\nFor enterprise upgrades or high-throughput licenses, please contact your workspace administrator or enterprise support.'
      );
      return;
    }
    handleCheckout(tier);
  };

  const plans = [
    {
      name: 'Developer Free',
      price: '$0',
      period: 'forever',
      description: 'Essential LLM dependency telemetry for side-projects and local debugging.',
      features: [
        'Up to 10,000 monthly traces',
        '24-hour log retention',
        'OpenAI & Anthropic wrappers',
        '1 Slack alert rule',
        'Community Discord support',
      ],
      current: activeTier === 'FREE',
      tier: 'FREE',
      maxTraces: 10000,
    },
    {
      name: 'Scale Pro',
      price: '$49',
      period: 'per month',
      description: 'Production observability for high-throughput AI services and agent pipelines.',
      features: [
        'Up to 500,000 monthly traces',
        '30-day log retention',
        'P95/P99 latency anomaly alerts',
        'Structured JSON Schema validation diffs',
        'Unlimited API keys & Slack webhooks',
        'Priority email & webhook dispatch SLA',
      ],
      popular: true,
      current: activeTier === 'PRO',
      tier: 'PRO',
      maxTraces: 500000,
    },
    {
      name: 'Enterprise',
      price: '$299',
      period: 'per month',
      description: 'Dedicated multi-cloud LLM monitoring, custom retention, and custom SLA.',
      features: [
        'Unlimited monthly traces',
        '1-year telemetry retention',
        'Custom PII masking & HIPAA compliance',
        'Self-hosted / Private VPC gateway',
        'Custom Slack & PagerDuty integrations',
        'Dedicated Solutions Architect',
      ],
      current: activeTier === 'ENTERPRISE',
      tier: 'ENTERPRISE',
      maxTraces: 1000000,
    },
  ];

  const currentPlan = plans.find((p) => p.current) || plans[0];
  const usageCount = workspaceData?.monthlyTraces || 0;
  const usageLimit = currentPlan.maxTraces;
  const usagePercent = Math.min(100, Math.round((usageCount / usageLimit) * 100));

  return (
    <>
      <DashboardHeader
        title="Workspace Billing & Subscription"
        subtitle="Manage your subscription tier, billing methods, and usage allowances"
      />

      <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Stripe Optional Notice if unconfigured */}
        {!isStripeConfigured && (
          <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 text-amber-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
              <span>
                <strong>Stripe is optional / unconfigured:</strong> Running in standalone mode. Automated credit card billing is disabled, and paid tiers are available via enterprise request.
              </span>
            </div>
            <Badge variant="outline" size="sm" className="border-amber-500/40 text-amber-300 text-[10px]">
              Standalone
            </Badge>
          </div>
        )}

        {/* Current Plan Banner */}
        <Card className="border-indigo-500/30 bg-gradient-to-r from-indigo-950/40 via-slate-900/60 to-purple-950/30 p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-white">{workspaceName} is on {currentPlan.name}</h2>
                  <Badge variant="success" size="sm">ACTIVE</Badge>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {isStripeConfigured ? (
                    <>Next billing cycle on <strong className="text-slate-200">October 1, 2026</strong>. Billed via Stripe.</>
                  ) : (
                    <>Self-Hosted / Managed Edition. Stripe checkout is optional and unconfigured.</>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs border-slate-700 bg-slate-900"
                disabled={!isStripeConfigured}
                onClick={() => {
                  if (isStripeConfigured) {
                    alert('Opening Stripe Billing Customer Portal...');
                  }
                }}
              >
                {isStripeConfigured ? 'Manage Stripe Billing' : 'Stripe Disabled (Self-Hosted)'}
              </Button>
            </div>
          </div>

          {/* Usage bar */}
          <div className="mt-6 pt-4 border-t border-slate-800/80">
            <div className="flex justify-between text-xs text-slate-300 mb-1.5 font-medium">
              <span>Monthly Ingestion Usage</span>
              <span className="font-mono text-indigo-400">
                {usageCount.toLocaleString()} / {usageLimit.toLocaleString()} traces ({usagePercent}%)
              </span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(1, usagePercent)}%` }}
              />
            </div>
          </div>
        </Card>

        {/* Pricing Cards Grid */}
        <div>
          <h3 className="text-sm font-semibold text-white mb-4">Available Subscription Tiers</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((p) => {
              const isPaidTier = p.price !== '$0';
              const buttonText = p.current
                ? 'Current Plan'
                : !isStripeConfigured && isPaidTier
                ? 'Coming Soon / Enterprise Request'
                : `Upgrade to ${p.name}`;

              return (
                <Card
                  key={p.name}
                  className={`flex flex-col justify-between relative transition-all ${
                    p.current
                      ? 'border-emerald-500/60 shadow-xl shadow-emerald-500/10 bg-slate-900/60'
                      : p.popular
                      ? 'border-indigo-500/50 shadow-xl shadow-indigo-500/10 bg-slate-900/50'
                      : 'border-slate-800 bg-slate-900/40'
                  }`}
                >
                  {p.current ? (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-md">
                        Current Plan
                      </span>
                    </div>
                  ) : p.popular ? (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="bg-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-md">
                        Most Popular
                      </span>
                    </div>
                  ) : null}

                  <CardHeader>
                    <CardTitle className="text-base">{p.name}</CardTitle>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-white">{p.price}</span>
                      <span className="text-xs text-slate-400">{p.period}</span>
                    </div>
                    <CardDescription className="mt-2 text-xs text-slate-400">{p.description}</CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-2.5 pt-2">
                    {p.features.map((feat) => (
                      <div key={feat} className="flex items-center gap-2 text-xs text-slate-300">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </CardContent>

                  <div className="p-5 pt-0">
                    <Button
                      variant={p.current ? 'secondary' : (!isStripeConfigured && isPaidTier) ? 'outline' : 'primary'}
                      disabled={p.current}
                      loading={loadingPlan === p.tier}
                      onClick={() => handlePlanAction(p.tier, isPaidTier)}
                      className="w-full text-xs"
                    >
                      {buttonText}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
