import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePortfolio } from '../../context/PortfolioContext';
import { BENCHMARK_NAMES, formatCompactCurrency, formatCurrency, formatPercent } from '../../lib/format';
import type { BenchmarkCode, ChartRange } from '../../../shared/types';

const RANGES: ChartRange[] = ['1M', '3M', '6M', 'YTD', '1Y', 'ALL'];
const BENCHMARKS: BenchmarkCode[] = ['CSI300', 'SP500', 'HSI', 'NDX'];

export const PerformanceChart: React.FC = () => {
  const { overview, range, setRange, benchmark, setBenchmark, settings } = usePortfolio();
  const [mode, setMode] = useState<'nav' | 'twr'>('nav');

  const data = overview?.equitySeries ?? [];
  const activeBenchmark = benchmark ?? overview?.benchmark ?? 'CSI300';
  const isDark = settings.theme === 'dark';

  // Downsample gently only if > 260 points so Recharts tooltip stays silky fast
  const chartData =
    data.length > 260
      ? data.filter((_, idx) => idx % 2 === 0 || idx === data.length - 1)
      : data;

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              onClick={() => setMode('nav')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                mode === 'nav'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              净值与投入成本
            </button>
            <button
              onClick={() => setMode('twr')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                mode === 'twr'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              收益率对比基准
            </button>
          </div>

          {mode === 'twr' && (
            <select
              value={activeBenchmark}
              onChange={(e) => setBenchmark(e.target.value as BenchmarkCode)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {BENCHMARKS.map((code) => (
                <option key={code} value={code}>
                  对比：{BENCHMARK_NAMES[code]}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                range === r
                  ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-[320px] items-center justify-center text-xs text-slate-400">
          暂无历史净值曲线数据，请先录入交易记录。
        </div>
      ) : mode === 'nav' ? (
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={chartData} margin={{ top: 8, right: 10, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="navFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#1E293B' : '#E5E7EB'}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                tickLine={false}
                axisLine={false}
                minTickGap={36}
              />
              <YAxis
                tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                tickLine={false}
                axisLine={false}
                width={66}
                tickFormatter={(v: number) =>
                  settings.privacyMode
                    ? '•••'
                    : formatCompactCurrency(v, settings.baseCurrency, false)
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E5E7EB',
                  borderRadius: 12,
                  fontSize: 12,
                }}
                formatter={(val: number, name: string) => [
                  formatCurrency(val, settings.baseCurrency, { privacy: settings.privacyMode }),
                  name === 'nav' ? '总资产净值' : '累计投入本金',
                ]}
              />
              <Area
                type="monotone"
                dataKey="nav"
                stroke="#2563EB"
                strokeWidth={2.2}
                fillOpacity={1}
                fill="url(#navFill)"
              />
              <Line
                type="monotone"
                dataKey="invested"
                stroke={isDark ? '#64748B' : '#94A3B8'}
                strokeWidth={1.6}
                strokeDasharray="5 4"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={chartData} margin={{ top: 8, right: 10, left: 4, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#1E293B' : '#E5E7EB'}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                tickLine={false}
                axisLine={false}
                minTickGap={36}
              />
              <YAxis
                tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                tickLine={false}
                axisLine={false}
                width={52}
                tickFormatter={(v: number) => `${v.toFixed(0)}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E5E7EB',
                  borderRadius: 12,
                  fontSize: 12,
                }}
                formatter={(val: number, name: string) => [
                  formatPercent(val),
                  name === 'twrPct' ? '组合时间加权收益' : BENCHMARK_NAMES[activeBenchmark],
                ]}
              />
              <Line
                type="monotone"
                dataKey="twrPct"
                stroke="#2563EB"
                strokeWidth={2.3}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="benchmarkPct"
                stroke="#F59E0B"
                strokeWidth={1.8}
                strokeDasharray="4 3"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
