'use client';

import React, { useState, useEffect } from 'react';
import {
  Monitor,
  Smartphone,
  Copy,
  Check,
  Share2,
  ExternalLink,
  Zap,
  Activity,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';

export function MobileBlocker() {
  const [copied, setCopied] = useState(false);
  const [bypassed, setBypassed] = useState(false);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const updateSize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    const shareData = {
      title: 'LLM Watchdog — Developer Console',
      text: 'LLM Watchdog developer console and telemetry monitor. Open on desktop:',
      url,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled or unsupported
      }
    } else {
      window.location.href = `mailto:?subject=${encodeURIComponent(
        'LLM Watchdog Console Link'
      )}&body=${encodeURIComponent(
        `Open LLM Watchdog on your workstation:\n\n${url}`
      )}`;
    }
  };

  if (bypassed) {
    return (
      <div className="lg:hidden fixed bottom-3 left-3 right-3 z-[99999] bg-amber-500/10 border border-amber-500/30 backdrop-blur-md rounded-lg p-2.5 flex items-center justify-between text-xs text-amber-200">
        <span>⚠️ Mobile bypass enabled (unsupported layout)</span>
        <button
          onClick={() => setBypassed(false)}
          className="text-amber-400 underline font-medium hover:text-amber-300 ml-2"
        >
          Re-enable
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Mobile Device Restriction Notice"
      className="lg:hidden fixed inset-0 z-[99999] bg-[#0B0F17] text-slate-100 flex flex-col justify-between overflow-y-auto px-6 py-8"
    >
      {/* Background Ambient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/15 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-10 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Header */}
      <div className="relative z-10 flex items-center justify-between w-full border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-0.5 shadow-md shadow-indigo-500/20 flex items-center justify-center">
            <div className="h-full w-full bg-[#0B0F17] rounded-[6px] flex items-center justify-center">
              <Zap className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <span className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5">
            LLM Watchdog
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 font-mono">
              v1.0
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-400">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span>Desktop Required</span>
        </div>
      </div>

      {/* Center Hero Card */}
      <div className="relative z-10 my-auto py-8 flex flex-col items-center text-center max-w-sm mx-auto">
        {/* Visual Device Indicator */}
        <div className="relative mb-6 flex items-center justify-center">
          {/* Mobile phone (inactive) */}
          <div className="relative -mr-3 z-0 w-12 h-20 rounded-xl border border-slate-700 bg-slate-900/80 p-1.5 flex flex-col items-center justify-between opacity-50 shadow-inner">
            <div className="w-4 h-1 rounded-full bg-slate-700 mt-0.5" />
            <Smartphone className="w-5 h-5 text-slate-500" />
            <div className="w-2 h-2 rounded-full border border-slate-700 mb-0.5" />
          </div>

          {/* Arrow / Bridge */}
          <div className="relative z-10 flex items-center justify-center w-7 h-7 rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-500/30">
            <ArrowRight className="w-3.5 h-3.5" />
          </div>

          {/* Desktop Monitor (Target) */}
          <div className="relative -ml-3 z-0 w-24 h-20 rounded-xl border-2 border-indigo-500/60 bg-gradient-to-b from-indigo-950/40 to-slate-900 p-2 flex flex-col items-center justify-between shadow-xl shadow-indigo-500/10">
            <div className="w-full flex items-center justify-between px-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500/80" />
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500/80" />
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/80" />
            </div>
            <Monitor className="w-8 h-8 text-indigo-400" />
            <div className="w-8 h-1 rounded-full bg-indigo-500/60" />
          </div>
        </div>

        {/* Headline */}
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mb-2">
          Desktop Experience Only
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-6">
          LLM Watchdog is an observability console built for large monitors. Real-time waterfall traces,
          P95/P99 latency charts, and live token flamegraphs require a desktop screen width of{' '}
          <span className="text-indigo-300 font-mono font-medium">1024px</span> or greater.
        </p>

        {/* Primary Action Buttons */}
        <div className="w-full flex flex-col gap-2.5 mb-6">
          <button
            onClick={handleCopyLink}
            className="w-full h-11 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-sm font-medium transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Link Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Link to Open on Desktop</span>
              </>
            )}
          </button>

          <button
            onClick={handleShare}
            className="w-full h-10 px-4 rounded-lg bg-slate-800/90 hover:bg-slate-700 active:scale-[0.98] border border-slate-700 text-slate-200 text-xs font-medium transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Send Link to Yourself / AirDrop</span>
          </button>
        </div>

        {/* Feature Highlights Grid */}
        <div className="w-full grid grid-cols-2 gap-2 text-left">
          <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center gap-1.5 text-indigo-400 mb-1">
              <Activity className="w-3.5 h-3.5" />
              <span className="text-[11px] font-semibold text-slate-200">Waterfall Traces</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Dense sub-millisecond timeline spans and payload inspections.
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center gap-1.5 text-cyan-400 mb-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span className="text-[11px] font-semibold text-slate-200">Cost & Rate Limits</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">
              Live anomaly alerts and OpenAI / Anthropic spending guards.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Info & Dev Bypass */}
      <div className="relative z-10 pt-4 border-t border-slate-800/80 flex flex-col items-center gap-2 text-center">
        {viewportSize && (
          <div className="text-[10px] font-mono text-slate-500">
            Current viewport: <span className="text-slate-400">{viewportSize.width} × {viewportSize.height}px</span> (min required: 1024px)
          </div>
        )}

        <button
          onClick={() => setBypassed(true)}
          className="text-[11px] text-slate-500 hover:text-slate-400 underline transition-colors cursor-pointer"
        >
          Developer bypass (view anyway)
        </button>
      </div>
    </aside>
  );
}
