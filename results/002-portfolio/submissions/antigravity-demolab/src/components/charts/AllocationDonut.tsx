import React, { useState } from 'react';
import type { AllocationSlice, Currency } from '@shared/types';
import { formatCompactMoney, formatMoney, formatPct } from '../../lib/format';

interface AllocationDonutProps {
  slices: AllocationSlice[];
  totalValueBase: number;
  baseCurrency: Currency;
  centerLabel?: string;
}

export const AllocationDonut: React.FC<AllocationDonutProps> = ({
  slices,
  totalValueBase,
  baseCurrency,
  centerLabel = '总资产',
}) => {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const size = 212;
  const cx = size / 2;
  const cy = size / 2;
  const r = 78;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * r;

  const activeSlice = slices.find((s) => s.key === activeKey) ?? null;

  let cumulativePct = 0;
  const segments = slices.map((slice) => {
    const pct = Math.max(0, slice.weightPct);
    const dashLen = (pct / 100) * circumference;
    const dashOffset = -((cumulativePct / 100) * circumference);
    cumulativePct += pct;
    return { slice, dashLen, dashOffset };
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-center py-1">
        <div className="relative w-[212px] h-[212px]">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full -rotate-90"
            role="img"
            aria-label="资产配置环形分布图"
          >
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="var(--bg-subtle)"
              strokeWidth={strokeWidth}
            />
            {segments.map(({ slice, dashLen, dashOffset }) => {
              const isActive = activeKey === slice.key;
              const isDimmed = activeKey !== null && !isActive;
              return (
                <circle
                  key={slice.key}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={isActive ? strokeWidth + 5 : strokeWidth}
                  strokeDasharray={`${Math.max(0, dashLen - 1.5)} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  opacity={isDimmed ? 0.35 : 1}
                  className="cursor-pointer ui-transition"
                  onMouseEnter={() => setActiveKey(slice.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onClick={() =>
                    setActiveKey((prev) => (prev === slice.key ? null : slice.key))
                  }
                />
              );
            })}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-5">
            <span className="text-[13px] text-[var(--text-muted)]">
              {activeSlice ? activeSlice.label : centerLabel}
            </span>
            <span className="text-[17px] font-bold text-[var(--text-primary)] tnum mt-0.5">
              {activeSlice
                ? formatPct(activeSlice.weightPct, 1)
                : formatCompactMoney(totalValueBase, baseCurrency)}
            </span>
            {activeSlice && (
              <span className="text-[13px] text-[var(--text-secondary)] tnum">
                {formatCompactMoney(activeSlice.valueBase, baseCurrency)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col divide-y divide-[var(--border)]">
        {slices.slice(0, 7).map((slice) => {
          const isActive = activeKey === slice.key;
          return (
            <button
              key={slice.key}
              type="button"
              onMouseEnter={() => setActiveKey(slice.key)}
              onMouseLeave={() => setActiveKey(null)}
              onClick={() =>
                setActiveKey((prev) => (prev === slice.key ? null : slice.key))
              }
              className={`w-full flex items-center justify-between py-2 px-1.5 text-left rounded ui-transition cursor-pointer ${
                isActive ? 'bg-[var(--bg-subtle)]' : 'hover:bg-[var(--bg-subtle)]/60'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-[14px] text-[var(--text-primary)] truncate">
                  {slice.label}
                </span>
              </span>
              <span className="flex items-center gap-3 shrink-0 tnum">
                <span className="text-[13px] text-[var(--text-muted)]">
                  {formatMoney(slice.valueBase, baseCurrency, 0)}
                </span>
                <span className="text-[14px] font-semibold text-[var(--text-primary)] w-14 text-right">
                  {formatPct(slice.weightPct, 1)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
