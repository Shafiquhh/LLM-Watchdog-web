'use client';

import React, { useState } from 'react';
import { formatLatency } from '@/lib/utils';

export interface LatencyPoint {
  time: string;
  requests: number;
  errors: number;
  p50Latency: number;
  p95Latency: number;
}

export function LatencyChart({ data }: { data: LatencyPoint[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-500 text-sm">
        No latency data in this time range
      </div>
    );
  }

  const maxLatency = Math.max(...data.map((d) => d.p95Latency), 500);
  const chartHeight = 180;
  const chartWidth = 600;

  // Build SVG path points for p95 and p50
  const pointsP95 = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * chartWidth;
    const y = chartHeight - (d.p95Latency / maxLatency) * chartHeight;
    return { x, y, data: d };
  });

  const pointsP50 = data.map((d, i) => {
    const x = (i / (data.length - 1 || 1)) * chartWidth;
    const y = chartHeight - (d.p50Latency / maxLatency) * chartHeight;
    return { x, y };
  });

  const pathP95 = pointsP95.reduce((acc, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '');
  const pathP50 = pointsP50.reduce((acc, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '');

  // Area under P95
  const areaP95 = `${pathP95} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z`;

  return (
    <div className="relative w-full">
      <div className="flex items-center justify-between mb-3 text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
            <span className="text-slate-300 font-medium">P95 Latency</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-400" />
            <span className="text-slate-300 font-medium">P50 (Median)</span>
          </div>
        </div>
        <div className="text-slate-400 text-[11px]">
          Peak P95: <span className="text-amber-400 font-mono font-medium">{formatLatency(maxLatency)}</span>
        </div>
      </div>

      <div className="relative h-52 w-full">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="p95Gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="p50Gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366F1" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => (
            <line
              key={idx}
              x1={0}
              y1={chartHeight * ratio}
              x2={chartWidth}
              y2={chartHeight * ratio}
              stroke="#1E293B"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          ))}

          {/* Area */}
          <path d={areaP95} fill="url(#p95Gradient)" />

          {/* P50 Line */}
          <path d={pathP50} fill="none" stroke="#818CF8" strokeWidth={2} strokeLinecap="round" />

          {/* P95 Line */}
          <path d={pathP95} fill="none" stroke="#F59E0B" strokeWidth={2.5} strokeLinecap="round" />

          {/* Interactive hover line & points */}
          {pointsP95.map((p, i) => (
            <g key={i}>
              <circle
                cx={p.x}
                cy={p.y}
                r={hoveredIndex === i ? 5 : 3}
                className={hoveredIndex === i ? 'fill-amber-300 stroke-amber-500' : 'fill-amber-400'}
                strokeWidth={hoveredIndex === i ? 2 : 0}
              />
              <rect
                x={p.x - 15}
                y={0}
                width={30}
                height={chartHeight}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            </g>
          ))}
        </svg>

        {/* Floating Tooltip */}
        {hoveredIndex !== null && data[hoveredIndex] && (
          <div
            className="absolute -top-12 z-20 pointer-events-none rounded-lg border border-slate-700 bg-slate-900/95 px-3 py-1.5 shadow-xl backdrop-blur-sm text-xs transition-all transform -translate-x-1/2"
            style={{
              left: `${(hoveredIndex / (data.length - 1 || 1)) * 100}%`,
            }}
          >
            <div className="font-mono text-[10px] text-slate-400 mb-0.5">{data[hoveredIndex].time}</div>
            <div className="flex items-center gap-3">
              <span className="text-amber-400 font-semibold">P95: {formatLatency(data[hoveredIndex].p95Latency)}</span>
              <span className="text-indigo-400 font-medium">P50: {formatLatency(data[hoveredIndex].p50Latency)}</span>
            </div>
          </div>
        )}
      </div>

      {/* X Axis Time Labels */}
      <div className="flex justify-between text-[11px] text-slate-500 mt-2 font-mono">
        <span>{data[0]?.time}</span>
        <span>{data[Math.floor(data.length / 2)]?.time}</span>
        <span>{data[data.length - 1]?.time}</span>
      </div>
    </div>
  );
}

export function RequestVolumeChart({ data }: { data: LatencyPoint[] }) {
  if (!data || data.length === 0) return null;

  const maxRequests = Math.max(...data.map((d) => d.requests), 5);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
            <span className="text-slate-300 font-medium">Successful Invocations</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
            <span className="text-slate-300 font-medium">Errors / 429s</span>
          </div>
        </div>
      </div>

      <div className="h-36 flex items-end gap-2 pt-4 border-b border-slate-800">
        {data.map((d, idx) => {
          const totalH = Math.max((d.requests / maxRequests) * 100, 4);
          const errorH = d.requests > 0 ? (d.errors / d.requests) * totalH : 0;
          const successH = totalH - errorH;

          return (
            <div key={idx} className="flex-1 flex flex-col justify-end items-center h-full group relative">
              {/* Tooltip */}
              <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 border border-slate-700 text-[10px] text-slate-200 px-2 py-1 rounded shadow-lg pointer-events-none whitespace-nowrap z-10">
                {d.time}: {d.requests} calls ({d.errors} err)
              </div>

              {/* Bar segments */}
              <div className="w-full max-w-[24px] rounded-t-sm overflow-hidden flex flex-col justify-end">
                {errorH > 0 && <div className="w-full bg-rose-500" style={{ height: `${errorH}%` }} />}
                <div className="w-full bg-indigo-500 hover:bg-indigo-400 transition-colors" style={{ height: `${successH}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] text-slate-500 mt-2 font-mono">
        <span>{data[0]?.time}</span>
        <span>{data[data.length - 1]?.time}</span>
      </div>
    </div>
  );
}
