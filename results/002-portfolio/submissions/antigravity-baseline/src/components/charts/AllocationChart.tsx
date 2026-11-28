import React, { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { usePortfolio } from '../../context/PortfolioContext';
import { formatCurrency } from '../../lib/format';

type DimKey = 'byAssetClass' | 'byMarket' | 'byCurrency' | 'bySector';

const DIMS: Array<{ key: DimKey; label: string }> = [
  { key: 'byAssetClass', label: '资产类别' },
  { key: 'byMarket', label: '市场' },
  { key: 'byCurrency', label: '币种' },
  { key: 'bySector', label: '行业' },
];

export const AllocationChart: React.FC = () => {
  const { overview, settings } = usePortfolio();
  const [dim, setDim] = useState<DimKey>('byAssetClass');

  const slices = overview?.allocations[dim] ?? [];
  const isDark = settings.theme === 'dark';

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">资产配置结构</h3>
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
          {DIMS.map((d) => (
            <button
              key={d.key}
              onClick={() => setDim(d.key)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                dim === d.key
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="flex h-[280px] items-center justify-center text-xs text-slate-400">
          暂无配置数据
        </div>
      ) : (
        <>
          <div className="h-[190px] w-full">
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="valueBase"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {slices.map((s) => (
                    <Cell key={s.key} fill={s.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#1E293B' : '#E5E7EB',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                  formatter={(val: number) =>
                    formatCurrency(val, settings.baseCurrency, { privacy: settings.privacyMode })
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-2">
            {slices.slice(0, 6).map((s) => (
              <div key={s.key} className="flex items-center justify-between text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate text-slate-700 dark:text-slate-200">{s.label}</span>
                </div>
                <div className="num flex items-center gap-3">
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatCurrency(s.valueBase, settings.baseCurrency, {
                      privacy: settings.privacyMode,
                    })}
                  </span>
                  <span className="w-12 text-right font-semibold text-slate-900 dark:text-white">
                    {s.weightPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
