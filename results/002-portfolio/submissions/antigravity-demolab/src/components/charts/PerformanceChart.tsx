import React, { useMemo, useRef, useState } from 'react';
import type { Currency, PerformancePoint } from '@shared/types';
import { formatCompactMoney, formatMoney, formatSignedPct } from '../../lib/format';

interface PerformanceChartProps {
  data: PerformancePoint[];
  mode: 'return' | 'nav';
  showBenchmark: boolean;
  benchmarkLabel: string;
  baseCurrency: Currency;
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({
  data,
  mode,
  showBenchmark,
  benchmarkLabel,
  baseCurrency,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 290;
  const pad = { top: 18, right: 16, bottom: 32, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { yMin, yMax, ticks, xTicks, portPath, areaPath, benchPath } = useMemo(() => {
    if (data.length === 0) {
      return {
        yMin: 0,
        yMax: 1,
        ticks: [0, 1],
        xTicks: [] as Array<{ idx: number; label: string }>,
        portPath: '',
        areaPath: '',
        benchPath: '',
      };
    }

    const vals: number[] = [];
    for (const pt of data) {
      if (mode === 'return') {
        vals.push(pt.twrPct);
        if (showBenchmark) vals.push(pt.benchmarkPct);
      } else {
        vals.push(pt.navBase);
      }
    }

    let min = Math.min(...vals);
    let max = Math.max(...vals);
    if (Math.abs(max - min) < 1e-6) {
      min -= 1;
      max += 1;
    } else {
      const span = max - min;
      min -= span * 0.08;
      max += span * 0.08;
    }
    if (mode === 'return') {
      min = Math.min(min, 0);
      max = Math.max(max, 0);
    }

    const tickCount = 5;
    const tList: number[] = [];
    for (let i = 0; i < tickCount; i++) {
      tList.push(min + ((max - min) * i) / (tickCount - 1));
    }

    const xFor = (i: number) =>
      pad.left + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const yFor = (v: number) =>
      pad.top + plotH - ((v - min) / (max - min)) * plotH;

    let pPath = '';
    let bPath = '';
    for (let i = 0; i < data.length; i++) {
      const x = xFor(i);
      const yP = yFor(mode === 'return' ? data[i].twrPct : data[i].navBase);
      pPath += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yP.toFixed(1)}`;
      if (mode === 'return' && showBenchmark) {
        const yB = yFor(data[i].benchmarkPct);
        bPath += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yB.toFixed(1)}`;
      }
    }

    const lastX = xFor(data.length - 1);
    const firstX = xFor(0);
    const baseY = mode === 'return' ? yFor(0) : pad.top + plotH;
    const aPath = `${pPath} L${lastX.toFixed(1)},${baseY.toFixed(1)} L${firstX.toFixed(1)},${baseY.toFixed(1)} Z`;

    const xTickIndices =
      data.length <= 5
        ? data.map((_, i) => i)
        : [
            0,
            Math.floor((data.length - 1) * 0.25),
            Math.floor((data.length - 1) * 0.5),
            Math.floor((data.length - 1) * 0.75),
            data.length - 1,
          ];

    const xt = Array.from(new Set(xTickIndices)).map((idx) => ({
      idx,
      label: data[idx].date.slice(2, 7), // YY-MM
    }));

    return {
      yMin: min,
      yMax: max,
      ticks: tList,
      xTicks: xt,
      portPath: pPath,
      areaPath: aPath,
      benchPath: bPath,
    };
  }, [data, mode, showBenchmark, plotW, plotH, pad.left, pad.top]);

  if (data.length === 0) {
    return (
      <div className="h-[290px] flex items-center justify-center text-[var(--text-muted)] text-[14px]">
        暂无走势数据
      </div>
    );
  }

  const xFor = (i: number) =>
    pad.left + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const yFor = (v: number) =>
    pad.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

  const activeIdx = hoverIdx !== null ? Math.min(data.length - 1, Math.max(0, hoverIdx)) : null;
  const activePoint = activeIdx !== null ? data[activeIdx] : null;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clamped = Math.max(pad.left, Math.min(pad.left + plotW, relX));
    const ratio = (clamped - pad.left) / plotW;
    const idx = Math.round(ratio * (data.length - 1));
    setHoverIdx(idx);
  };

