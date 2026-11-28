import React from 'react';
import type { Currency, HoldingSnapshot } from '@shared/types';
import { formatCompactMoney, formatSignedMoney } from '../../lib/format';

interface AttributionBarChartProps {
  holdings: HoldingSnapshot[];
  baseCurrency: Currency;
  onSelectHolding?: (holding: HoldingSnapshot) => void;
}

export const AttributionBarChart: React.FC<AttributionBarChartProps> = ({
  holdings,
  baseCurrency,
  onSelectHolding,
}) => {
  const sorted = [...holdings]
    .sort((a, b) => Math.abs(b.totalPnlBase) - Math.abs(a.totalPnlBase))
    .slice(0, 8)
    .sort((a, b) => b.totalPnlBase - a.totalPnlBase);

  const maxAbs = Math.max(
    1,
    ...sorted.map((h) => Math.abs(h.totalPnlBase))
  );

  if (sorted.length === 0) {
    return (
      <div className="py-12 text-center text-[var(--text-muted)] text-[14px]">
        暂无收益归因数据
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {sorted.map((h) => {
        const pnl = h.totalPnlBase;
        const pctWidth = Math.min(100, (Math.abs(pnl) / maxAbs) * 100);
        const isPos = pnl >= 0;

        return (
          <button
            key={h.asset.id}
            type="button"
            onClick={() => onSelectHolding?.(h)}
            className="group w-full grid grid-cols-[120px_1fr_104px] items-center gap-3 py-1.5 px-2 rounded-lg hover:bg-[var(--bg-subtle)] text-left cursor-pointer ui-transition"
          >
            <div className="min-w-0">
              <div className="text-[14px] font-medium text-[var(--text-primary)] truncate">
                {h.asset.name}
              </div>
              <div className="text-[13px] text-[var(--text-muted)] tnum">
                {h.asset.symbol}
              </div>
            </div>

            <div className="relative h-6 flex items-center">
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[var(--border-strong)]" />
              {isPos ? (
                <div
                  className="absolute left-1/2 h-3.5 rounded-r-sm ui-transition"
                  style={{
                    width: `${pctWidth * 0.48}%`,
                    backgroundColor: 'var(--up)',
                    opacity: 0.88,
                  }}
                />
              ) : (
                <div
                  className="absolute right-1/2 h-3.5 rounded-l-sm ui-transition"
                  style={{
                    width: `${pctWidth * 0.48}%`,
                    backgroundColor: 'var(--down)',
                    opacity: 0.88,
                  }}
                />
              )}
            </div>

            <div
              className={`text-right text-[14px] font-semibold tnum ${
                isPos ? 'gain-text' : 'loss-text'
              }`}
              title={formatSignedMoney(pnl, baseCurrency)}
            >
              {pnl >= 0 ? '+' : '-'}
              {formatCompactMoney(Math.abs(pnl), baseCurrency)}
            </div>
          </button>
        );
      })}
    </div>
  );
};
