import React, { useMemo, useState } from 'react';
import { computeStressTest } from '@shared/finance';
import type { PortfolioSnapshot, StressShockInput } from '@shared/types';
import {
  formatMoney,
  formatPct,
  formatSignedMoney,
  formatSignedPct,
  pnlClass,
} from '../lib/format';
import { CorrelationHeatmap } from '../components/charts/CorrelationHeatmap';
import { DrawdownChart } from '../components/charts/DrawdownChart';

interface RiskViewProps {
  snapshot: PortfolioSnapshot;
}

const DEFAULT_SHOCKS: StressShockInput = {
  equityPct: -15,
  etfPct: -12,
  bondPct: 3,
  goldPct: 8,
  alternativePct: -10,
  usdFxPct: 2,
};

const SCENARIOS: Record<string, { label: string; shocks: StressShockInput }> = {
  LIQUIDITY_CRISIS: {
    label: '流动性冲击 (-25% 权益 / 黄金避险)',
    shocks: { equityPct: -25, etfPct: -22, bondPct: 4, goldPct: 12, alternativePct: -18, usdFxPct: 3 },
  },
  RATE_HIKE: {
    label: '通胀加息冲击 (股债双杀)',
    shocks: { equityPct: -14, etfPct: -12, bondPct: -6, goldPct: -3, alternativePct: -8, usdFxPct: 4 },
  },
  BULL_RALLY: {
    label: '风险偏好回升 (权益普涨)',
    shocks: { equityPct: 18, etfPct: 15, bondPct: -1, goldPct: -2, alternativePct: 12, usdFxPct: -1 },
  },
  NEUTRAL: {
    label: '重置为中性情景',
    shocks: { equityPct: 0, etfPct: 0, bondPct: 0, goldPct: 0, alternativePct: 0, usdFxPct: 0 },
  },
};

