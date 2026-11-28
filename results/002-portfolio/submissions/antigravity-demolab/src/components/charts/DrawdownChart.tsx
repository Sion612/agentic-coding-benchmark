import React, { useMemo, useState } from 'react';
import type { PerformancePoint } from '@shared/types';
import { formatSignedPct } from '../../lib/format';

interface DrawdownChartProps {
  data: PerformancePoint[];
}

export const DrawdownChart: React.FC<DrawdownChartProps> = ({ data }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 30, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { minDd, ticks, xTicks, linePath, areaPath } = useMemo(() => {
    if (data.length === 0) {
      return {
        minDd: -5,
        ticks: [0, -2.5, -5],
        xTicks: [] as Array<{ idx: number; label: string }>,
        linePath: '',
        areaPath: '',
      };
    }

    const rawMin = Math.min(0, ...data.map((d) => d.drawdownPct));
    const min = Math.min(-2, rawMin * 1.15);
    const tList = [0, min * 0.5, min];

    const xFor = (i: number) =>
      pad.left + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
    const yFor = (v: number) => pad.top + ((0 - v) / (0 - min)) * plotH;

    let lp = '';
    for (let i = 0; i < data.length; i++) {
      lp += `${i === 0 ? 'M' : 'L'}${xFor(i).toFixed(1)},${yFor(data[i].drawdownPct).toFixed(1)}`;
    }
    const ap = `${lp} L${xFor(data.length - 1).toFixed(1)},${pad.top} L${xFor(0).toFixed(1)},${pad.top} Z`;

    const idxs =
      data.length <= 5
        ? data.map((_, i) => i)
        : [0, Math.floor(data.length * 0.33), Math.floor(data.length * 0.66), data.length - 1];

    return {
      minDd: min,
      ticks: tList,
      xTicks: Array.from(new Set(idxs)).map((idx) => ({
        idx,
        label: data[idx].date.slice(2, 7),
      })),
      linePath: lp,
      areaPath: ap,
    };
  }, [data, plotH, plotW, pad.left, pad.top]);

  if (data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-[var(--text-muted)] text-[14px]">
        暂无回撤序列数据
      </div>
    );
  }

  const xFor = (i: number) =>
    pad.left + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const yFor = (v: number) => pad.top + ((0 - v) / (0 - minDd)) * plotH;

  const active = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * width;
          const ratio = Math.max(0, Math.min(1, (relX - pad.left) / plotW));
          setHoverIdx(Math.round(ratio * (data.length - 1)));
        }}
        onPointerLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="组合动态回撤图"
      >
        {ticks.map((t, i) => {
          const y = yFor(t);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={pad.left + plotW}
                y2={y}
                stroke={i === 0 ? 'var(--border-strong)' : 'var(--border)'}
                strokeDasharray={i === 0 ? undefined : '3 3'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="13"
                className="tnum"
              >
                {t.toFixed(1)}%
              </text>
            </g>
          );
        })}

        {xTicks.map((xt) => (
          <text
            key={xt.idx}
            x={xFor(xt.idx)}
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
        ))}

        <path d={areaPath} fill="var(--down)" opacity="0.18" />
        <path d={linePath} fill="none" stroke="var(--down)" strokeWidth="2" />

        {hoverIdx !== null && active && (
          <g>
            <line
              x1={xFor(hoverIdx)}
              y1={pad.top}
              x2={xFor(hoverIdx)}
              y2={pad.top + plotH}
              stroke="var(--border-strong)"
              strokeDasharray="3 3"
            />
            <circle
              cx={xFor(hoverIdx)}
              cy={yFor(active.drawdownPct)}
              r="4.5"
              fill="var(--down)"
              stroke="var(--bg-surface)"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      {active && (
        <div className="mt-1 flex items-center justify-between text-[13px] text-[var(--text-secondary)] tnum px-1">
          <span>日期：{active.date}</span>
          <span>
            当时回撤：<strong className="loss-text">{formatSignedPct(active.drawdownPct)}</strong>
          </span>
        </div>
      )}
    </div>
  );
};