  return (
    <div ref={containerRef} className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block overflow-visible"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="投资组合净值与收益走势图"
      >
        <defs>
          <linearGradient id="perfAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((t, i) => {
          const y = yFor(t);
          const isZero = mode === 'return' && Math.abs(t) < 0.01;
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={pad.left + plotW}
                y2={y}
                stroke={isZero ? 'var(--border-strong)' : 'var(--border)'}
                strokeWidth={isZero ? 1.2 : 1}
                strokeDasharray={isZero ? undefined : '3 3'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="13"
                className="tnum"
              >
                {mode === 'return'
                  ? `${t >= 0 ? '+' : ''}${t.toFixed(1)}%`
                  : formatCompactMoney(t, baseCurrency)}
              </text>
            </g>
          );
        })}

        {xTicks.map((xt) => {
          const x = xFor(xt.idx);
          return (
            <text
              key={xt.idx}
              x={x}
              y={height - 6}
              textAnchor={
                xt.idx === 0
                  ? 'start'
                  : xt.idx === data.length - 1
                  ? 'end'
                  : 'middle'
              }
              fill="var(--text-muted)"
              fontSize="13"
              className="tnum"
            >
              {xt.label}
            </text>
          );
        })}

        <path d={areaPath} fill="url(#perfAreaGrad)" />

        {mode === 'return' && showBenchmark && benchPath && (
          <path
            d={benchPath}
            fill="none"
            stroke="#7A8681"
            strokeWidth="1.75"
            strokeDasharray="5 4"
          />
        )}

        <path
          d={portPath}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {activeIdx !== null && activePoint && (
          <g>
            <line
              x1={xFor(activeIdx)}
              y1={pad.top}
              x2={xFor(activeIdx)}
              y2={pad.top + plotH}
              stroke="var(--border-strong)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            {mode === 'return' && showBenchmark && (
              <circle
                cx={xFor(activeIdx)}
                cy={yFor(activePoint.benchmarkPct)}
                r="4"
                fill="#7A8681"
                stroke="var(--bg-surface)"
                strokeWidth="1.5"
              />
            )}
            <circle
              cx={xFor(activeIdx)}
              cy={yFor(mode === 'return' ? activePoint.twrPct : activePoint.navBase)}
              r="5"
              fill="var(--accent)"
              stroke="var(--bg-surface)"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      {activeIdx !== null && activePoint && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-3 py-2 shadow-md backdrop-blur-sm text-[13px] tnum"
          style={{
            left: activeIdx > data.length * 0.62 ? undefined : `${Math.min(72, (activeIdx / data.length) * 100 + 8)}%`,
            right: activeIdx > data.length * 0.62 ? `${Math.min(72, ((data.length - activeIdx) / data.length) * 100 + 8)}%` : undefined,
          }}
        >
          <div className="font-semibold text-[var(--text-primary)] mb-1">
            {activePoint.date}
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[var(--text-secondary)]">组合总资产</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {formatMoney(activePoint.navBase, baseCurrency, 0)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[var(--text-secondary)]">累计时间加权</span>
            <span className={activePoint.twrPct >= 0 ? 'gain-text font-semibold' : 'loss-text font-semibold'}>
              {formatSignedPct(activePoint.twrPct)}
            </span>
          </div>
          {mode === 'return' && showBenchmark && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-[var(--text-secondary)]">{benchmarkLabel}</span>
              <span className="font-medium text-[var(--text-secondary)]">
                {formatSignedPct(activePoint.benchmarkPct)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
