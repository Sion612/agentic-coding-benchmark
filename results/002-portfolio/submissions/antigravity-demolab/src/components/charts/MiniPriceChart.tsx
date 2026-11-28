import React from 'react';
import type { Currency, PricePoint } from '@shared/types';
import { formatPrice } from '../../lib/format';

interface MiniPriceChartProps {
  points: PricePoint[];
  avgCost: number;
  currency: Currency;
}

export const MiniPriceChart: React.FC<MiniPriceChartProps> = ({
  points,
  avgCost,
  currency,
}) => {
  if (points.length < 2) {
    return (
      <div className="h-[130px] flex items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-muted)] text-[13px]">
        历史价格点数不足，暂不展示走势
      </div>
    );
  }

  const width = 420;
  const height = 140;
  const pad = { top: 12, right: 12, bottom: 24, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = points.map((p) => p.close);
  if (avgCost > 0) allVals.push(avgCost);
  let min = Math.min(...allVals);
  let max = Math.max(...allVals);
  if (Math.abs(max - min) < 1e-6) {
    min *= 0.95;
    max *= 1.05;
  } else {
    const sp = max - min;
    min -= sp * 0.1;
    max += sp * 0.1;
  }

  const xFor = (i: number) => pad.left + (i / (points.length - 1)) * plotW;
  const yFor = (v: number) => pad.top + plotH - ((v - min) / (max - min)) * plotH;

  let linePath = '';
  for (let i = 0; i < points.length; i++) {
    linePath += `${i === 0 ? 'M' : 'L'}${xFor(i).toFixed(1)},${yFor(points[i].close).toFixed(1)}`;
  }

  const costY = avgCost > 0 ? yFor(avgCost) : null;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
      <line
        x1={pad.left}
        y1={pad.top}
        x2={pad.left + plotW}
        y2={pad.top}
        stroke="var(--border)"
        strokeDasharray="3 3"
      />
      <line
        x1={pad.left}
        y1={pad.top + plotH}
        x2={pad.left + plotW}
        y2={pad.top + plotH}
        stroke="var(--border)"
      />
      <text x={pad.left - 6} y={pad.top + 4} textAnchor="end" fill="var(--text-muted)" fontSize="13" className="tnum">
        {formatPrice(max, currency)}
      </text>
      <text x={pad.left - 6} y={pad.top + plotH + 4} textAnchor="end" fill="var(--text-muted)" fontSize="13" className="tnum">
        {formatPrice(min, currency)}
      </text>
      <text x={pad.left} y={height - 4} textAnchor="start" fill="var(--text-muted)" fontSize="13" className="tnum">
        {points[0].date.slice(5)}
      </text>
      <text x={pad.left + plotW} y={height - 4} textAnchor="end" fill="var(--text-muted)" fontSize="13" className="tnum">
        {points[points.length - 1].date.slice(5)}
      </text>

      {costY !== null && (
        <g>
          <line
            x1={pad.left}
            y1={costY}
            x2={pad.left + plotW}
            y2={costY}
            stroke="#B07D2B"
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          <text
            x={pad.left + plotW}
            y={costY - 4}
            textAnchor="end"
            fill="#B07D2B"
            fontSize="13"
            className="tnum"
          >
            成本 {formatPrice(avgCost, currency)}
          </text>
        </g>
      )}

      <path
        d={linePath}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
};
