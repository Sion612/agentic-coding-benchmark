import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type {
  BenchmarkCode,
  HoldingSnapshot,
  PortfolioSnapshot,
  TimeRange,
} from '@shared/types';
import {
  ASSET_CLASS_ZH,
  formatMoney,
  formatPct,
  formatPrice,
  formatShares,
  formatSignedMoney,
  formatSignedPct,
  pnlClass,
} from '../lib/format';
import { AllocationDonut } from '../components/charts/AllocationDonut';
import { AttributionBarChart } from '../components/charts/AttributionBarChart';
import { CashflowBarChart } from '../components/charts/CashflowBarChart';
import { PerformanceChart } from '../components/charts/PerformanceChart';
import type { WorkspaceTab } from '../components/Header';

interface OverviewViewProps {
  snapshot: PortfolioSnapshot;
  range: TimeRange;
  onChangeRange: (r: TimeRange) => void;
  benchmark: BenchmarkCode;
  onChangeBenchmark: (b: BenchmarkCode) => void;
  onSelectHolding: (holding: HoldingSnapshot) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

const RANGES: Array<{ id: TimeRange; label: string }> = [
  { id: '1M', label: '1月' },
  { id: '3M', label: '3月' },
  { id: '6M', label: '6月' },
  { id: 'YTD', label: '今年' },
  { id: '1Y', label: '1年' },
  { id: 'ALL', label: '全部' },
];

const BENCHMARKS: Array<{ id: BenchmarkCode; label: string }> = [
  { id: 'BALANCED6040', label: '对比：均衡 60/40' },
  { id: 'CSI300', label: '对比：沪深300' },
  { id: 'SP500', label: '对比：标普500' },
  { id: 'NONE', label: '不显示基准' },
];

export const OverviewView: React.FC<OverviewViewProps> = ({
  snapshot,
  range,
  onChangeRange,
  benchmark,
  onChangeBenchmark,
  onSelectHolding,
  onNavigate,
}) => {
  const [chartMode, setChartMode] = useState<'return' | 'nav'>('return');
  const [allocMode, setAllocMode] = useState<'class' | 'market' | 'sector'>('class');

  const { summary, baseCurrency, holdings, risk } = snapshot;

  const allocSlices =
    allocMode === 'class'
      ? snapshot.allocationByClass
      : allocMode === 'market'
      ? snapshot.allocationByMarket
      : snapshot.allocationBySector;

  const benchLabel =
    BENCHMARKS.find((b) => b.id === benchmark)?.label.replace('对比：', '') ?? '基准';

  // Compute max absolute drift among asset classes for quick rebalance callout
  const classCurrentMap = new Map(
    snapshot.allocationByClass.map((s) => [s.key, s.weightPct])
  );
  const maxDrift = snapshot.targetClassWeights.reduce((max, tw) => {
    const curr = classCurrentMap.get(tw.assetClass) ?? 0;
    const diff = Math.abs(curr - tw.targetWeight);
    return diff > max.diff ? { label: ASSET_CLASS_ZH[tw.assetClass], diff } : max;
  }, { label: '均衡', diff: 0 });

  return (
    <div className="flex flex-col gap-6">
      {/* Live Portfolio Valuation Summary (no marketing hero, immediate financial clarity) */}
      <section className="surface-card p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[14px] font-medium text-[var(--text-secondary)]">
                {snapshot.portfolio.name} · 净资产估值 ({baseCurrency})
              </span>
              <span className="text-[13px] text-[var(--text-muted)] tnum">
                估值基准日 {summary.lastUpdated}
              </span>
            </div>
            <h1 className="text-[34px] sm:text-[38px] font-bold tracking-[-0.03em] text-[var(--text-primary)] tnum leading-tight m-0">
              {formatMoney(summary.totalNavBase, baseCurrency)}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] tnum">
              <span>
                当日盈亏：{' '}
                <strong className={pnlClass(summary.dailyPnlBase)}>
                  {formatSignedMoney(summary.dailyPnlBase, baseCurrency)} ({formatSignedPct(summary.dailyPnlPct)})
                </strong>
              </span>
              <span className="text-[var(--text-muted)]">
                可用现金：{formatMoney(summary.cashBase, baseCurrency, 0)} (
                {summary.totalNavBase > 0
                  ? formatPct((summary.cashBase / summary.totalNavBase) * 100, 1)
                  : '0.0%'}
                )
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5 lg:border-l lg:border-[var(--border)] lg:pl-6">
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">累计总收益 / 区间 TWR</div>
              <div className={`text-[20px] font-bold tnum mt-0.5 ${pnlClass(summary.totalPnlBase)}`}>
                {formatSignedMoney(summary.totalPnlBase, baseCurrency, 0)}
              </div>
              <div className="text-[13px] text-[var(--text-secondary)] tnum mt-0.5">
                时间加权回报{' '}
                <strong className={pnlClass(summary.twrPct)}>
                  {formatSignedPct(summary.twrPct)}
                </strong>
              </div>
            </div>

            <div className="sm:border-l sm:border-[var(--border)] sm:pl-5">
              <div className="text-[13px] text-[var(--text-muted)]">年化资金回报 (XIRR)</div>
              <div
                className={`text-[20px] font-bold tnum mt-0.5 ${
                  summary.xirr != null ? pnlClass(summary.xirr) : 'text-[var(--text-primary)]'
                }`}
              >
                {summary.xirr != null ? formatSignedPct(summary.xirr * 100) : '--'}
              </div>
              <div className="text-[13px] text-[var(--text-secondary)] tnum mt-0.5">
                累计净投入 {formatMoney(summary.netInvestedBase, baseCurrency, 0)}
              </div>
            </div>

            <div className="sm:border-l sm:border-[var(--border)] sm:pl-5">
              <div className="text-[13px] text-[var(--text-muted)]">区间最大回撤 / 夏普</div>
              <div className="text-[20px] font-bold tnum mt-0.5 loss-text">
                {formatSignedPct(risk.maxDrawdownPct)}
              </div>
              <div className="text-[13px] text-[var(--text-secondary)] tnum mt-0.5">
                夏普比率 <strong>{risk.sharpeRatio.toFixed(2)}</strong> · 波动率{' '}
                {risk.annualVolatilityPct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Charts Grid: 8/4 split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="surface-card p-6 lg:col-span-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="section-heading">净值与基准收益走势</h2>
              <p className="text-[13px] text-[var(--text-muted)] tnum mt-0.5">
                {chartMode === 'return' && benchmark !== 'NONE'
                  ? `区间超额收益 (Alpha)：${formatSignedPct(summary.excessReturnPct)} vs ${benchLabel}`
                  : `持仓估值 ${formatMoney(summary.holdingsValueBase, baseCurrency, 0)} · 交易 ${snapshot.transactionsCount} 笔`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="segmented" role="group" aria-label="时间区间">
                {RANGES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    data-active={range === r.id}
                    onClick={() => onChangeRange(r.id)}
                    className="segmented-item"
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="segmented" role="group" aria-label="图表模式">
                <button
                  type="button"
                  data-active={chartMode === 'return'}
                  onClick={() => setChartMode('return')}
                  className="segmented-item"
                >
                  收益率
                </button>
                <button
                  type="button"
                  data-active={chartMode === 'nav'}
                  onClick={() => setChartMode('nav')}
                  className="segmented-item"
                >
                  总净值
                </button>
              </div>

              {chartMode === 'return' && (
                <select
                  aria-label="选择对比基准"
                  value={benchmark}
                  onChange={(e) => onChangeBenchmark(e.target.value as BenchmarkCode)}
                  className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--accent)] cursor-pointer"
                >
                  {BENCHMARKS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <PerformanceChart
            data={snapshot.performance}
            mode={chartMode}
            showBenchmark={chartMode === 'return' && benchmark !== 'NONE'}
            benchmarkLabel={benchLabel}
            baseCurrency={baseCurrency}
          />
        </div>

        <div className="surface-card p-6 lg:col-span-4 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="section-heading">资产结构分布</h2>
            <div className="segmented">
              <button
                type="button"
                data-active={allocMode === 'class'}
                onClick={() => setAllocMode('class')}
                className="segmented-item"
              >
                大类
              </button>
              <button
                type="button"
                data-active={allocMode === 'market'}
                onClick={() => setAllocMode('market')}
                className="segmented-item"
              >
                市场
              </button>
              <button
                type="button"
                data-active={allocMode === 'sector'}
                onClick={() => setAllocMode('sector')}
                className="segmented-item"
              >
                板块
              </button>
            </div>
          </div>

          <AllocationDonut
            slices={allocSlices}
            totalValueBase={summary.totalNavBase}
            baseCurrency={baseCurrency}
          />
        </div>
      </section>

      {/* Secondary Analytics: Attribution + Cashflows & Rebalance Drift */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="surface-card p-6 lg:col-span-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">盈亏归因排行</h2>
            <span className="text-[13px] text-[var(--text-muted)]">
              含浮动盈亏、已实现收益及分红
            </span>
          </div>
          <AttributionBarChart
            holdings={holdings}
            baseCurrency={baseCurrency}
            onSelectHolding={onSelectHolding}
          />
        </div>

        <div className="surface-card p-6 lg:col-span-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-heading">月度股息与已实现收益</h2>
              <span className="text-[13px] text-[var(--text-muted)] tnum">
                累计分红 {formatMoney(summary.totalDividendsBase, baseCurrency, 0)}
              </span>
            </div>
            <CashflowBarChart
              data={snapshot.monthlyCashflows}
              baseCurrency={baseCurrency}
            />
          </div>

          <div className="border-t border-[var(--border)] pt-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[14px] text-[var(--text-secondary)]">
              当前大类最大偏离：<strong className="text-[var(--text-primary)]">{maxDrift.label}</strong>{' '}
              <span className="tnum">({maxDrift.diff.toFixed(1)}%)</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rebalance')}
              className="btn-secondary !py-1.5"
            >
              <span>前往再平衡测算</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* Top Holdings Table Preview */}
      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="section-heading">核心持仓一览</h2>
          <button
            type="button"
            onClick={() => onNavigate('holdings')}
            className="btn-secondary !py-1.5"
          >
            <span>查看全部持仓 ({holdings.length})</span>
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--bg-subtle)]/70">
                <th className="table-header-cell pl-6">标的资产</th>
                <th className="table-header-cell">类别</th>
                <th className="table-header-cell text-right">持有数量</th>
                <th className="table-header-cell text-right">最新市价</th>
                <th className="table-header-cell text-right">持仓市值 ({baseCurrency})</th>
                <th className="table-header-cell text-right">占比</th>
                <th className="table-header-cell text-right pr-6">累计浮盈</th>
              </tr>
            </thead>
            <tbody>
              {holdings.slice(0, 6).map((h) => (
                <tr
                  key={h.asset.id}
                  onClick={() => onSelectHolding(h)}
                  className="hover:bg-[var(--bg-subtle)]/70 cursor-pointer ui-transition"
                >
                  <td className="table-cell pl-6">
                    <div className="font-semibold text-[var(--text-primary)]">{h.asset.name}</div>
                    <div className="text-[13px] text-[var(--text-muted)] tnum">
                      {h.asset.symbol} · {h.asset.sector}
                    </div>
                  </td>
                  <td className="table-cell text-[var(--text-secondary)] whitespace-nowrap">
                    {ASSET_CLASS_ZH[h.asset.assetClass]}
                  </td>
                  <td className="table-cell text-right tnum">{formatShares(h.shares)}</td>
                  <td className="table-cell text-right tnum">
                    <div>{formatPrice(h.asset.currentPrice, h.asset.currency)}</div>
                    <div className={`text-[13px] ${pnlClass(h.dailyPnlPct)}`}>
                      {formatSignedPct(h.dailyPnlPct)}
                    </div>
                  </td>
                  <td className="table-cell text-right tnum font-semibold">
                    {formatMoney(h.marketValueBase, baseCurrency, 0)}
                  </td>
                  <td className="table-cell text-right tnum">
                    {formatPct(h.weightPct, 1)}
                  </td>
                  <td className={`table-cell text-right pr-6 tnum font-semibold ${pnlClass(h.unrealizedPnlBase)}`}>
                    <div>{formatSignedMoney(h.unrealizedPnlBase, baseCurrency, 0)}</div>
                    <div className="text-[13px] font-medium">
                      {formatSignedPct(h.unrealizedPnlPct)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