export const RiskView: React.FC<RiskViewProps> = ({ snapshot }) => {
  const [shocks, setShocks] = useState<StressShockInput>(DEFAULT_SHOCKS);
  const { risk, summary, baseCurrency } = snapshot;

  const stressResult = useMemo(
    () => computeStressTest(snapshot.holdings, summary.cashBase, shocks),
    [snapshot.holdings, summary.cashBase, shocks]
  );

  const metricCards = [
    { label: '区间复合年化 (CAGR)', value: formatSignedPct(risk.cagrPct), sub: '剔除资金进出影响' },
    { label: '年化波动率', value: `${risk.annualVolatilityPct.toFixed(2)}%`, sub: '252 个交易日年化' },
    { label: '夏普比率 (Sharpe)', value: risk.sharpeRatio.toFixed(2), sub: '超额收益 / 总波动率' },
    { label: '索提诺比率 (Sortino)', value: risk.sortinoRatio.toFixed(2), sub: '超额收益 / 下行波动' },
    {
      label: '最大回撤 (Max DD)',
      value: formatSignedPct(risk.maxDrawdownPct),
      sub: risk.maxDrawdownPeakDate ? `${risk.maxDrawdownPeakDate} 至 ${risk.maxDrawdownTroughDate}` : '--',
      isDown: true,
    },
    { label: '卡玛比率 (Calmar)', value: risk.calmarRatio.toFixed(2), sub: 'CAGR / 最大回撤幅度' },
    {
      label: '组合 Beta 系数',
      value: risk.beta != null ? risk.beta.toFixed(2) : '--',
      sub: `相对当前对比基准`,
    },
    {
      label: '前三大重仓集中度',
      value: formatPct(risk.top3ConcentrationPct, 1),
      sub: `前五大 ${formatPct(risk.top5ConcentrationPct, 1)} · HHI ${Math.round(risk.hhi)}`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] m-0">
          组合风险诊断与压力测试
        </h1>
        <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
          基于日度时间加权收益序列测算波动率、风险调整后收益、持仓相关性与极端情景抗压能力
        </p>
      </div>

      {/* Institutional Risk KPI Strip */}
      <section className="surface-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-[var(--border)]">
        {metricCards.map((m, idx) => (
          <div
            key={m.label}
            className={`p-5 ${idx % 4 !== 0 ? 'lg:border-l lg:border-[var(--border)]' : ''} ${
              idx >= 4 ? 'lg:border-t lg:border-[var(--border)]' : ''
            }`}
          >
            <div className="text-[13px] text-[var(--text-muted)]">{m.label}</div>
            <div
              className={`text-[22px] font-bold tnum mt-1 ${
                m.isDown ? 'loss-text' : 'text-[var(--text-primary)]'
              }`}
            >
              {m.value}
            </div>
            <div className="text-[13px] text-[var(--text-secondary)] mt-1 tnum">{m.sub}</div>
          </div>
        ))}
      </section>

      {/* Drawdown + Correlation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="surface-card p-6 lg:col-span-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">动态水下回撤曲线</h2>
            <span className="text-[13px] text-[var(--text-muted)] tnum">
              历史最大回撤 {formatSignedPct(risk.maxDrawdownPct)}
            </span>
          </div>
          <DrawdownChart data={snapshot.performance} />
        </div>

        <div className="surface-card p-6 lg:col-span-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">核心持仓相关性矩阵 (90 日)</h2>
            <span className="text-[13px] text-[var(--text-muted)]">
              Pearson 日收益相关系数
            </span>
          </div>
          <CorrelationHeatmap correlation={snapshot.correlation} />
        </div>
      </section>

      {/* Interactive Stress Test */}
      <section className="surface-card p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="section-heading">宏观情景压力测试</h2>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
              自定义各资产类别与美元汇率冲击幅度，实时推演组合净值承压情况
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(SCENARIOS).map(([key, sc]) => (
              <button
                key={key}
                type="button"
                onClick={() => setShocks({ ...sc.shocks })}
                className="btn-secondary !text-[13px]"
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(
              [
                ['equityPct', '股票权益冲击'],
                ['etfPct', '指数 ETF 冲击'],
                ['bondPct', '固收债券冲击'],
                ['goldPct', '黄金贵金属冲击'],
                ['usdFxPct', 'USD/CNY 汇率波动'],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[var(--text-secondary)]">{label}</span>
                  <span className={`font-semibold tnum ${pnlClass(shocks[field])}`}>
                    {shocks[field] > 0 ? '+' : ''}
                    {shocks[field]}%
                  </span>
                </div>
                <input
                  type="range"
                  min="-40"
                  max="40"
                  step="1"
                  value={shocks[field]}
                  onChange={(e) =>
                    setShocks((prev) => ({ ...prev, [field]: Number(e.target.value) }))
                  }
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-4 rounded-xl bg-[var(--bg-subtle)] p-4 tnum">
              <div>
                <div className="text-[13px] text-[var(--text-muted)]">情景前总净值</div>
                <div className="text-[18px] font-bold text-[var(--text-primary)] mt-0.5">
                  {formatMoney(stressResult.beforeNavBase, baseCurrency, 0)}
                </div>
              </div>
              <div>
                <div className="text-[13px] text-[var(--text-muted)]">压力情景预计净值</div>
                <div className="text-[18px] font-bold text-[var(--text-primary)] mt-0.5">
                  {formatMoney(stressResult.afterNavBase, baseCurrency, 0)}
                </div>
              </div>
              <div>
                <div className="text-[13px] text-[var(--text-muted)]">预计净值变动</div>
                <div className={`text-[18px] font-bold mt-0.5 ${pnlClass(stressResult.deltaBase)}`}>
                  {formatSignedMoney(stressResult.deltaBase, baseCurrency, 0)} ({formatSignedPct(stressResult.deltaPct)})
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border border-[var(--border)] rounded-lg">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[var(--bg-subtle)]/70">
                    <th className="table-header-cell">资产大类</th>
                    <th className="table-header-cell text-right">当前市值</th>
                    <th className="table-header-cell text-right">情景后市值</th>
                    <th className="table-header-cell text-right">损益影响</th>
                  </tr>
                </thead>
                <tbody>
                  {stressResult.breakdown.map((row) => (
                    <tr key={row.assetClass}>
                      <td className="table-cell font-medium">{row.label}</td>
                      <td className="table-cell text-right tnum">
                        {formatMoney(row.beforeValueBase, baseCurrency, 0)}
                      </td>
                      <td className="table-cell text-right tnum">
                        {formatMoney(row.afterValueBase, baseCurrency, 0)}
                      </td>
                      <td className={`table-cell text-right tnum font-semibold ${pnlClass(row.deltaBase)}`}>
                        {formatSignedMoney(row.deltaBase, baseCurrency, 0)} ({formatSignedPct(row.deltaPct)})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
