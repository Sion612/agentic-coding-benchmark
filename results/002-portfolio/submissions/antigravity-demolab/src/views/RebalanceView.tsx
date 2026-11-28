import React, { useEffect, useMemo, useState } from 'react';
import { Check, Scale } from 'lucide-react';
import {
  ASSET_CLASS_LABELS,
  computeRebalancePlan,
  convertCurrency,
} from '@shared/finance';
import type {
  AppSettings,
  AssetClass,
  PortfolioSnapshot,
  TargetClassWeight,
} from '@shared/types';
import {
  formatMoney,
  formatPct,
  formatShares,
  formatSignedMoney,
  formatSignedPct,
  pnlClass,
} from '../lib/format';

interface RebalanceViewProps {
  snapshot: PortfolioSnapshot;
  settings: AppSettings;
  onSaveTargets: (payload: {
    classWeights?: TargetClassWeight[];
    assetWeights?: Array<{ assetId: string; targetWeight: number }>;
  }) => Promise<void>;
}

const PRESETS: Record<string, { label: string; weights: Record<AssetClass, number> }> = {
  ALL_WEATHER: {
    label: '经典全天候 (低波均衡)',
    weights: { EQUITY: 20, ETF: 25, BOND: 35, GOLD: 15, ALTERNATIVE: 0, CASH: 5 },
  },
  BALANCED_6040: {
    label: '全球平衡增长 60/40',
    weights: { EQUITY: 35, ETF: 25, BOND: 30, GOLD: 5, ALTERNATIVE: 0, CASH: 5 },
  },
  GROWTH_8020: {
    label: '进取成长配置 80/20',
    weights: { EQUITY: 46, ETF: 34, BOND: 8, GOLD: 7, ALTERNATIVE: 0, CASH: 5 },
  },
  DEFENSIVE_DIV: {
    label: '高股息红利防守',
    weights: { EQUITY: 25, ETF: 30, BOND: 35, GOLD: 10, ALTERNATIVE: 0, CASH: 0 },
  },
};

