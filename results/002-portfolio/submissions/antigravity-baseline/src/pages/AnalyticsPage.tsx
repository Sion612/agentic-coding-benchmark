import React from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { formatCurrency, formatPercent } from '../lib/format';
import { DividendChart, DrawdownChart, MonthlyHeatmap } from '../components/charts/AnalyticsCharts';

export const AnalyticsPage: React.FC = () => {
  const { overview, settings } = usePortfolio();

  if (!overview) return null;

  const r = overview.riskMetrics;
  const holdingsWithDiv = overview.holdings.filter((h) => h.dividendsBase > 0);

  const metricCards = [
    {
      label: '年化内部收益率 (XIRR)',
      value: r.xirrPct !== null ? formatPercent(r.xirrPct) : '—',
      sub: '精确考虑每一笔入金出金时间权重',
    },
    {
      label: '时间加权收益 (TWR)',
      value: formatPercent(r.twrPct),
      sub: `年化复合 CAGR ${r.cagrPct !== null ? formatPercent(r.cagrPct) : '—'}`,
    },
    {
      label: '年化波动率',
      value: `${r.volatilityPct.toFixed(2)}%`,
      sub: '基于日度净值收益率标准差年化',
    },
    {
      label: '夏普比率 (Sharpe)',
      value: r.sharpeRatio !== null ? r.sharpeRatio.toFixed(2) : '—',
      sub: `无风险利率基准 ${settings.riskFreeRate}%`,
    },
    {
      label: '索提诺比率 (Sortino)',
      value: r.sortinoRatio !== null ? r.sortinoRatio.toFixed(2) : '—',
      sub: '仅惩罚下行亏损波动风险',
    },
    {
      label: '历史最大回撤',
      value: `${r.maxDrawdownPct.toFixed(2)}%`,
      sub:
        r.maxDrawdownPeakDate && r.maxDrawdownTroughDate
          ? `${r.maxDrawdownPeakDate} → ${r.maxDrawdownTroughDate}`
          : '暂无显著回撤区间',
    },
    {
      label: '卡玛比率 (Calmar)',
      value: r.calmarRatio !== null ? r.calmarRatio.toFixed(2) : '—',
      sub: '年化收益与最大回撤之比',
    },
    {
      label: '已平仓交易胜率 / 盈亏比',
      value: r.winRatePct !== null ? `${r.winRatePct.toFixed(1)}%` : '—',
      sub:
        r.closedTradesCount > 0
          ? `共 ${r.closedTradesCount} 笔卖出 · 盈亏比 ${r.profitFactor !== null ? r.profitFactor.toFixed(2) : '∞'}`
          : '暂无已平仓卖出记录',
    },
    {
      label: '持仓集中度 (HHI)',
      value: `${Math.round(r.hhiIndex)}`,
      sub: `前五大持仓占组合 ${r.top5WeightPct.toFixed(1)}%`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Institutional Risk Scorecard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {card.label}
            </div>
            <div className="num mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
              {card.value}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Drawdown + Dividend */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DrawdownChart />
        <DividendChart />
      </div>

      {/* Monthly Heatmap */}
      <MonthlyHeatmap />

      {/* Yield-on-Cost Breakdown */}
      {holdingsWithDiv.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            分红标的累计派息与成本股息率 (Yield on Cost)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 font-medium">标的</th>
                  <th className="py-2 text-right font-medium">持仓成本 ({settings.baseCurrency})</th>
                  <th className="py-2 text-right font-medium">累计净分红 ({settings.baseCurrency})</th>
                  <th className="py-2 text-right font-medium">累计成本股息率 (YoC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {holdingsWithDiv.map((h) => (
                  <tr key={h.asset.id}>
                    <td className="py-2.5 font-medium text-slate-900 dark:text-white">
                      {h.asset.name}{' '}
                      <span className="mono text-[11px] text-slate-400">{h.asset.symbol}</span>
                    </td>
                    <td className="num py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {formatCurrency(h.costBasisBase, settings.baseCurrency, {
                        privacy: settings.privacyMode,
                      })}
                    </td>
                    <td className="num py-2.5 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(h.dividendsBase, settings.baseCurrency, {
                        privacy: settings.privacyMode,
                      })}
                    </td>
                    <td className="num py-2.5 text-right font-semibold text-slate-900 dark:text-white">
                      {h.yieldOnCostPct.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
