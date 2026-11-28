import React, { useState } from 'react';
import type { Currency, MonthlyCashflow } from '@shared/types';
import { formatCompactMoney, formatMoney } from '../../lib/format';

interface CashflowBarChartProps {
  data: MonthlyCashflow[];
  baseCurrency: Currency;
}

export const CashflowBarChart: React.FC<CashflowBarChartProps> = ({
  data,
  baseCurrency,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-[var(--text-muted)] text-[14px]">
        暂无月度现金流记录
      </div>
    );
  }

  const width = 560;
  const height = 220;
  const pad = { top: 18, right: 12, bottom: 30, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const totals = data.map((d) => d.dividendsBase + Math.max(0, d.realizedPnlBase));
  const minVal = Math.min(0, ...data.map((d) => d.realizedPnlBase));
  const maxVal = Math.max(1000, ...totals);
  const span = maxVal - minVal;

  const yFor = (v: number) => pad.top + plotH - ((v - minVal) / span) * plotH;
  const zeroY = yFor(0);

  const slotW = plotW / data.length;
  const barW = Math.min(26, Math.max(10, slotW * 0.56));

  const ticks = [minVal, 0, maxVal * 0.5, maxVal].filter(
    (v, i, arr) => i === 0 || Math.abs(v - arr[i - 1]) > span * 0.08
  );

  const active = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label="月度股息与已实现收益柱状图"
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
                stroke={Math.abs(t) < 1 ? 'var(--border-strong)' : 'var(--border)'}
                strokeDasharray={Math.abs(t) < 1 ? undefined : '3 3'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="13"
                className="tnum"
              >
                {formatCompactMoney(t, baseCurrency)}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = pad.left + slotW * i + slotW / 2;
          const x = cx - barW / 2;
          const divTop = yFor(d.dividendsBase);
          const divH = Math.max(0, zeroY - divTop);

          const hasPosRealized = d.realizedPnlBase > 0;
          const realTop = hasPosRealized
            ? yFor(d.dividendsBase + d.realizedPnlBase)
            : zeroY;
          const realH = hasPosRealized
            ? Math.max(0, divTop - realTop)
            : Math.max(0, yFor(d.realizedPnlBase) - zeroY);

          const isHovered = hoverIdx === i;

          return (
            <g
              key={d.month}
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <rect
                x={pad.left + slotW * i}
                y={pad.top}
                width={slotW}
                height={plotH}
                fill={isHovered ? 'var(--bg-subtle)' : 'transparent'}
                rx="4"
              />
              {divH > 0 && (
                <rect
                  x={x}
                  y={divTop}
                  width={barW}
                  height={divH}
                  fill="var(--accent)"
                  rx="2"
                />
              )}
              {realH > 0 && (
                <rect
                  x={x}
                  y={realTop}
                  width={barW}
                  height={realH}
                  fill={d.realizedPnlBase >= 0 ? '#B07D2B' : 'var(--down)'}
                  rx="2"
                />
              )}
              {(data.length <= 7 ||
                (i % 2 === 0 && i !== data.length - 2) ||
                i === data.length - 1) && (
                <text
                  x={cx}
                  y={height - 6}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="13"
                  className="tnum"
                >
                  {d.month.slice(2)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {active && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-[13px] tnum">
          <span className="font-semibold text-[var(--text-primary)]">{active.month}</span>
          <span>
            股息分红：<strong className="text-[var(--accent)]">{formatMoney(active.dividendsBase, baseCurrency, 0)}</strong>
          </span>
          <span>
            已实现盈亏：<strong>{formatMoney(active.realizedPnlBase, baseCurrency, 0)}</strong>
          </span>
          <span>
            净入金：<strong>{formatMoney(active.netDepositBase, baseCurrency, 0)}</strong>
          </span>
        </div>
      )}
    </div>
  );
};
