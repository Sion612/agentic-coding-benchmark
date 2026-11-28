import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import {
  formatCurrency,
  formatPercent,
  getPnlBadgeClass,
  getPnlColorClass,
} from '../lib/format';
import { PerformanceChart } from '../components/charts/PerformanceChart';
import { AllocationChart } from '../components/charts/AllocationChart';

export const DashboardPage: React.FC = () => {
  const { overview, settings, setActivePage, setSelectedAssetId, openTxModal } = usePortfolio();

  if (!overview) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      </div>
    );
  }

  const { kpis, holdings, healthAlerts } = overview;
  const ccy = settings.baseCurrency;
  const priv = settings.privacyMode;
  const conv = settings.colorConvention;

  const sortedByPnl = [...holdings].sort((a, b) => b.unrealizedPnlBase - a.unrealizedPnlBase);
  const topGainers = sortedByPnl.slice(0, 3);
  const topLosers = [...sortedByPnl].reverse().slice(0, 3);

  return (
    <div className="space-y-6">
      {/* 5 Institutional KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* Card 1: Net Worth */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>总资产净值 ({ccy})</span>
            <span
              className={`num rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getPnlBadgeClass(
                kpis.dayChangeBase,
                conv
              )}`}
            >
              日 {formatPercent(kpis.dayChangePct)}
            </span>
          </div>
          <div className="num mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {formatCurrency(kpis.totalNetWorthBase, ccy, { privacy: priv })}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">今日盈亏</span>
            <span className={`num font-semibold ${getPnlColorClass(kpis.dayChangeBase, conv)}`}>
              {formatCurrency(kpis.dayChangeBase, ccy, { signed: true, privacy: priv })}
            </span>
          </div>
        </div>

        {/* Card 2: Total Return & XIRR */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>累计总收益</span>
            <span className="num rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              XIRR {kpis.xirrPct !== null ? formatPercent(kpis.xirrPct) : '—'}
            </span>
          </div>
          <div className={`num mt-2 text-2xl font-bold tracking-tight ${getPnlColorClass(kpis.totalReturnBase, conv)}`}>
            {formatCurrency(kpis.totalReturnBase, ccy, { signed: true, privacy: priv })}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] whitespace-nowrap">
            <span className="text-slate-400">累计 / TWR</span>
            <span className={`num font-semibold ${getPnlColorClass(kpis.totalReturnPct, conv)}`}>
              {formatPercent(kpis.totalReturnPct)} / {formatPercent(kpis.twrPct)}
            </span>
          </div>
        </div>

        {/* Card 3: Unrealized P&L */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>持仓浮动盈亏</span>
            <span className={`num text-xs font-semibold ${getPnlColorClass(kpis.unrealizedPnlPct, conv)}`}>
              {formatPercent(kpis.unrealizedPnlPct)}
            </span>
          </div>
          <div className={`num mt-2 text-2xl font-bold tracking-tight ${getPnlColorClass(kpis.unrealizedPnlBase, conv)}`}>
            {formatCurrency(kpis.unrealizedPnlBase, ccy, { signed: true, privacy: priv })}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
            <span>持仓总成本</span>
            <span className="num text-slate-600 dark:text-slate-300">
              {formatCurrency(kpis.costBasisBase, ccy, { privacy: priv })}
            </span>
          </div>
        </div>

        {/* Card 4: Realized + Dividends */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>已落袋收益与股息</span>
            <span className="text-[11px] text-slate-400">含交易费扣除</span>
          </div>
          <div
            className={`num mt-2 text-2xl font-bold tracking-tight ${getPnlColorClass(
              kpis.realizedPnlBase + kpis.dividendsBase,
              conv
            )}`}
          >
            {formatCurrency(kpis.realizedPnlBase + kpis.dividendsBase, ccy, {
              signed: true,
              privacy: priv,
            })}
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] whitespace-nowrap">
            <span className="num text-slate-400">
              已实现 {formatCurrency(kpis.realizedPnlBase, ccy, { signed: true, privacy: priv, decimals: 0 })}
            </span>
            <span className="num text-emerald-600 dark:text-emerald-400">
              股息 {formatCurrency(kpis.dividendsBase, ccy, { privacy: priv, decimals: 0 })}
            </span>
          </div>
        </div>

        {/* Card 5: Cash & Max Drawdown */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>可用现金仓位</span>
            <span className="num text-xs font-semibold text-slate-700 dark:text-slate-300">
              占比 {kpis.cashWeightPct.toFixed(1)}%
            </span>
          </div>
          <div className="num mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {formatCurrency(kpis.cashBase, ccy, { privacy: priv })}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">历史最大回撤</span>
            <span className="num font-semibold text-amber-600 dark:text-amber-400">
              {kpis.maxDrawdownPct.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Chart + Allocation Donut */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <PerformanceChart />
        </div>
        <div className="xl:col-span-4">
          <AllocationChart />
        </div>
      </div>

      {/* Bottom: Top Movers & Portfolio Health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Contributors */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              持仓盈亏贡献榜
            </h3>
            <button
              onClick={() => setActivePage('holdings')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-sky-400"
            >
              查看全部持仓 <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {holdings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-xs text-slate-400">当前账户尚未持有任何标的</p>
              <button
                onClick={() => openTxModal({ type: 'BUY' })}
                className="mt-3 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                + 录入第一笔买入
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <TrendingUp className="h-3.5 w-3.5 text-blue-500" />
                  <span>主要盈利来源</span>
                </div>
                {topGainers.map((h) => (
                  <button
                    key={h.asset.id}
                    onClick={() => {
                      setSelectedAssetId(h.asset.id);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2 text-left transition-colors hover:bg-slate-100 dark:border-slate-700/80 dark:bg-[#1E293B] dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {h.asset.name}
                      </div>
                      <div className="mono text-[11px] text-slate-500 dark:text-slate-400">
                        {h.asset.symbol} · 占比 {h.weightPct.toFixed(1)}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`num text-xs font-semibold ${getPnlColorClass(h.unrealizedPnlBase, conv)}`}>
                        {formatCurrency(h.unrealizedPnlBase, ccy, { signed: true, privacy: priv })}
                      </div>
                      <div className={`num text-[11px] ${getPnlColorClass(h.unrealizedPnlPct, conv)}`}>
                        {formatPercent(h.unrealizedPnlPct)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <TrendingDown className="h-3.5 w-3.5 text-amber-500" />
                  <span>偏弱或待观察标的</span>
                </div>
                {topLosers.map((h) => (
                  <button
                    key={h.asset.id}
                    onClick={() => setSelectedAssetId(h.asset.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2 text-left transition-colors hover:bg-slate-100 dark:border-slate-700/80 dark:bg-[#1E293B] dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {h.asset.name}
                      </div>
                      <div className="mono text-[11px] text-slate-500 dark:text-slate-400">
                        {h.asset.symbol} · 占比 {h.weightPct.toFixed(1)}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`num text-xs font-semibold ${getPnlColorClass(h.unrealizedPnlBase, conv)}`}>
                        {formatCurrency(h.unrealizedPnlBase, ccy, { signed: true, privacy: priv })}
                      </div>
                      <div className={`num text-[11px] ${getPnlColorClass(h.unrealizedPnlPct, conv)}`}>
                        {formatPercent(h.unrealizedPnlPct)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Portfolio Health Diagnosis */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              组合健康诊断与风险提醒
            </h3>
            <button
              onClick={() => setActivePage('rebalance')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-sky-400"
            >
              前往再平衡 <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            {healthAlerts.map((alert) => {
              const Icon =
                alert.severity === 'danger' || alert.severity === 'warning'
                  ? AlertTriangle
                  : alert.id === 'healthy'
                    ? CheckCircle2
                    : Info;
              const badgeCls =
                alert.severity === 'danger'
                  ? 'border-red-200/80 bg-red-50/70 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200'
                  : alert.severity === 'warning'
                    ? 'border-amber-200/80 bg-amber-50/70 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'
                    : 'border-slate-200/80 bg-slate-50/80 text-slate-800 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200';
              const iconCls =
                alert.severity === 'danger'
                  ? 'text-red-500'
                  : alert.severity === 'warning'
                    ? 'text-amber-500'
                    : alert.id === 'healthy'
                      ? 'text-emerald-500'
                      : 'text-blue-500';

              return (
                <div
                  key={alert.id}
                  onClick={() => alert.actionPage && setActivePage(alert.actionPage)}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-opacity hover:opacity-90 ${badgeCls}`}
                >
                  <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconCls}`} />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold">{alert.title}</div>
                    <div className="mt-0.5 text-[11px] opacity-85">{alert.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