export const RebalanceView: React.FC<RebalanceViewProps> = ({
  snapshot,
  settings,
  onSaveTargets,
}) => {
  const [mode, setMode] = useState<'class' | 'asset'>('class');
  const [additionalCash, setAdditionalCash] = useState('0');
  const [tolerancePct, setTolerancePct] = useState('2.0');
  const [classWeights, setClassWeights] = useState<Record<AssetClass, number>>({
    EQUITY: 46,
    ETF: 34,
    BOND: 8,
    GOLD: 7,
    ALTERNATIVE: 0,
    CASH: 5,
  });
  const [assetWeights, setAssetWeights] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    const cw: Record<AssetClass, number> = {
      EQUITY: 0,
      ETF: 0,
      BOND: 0,
      GOLD: 0,
      ALTERNATIVE: 0,
      CASH: 0,
    };
    for (const item of snapshot.targetClassWeights) {
      cw[item.assetClass] = item.targetWeight;
    }
    setClassWeights(cw);

    const aw: Record<string, number> = {};
    for (const h of snapshot.holdings) {
      aw[h.asset.id] = h.asset.targetWeight;
    }
    setAssetWeights(aw);
    setSavedMsg('');
  }, [snapshot.portfolio.id, snapshot.targetClassWeights, snapshot.holdings]);

  const { baseCurrency, summary, holdings } = snapshot;

  const classTotalPct = useMemo(
    () => Object.values(classWeights).reduce((s, v) => s + (Number(v) || 0), 0),
    [classWeights]
  );

  const assetTotalPct = useMemo(
    () => Object.values(assetWeights).reduce((s, v) => s + (Number(v) || 0), 0),
    [assetWeights]
  );

  const activeTotalPct = mode === 'class' ? classTotalPct : assetTotalPct;
  const isSumValid = Math.abs(activeTotalPct - 100) <= 0.15;

  const extraCashNum = Number(additionalCash) || 0;
  const tolNum = Math.max(0, Number(tolerancePct) || 0);

  const plan = useMemo(() => {
    if (mode === 'class') {
      const currentByClass = new Map<AssetClass, number>();
      for (const s of snapshot.allocationByClass) {
        currentByClass.set(s.key as AssetClass, s.valueBase);
      }
      const classes: AssetClass[] = ['EQUITY', 'ETF', 'BOND', 'GOLD', 'ALTERNATIVE', 'CASH'];
      return computeRebalancePlan(
        classes.map((cls) => ({
          key: cls,
          label: ASSET_CLASS_LABELS[cls],
          currentValueBase: currentByClass.get(cls) ?? 0,
          targetWeightPct: classWeights[cls] ?? 0,
          currentPriceBase: null,
        })),
        extraCashNum,
        tolNum
      );
    }

    const items = holdings.map((h) => ({
      key: h.asset.id,
      label: h.asset.name,
      sublabel: h.asset.symbol,
      currentValueBase: h.marketValueBase,
      targetWeightPct: assetWeights[h.asset.id] ?? 0,
      currentPriceBase: convertCurrency(
        h.asset.currentPrice,
        h.asset.currency,
        baseCurrency,
        settings.fxRates
      ),
    }));

    return computeRebalancePlan(items, extraCashNum, tolNum);
  }, [
    mode,
    snapshot.allocationByClass,
    classWeights,
    holdings,
    assetWeights,
    extraCashNum,
    tolNum,
    baseCurrency,
    settings.fxRates,
  ]);

  const normalizeWeights = () => {
    if (mode === 'class') {
      if (classTotalPct <= 0) return;
      const next = { ...classWeights };
      (Object.keys(next) as AssetClass[]).forEach((k) => {
        next[k] = Number(((next[k] / classTotalPct) * 100).toFixed(1));
      });
      setClassWeights(next);
    } else {
      if (assetTotalPct <= 0) return;
      const next = { ...assetWeights };
      Object.keys(next).forEach((id) => {
        next[id] = Number(((next[id] / assetTotalPct) * 100).toFixed(1));
      });
      setAssetWeights(next);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg('');
    try {
      if (mode === 'class') {
        const list: TargetClassWeight[] = (Object.keys(classWeights) as AssetClass[]).map(
          (assetClass) => ({
            assetClass,
            targetWeight: classWeights[assetClass],
          })
        );
        await onSaveTargets({ classWeights: list });
      } else {
        const list = Object.entries(assetWeights).map(([assetId, targetWeight]) => ({
          assetId,
          targetWeight,
        }));
        await onSaveTargets({ assetWeights: list });
      }
      setSavedMsg('目标权重已持久化保存');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] m-0">
            资产配置与动态再平衡
          </h1>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5 tnum">
            当前总资产 {formatMoney(summary.totalNavBase, baseCurrency, 0)} · 支持追加定投资金测算无卖出再平衡路径
          </p>
        </div>

        <div className="segmented">
          <button
            type="button"
            data-active={mode === 'class'}
            onClick={() => setMode('class')}
            className="segmented-item"
          >
            按资产大类
          </button>
          <button
            type="button"
            data-active={mode === 'asset'}
            onClick={() => setMode('asset')}
            className="segmented-item"
          >
            按个股标的
          </button>
        </div>
      </div>

      {/* Parameter Control Strip */}
      <section className="surface-card p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-[13px] text-[var(--text-muted)] mb-1">
            套用策略模板 (大类模式)
          </label>
          <select
            disabled={mode !== 'class'}
            defaultValue=""
            onChange={(e) => {
              const p = PRESETS[e.target.value];
              if (p) setClassWeights({ ...p.weights });
            }}
            className="field-input cursor-pointer disabled:opacity-50"
          >
            <option value="" disabled>
              选择经典配置模板...
            </option>
            {Object.entries(PRESETS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[13px] text-[var(--text-muted)] mb-1">
            本次追加 / 提取资金 ({baseCurrency})
          </label>
          <input
            type="number"
            step="1000"
            value={additionalCash}
            onChange={(e) => setAdditionalCash(e.target.value)}
            className="field-input tnum"
          />
        </div>

        <div>
          <label className="block text-[13px] text-[var(--text-muted)] mb-1">
            偏离容忍阈值 (%)
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="20"
            value={tolerancePct}
            onChange={(e) => setTolerancePct(e.target.value)}
            className="field-input tnum"
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={normalizeWeights} className="btn-secondary">
            <Scale size={15} />
            <span>归一化</span>
          </button>
          <button
            type="button"
            disabled={saving || !isSumValid}
            onClick={handleSave}
            className="btn-primary"
          >
            <Check size={15} />
            <span>{saving ? '保存中...' : '保存目标'}</span>
          </button>
        </div>
      </section>

      {savedMsg && (
        <div className="rounded-lg bg-[var(--accent-soft)] px-4 py-2.5 text-[13px] font-medium text-[var(--accent)]">
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Target Weight Editor */}
        <section className="surface-card p-6 lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">目标权重设定</h2>
            <span
              className={`text-[14px] font-semibold tnum ${
                isSumValid ? 'text-[var(--accent)]' : 'text-[var(--up)]'
              }`}
            >
              合计 {activeTotalPct.toFixed(1)}% {!isSumValid && '(需等于 100%)'}
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {plan.map((item) => {
              const targetVal =
                mode === 'class'
                  ? classWeights[item.key as AssetClass] ?? 0
                  : assetWeights[item.key] ?? 0;

              const setVal = (nextNum: number) => {
                const clamped = Math.max(0, Math.min(100, nextNum));
                if (mode === 'class') {
                  setClassWeights((prev) => ({ ...prev, [item.key]: clamped }));
                } else {
                  setAssetWeights((prev) => ({ ...prev, [item.key]: clamped }));
                }
              };

              return (
                <div key={item.key} className="flex flex-col gap-1.5 border-b border-[var(--border)] pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-[14px]">
                    <div className="min-w-0">
                      <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                      {item.sublabel && (
                        <span className="ml-2 text-[13px] text-[var(--text-muted)] tnum">
                          {item.sublabel}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tnum">
                      <span className="text-[13px] text-[var(--text-muted)]">
                        当前 {formatPct(item.currentWeightPct, 1)}
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={targetVal}
                        onChange={(e) => setVal(Number(e.target.value) || 0)}
                        className="field-input !w-20 text-right tnum !py-1"
                      />
                    </div>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    step="0.5"
                    value={Math.min(60, targetVal)}
                    onChange={(e) => setVal(Number(e.target.value))}
                    className="w-full accent-[var(--accent)] cursor-pointer"
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Rebalance Comparison & Execution Table */}
        <section className="surface-card lg:col-span-7 overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <h2 className="section-heading">再平衡执行建议</h2>
            <span className="text-[13px] text-[var(--text-muted)] tnum">
              调仓后总规模 {formatMoney(Math.max(0, summary.totalNavBase + extraCashNum), baseCurrency, 0)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[var(--bg-subtle)]/70">
                  <th className="table-header-cell pl-6">资产项</th>
                  <th className="table-header-cell text-right">当前 vs 目标</th>
                  <th className="table-header-cell text-right">偏离度</th>
                  <th className="table-header-cell text-right">当前市值</th>
                  <th className="table-header-cell text-right">建议调整 ({baseCurrency})</th>
                  <th className="table-header-cell text-right pr-6">操作建议</th>
                </tr>
              </thead>
              <tbody>
                {plan.map((item) => {
                  const actionStyle =
                    item.action === 'BUY'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : item.action === 'SELL'
                      ? 'bg-[var(--up-soft)] text-[var(--up)]'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]';
                  const actionLabel =
                    item.action === 'BUY'
                      ? '增持买入'
                      : item.action === 'SELL'
                      ? '减持卖出'
                      : '维持持有';

                  return (
                    <tr key={item.key}>
                      <td className="table-cell pl-6">
                        <div className="font-medium text-[var(--text-primary)]">{item.label}</div>
                        {item.sublabel && (
                          <div className="text-[13px] text-[var(--text-muted)] tnum">
                            {item.sublabel}
                          </div>
                        )}
                      </td>
                      <td className="table-cell text-right tnum">
                        <div>{formatPct(item.currentWeightPct, 1)}</div>
                        <div className="text-[13px] text-[var(--text-muted)]">
                          目标 {formatPct(item.targetWeightPct, 1)}
                        </div>
                      </td>
                      <td className={`table-cell text-right tnum font-medium ${pnlClass(item.driftPct)}`}>
                        {formatSignedPct(item.driftPct, 1)}
                      </td>
                      <td className="table-cell text-right tnum">
                        {formatMoney(item.currentValueBase, baseCurrency, 0)}
                      </td>
                      <td className="table-cell text-right tnum font-semibold">
                        <div>{formatSignedMoney(item.deltaBase, baseCurrency, 0)}</div>
                        {item.estimatedShares !== null && Math.abs(item.deltaBase) >= 50 && (
                          <div className="text-[13px] font-normal text-[var(--text-muted)]">
                            约 {item.estimatedShares > 0 ? '+' : ''}
                            {formatShares(item.estimatedShares)} 股
                          </div>
                        )}
                      </td>
                      <td className="table-cell text-right pr-6">
                        <span className={`inline-block rounded-md px-2.5 py-0.5 text-[13px] font-medium ${actionStyle}`}>
                          {actionLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
