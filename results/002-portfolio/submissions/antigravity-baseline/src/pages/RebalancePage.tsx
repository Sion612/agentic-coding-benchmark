import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Save } from 'lucide-react';
import { computeRebalancePlan } from '../../shared/finance/rebalance';
import { usePortfolio } from '../context/PortfolioContext';
import { api } from '../lib/api';
import { formatCurrency, formatShares } from '../lib/format';
import type { AssetClass, TargetAllocation } from '../../shared/types';

const CLASS_PRESETS: Array<{ name: string; weights: Partial<Record<AssetClass, number>> }> = [
  { name: '经典 60/40', weights: { EQUITY: 30, ETF: 30, BOND: 35, CASH: 5 } },
  { name: '全天候防守', weights: { EQUITY: 15, ETF: 20, BOND: 40, COMMODITY: 15, CASH: 10 } },
  { name: '全球成长进取', weights: { EQUITY: 45, ETF: 35, BOND: 5, COMMODITY: 5, CRYPTO: 6, CASH: 4 } },
  { name: '均衡多资产', weights: { EQUITY: 35, ETF: 25, BOND: 15, COMMODITY: 10, CRYPTO: 5, CASH: 10 } },
];

const REBALANCE_CLASSES: AssetClass[] = ['EQUITY', 'ETF', 'FUND', 'BOND', 'COMMODITY', 'CRYPTO', 'CASH'];

export const RebalancePage: React.FC = () => {
  const { overview, portfolioId, settings, openTxModal, toast } = usePortfolio();

  const [mode, setMode] = useState<'ASSET_CLASS' | 'ASSET'>('ASSET_CLASS');
  const [noSellMode, setNoSellMode] = useState<boolean>(true);
  const [newCashInput, setNewCashInput] = useState<string>('50000');
  const [feeRateInput, setFeeRateInput] = useState<string>('0.05');

  const [savedTargets, setSavedTargets] = useState<TargetAllocation[]>([]);
  const [draftWeights, setDraftWeights] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await api.getTargets(portfolioId);
        setSavedTargets(list);
      } catch {
        // ignore
      }
    };
    void load();
  }, [portfolioId]);

  useEffect(() => {
    const map: Record<string, number> = {};
    if (mode === 'ASSET_CLASS') {
      for (const cls of REBALANCE_CLASSES) {
        const found = savedTargets.find(
          (t) => t.target_type === 'ASSET_CLASS' && t.target_key === cls
        );
        map[cls] = found ? found.target_weight : 0;
      }
    } else {
      for (const h of overview?.holdings ?? []) {
        const found = savedTargets.find(
          (t) => t.target_type === 'ASSET' && t.target_key === h.asset.id
        );
        map[h.asset.id] = found ? found.target_weight : Number(h.weightPct.toFixed(1));
      }
    }
    setDraftWeights(map);
  }, [mode, savedTargets, overview?.holdings]);

  const draftTargets: TargetAllocation[] = useMemo(
    () =>
      Object.entries(draftWeights).map(([k, w]) => ({
        id: k,
        portfolio_id: portfolioId,
        target_type: mode,
        target_key: k,
        target_weight: Number(w) || 0,
      })),
    [draftWeights, portfolioId, mode]
  );

  const weightSum = useMemo(
    () => Object.values(draftWeights).reduce((s, v) => s + (Number(v) || 0), 0),
    [draftWeights]
  );

  const plan = useMemo(() => {
    if (!overview) return null;
    return computeRebalancePlan({
      holdings: overview.holdings,
      cashTotalBase: overview.kpis.cashBase,
      totalNetWorthBase: overview.kpis.totalNetWorthBase,
      targets: draftTargets,
      mode,
      noSellMode,
      newCashBase: noSellMode ? Number(newCashInput) || 0 : 0,
      driftThresholdPct: settings.driftThreshold,
      feeRatePct: Number(feeRateInput) || 0,
      fxMap: overview.fxMap,
      baseCurrency: settings.baseCurrency,
    });
  }, [overview, draftTargets, mode, noSellMode, newCashInput, feeRateInput, settings]);

  const handleSaveTargets = async () => {
    if (Math.abs(weightSum - 100) > 0.5) {
      toast('目标权重总和需接近 100%', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = Object.entries(draftWeights).map(([target_key, target_weight]) => ({
        target_key,
        target_weight: Number(target_weight) || 0,
      }));
      const saved = await api.saveTargets(portfolioId, mode, payload);
      setSavedTargets((prev) => [
        ...prev.filter((t) => t.target_type !== mode),
        ...saved,
      ]);
      toast('目标配置方案已保存');
    } catch (err) {
      toast(err instanceof Error ? err.message : '保存失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (weights: Partial<Record<AssetClass, number>>) => {
    const next: Record<string, number> = {};
    for (const cls of REBALANCE_CLASSES) {
      next[cls] = weights[cls] ?? 0;
    }
    setDraftWeights(next);
  };

  const handleCopyChecklist = () => {
    if (!plan) return;
    const lines = plan.rows
      .filter((r) => r.action !== 'HOLD')
      .map(
        (r) =>
          `[${r.action === 'BUY' ? '买入' : '卖出'}] ${r.label}${
            r.symbol ? ` (${r.symbol})` : ''
          }: ${formatCurrency(Math.abs(r.tradeAmountBase), settings.baseCurrency)}${
            r.estimatedShares ? ` (约 ${formatShares(r.estimatedShares)} 股)` : ''
          }`
      );
    if (lines.length === 0) {
      toast('当前无需调仓操作', 'info');
      return;
    }
    void navigator.clipboard?.writeText(lines.join('\n'));
    toast('已复制调仓操作清单到剪贴板');
  };

  if (!overview || !plan) return null;

  const ccy = settings.baseCurrency;
  const priv = settings.privacyMode;

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              onClick={() => setMode('ASSET_CLASS')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                mode === 'ASSET_CLASS'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              按资产类别配置
            </button>
            <button
              onClick={() => setMode('ASSET')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                mode === 'ASSET'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              按单只标的配比
            </button>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              onClick={() => setNoSellMode(true)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                noSellMode
                  ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              增量资金再平衡（只买不卖）
            </button>
            <button
              onClick={() => setNoSellMode(false)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                !noSellMode
                  ? 'bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              全量再平衡（买低卖高）
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {noSellMode && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">本次追加资金 ({ccy})</span>
              <input
                type="number"
                min="0"
                step="1000"
                value={newCashInput}
                onChange={(e) => setNewCashInput(e.target.value)}
                className="num w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-right font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-slate-400">预估费率(%)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={feeRateInput}
              onChange={(e) => setFeeRateInput(e.target.value)}
              className="num w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-right dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Presets (Class Mode) */}
      {mode === 'ASSET_CLASS' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">经典模板快速套用：</span>
          {CLASS_PRESETS.map((p) => (
            <button
              key={p.name}
              onClick={() => applyPreset(p.weights)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {/* Main Table + Target Editor */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              偏离度诊断与调仓建议清单
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              当前净值 {formatCurrency(plan.totalNetWorthBase, ccy, { privacy: priv })} · 调仓后预计规模{' '}
              {formatCurrency(plan.projectedTotalBase, ccy, { privacy: priv })}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`num rounded-full px-2.5 py-1 text-xs font-semibold ${
                Math.abs(weightSum - 100) <= 0.1
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
              }`}
            >
              目标权重总计 {weightSum.toFixed(1)}%
            </span>
            <button
              onClick={handleSaveTargets}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
            >
              <Save className="h-3.5 w-3.5" />
              保存目标配置
            </button>
            <button
              onClick={handleCopyChecklist}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Copy className="h-3.5 w-3.5" />
              复制指令
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2.5 font-medium">配置项</th>
                <th className="px-3 py-2.5 text-right font-medium">当前市值 ({ccy})</th>
                <th className="px-3 py-2.5 text-right font-medium">当前权重</th>
                <th className="px-3 py-2.5 text-right font-medium">目标权重 (%)</th>
                <th className="px-3 py-2.5 text-right font-medium">偏离度</th>
                <th className="px-3 py-2.5 text-center font-medium">调仓动作</th>
                <th className="px-3 py-2.5 text-right font-medium">建议交易额</th>
                <th className="px-3 py-2.5 text-right font-medium">调仓后权重</th>
                {mode === 'ASSET' && <th className="px-3 py-2.5 text-right font-medium">记账</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {plan.rows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="px-3 py-3">
                    <div className="font-semibold text-slate-900 dark:text-white">{row.label}</div>
                    {row.symbol && <div className="mono text-[11px] text-slate-400">{row.symbol}</div>}
                  </td>
                  <td className="num px-3 py-3 text-right text-slate-700 dark:text-slate-200">
                    {formatCurrency(row.currentValueBase, ccy, { privacy: priv })}
                  </td>
                  <td className="num px-3 py-3 text-right font-medium">
                    {row.currentWeightPct.toFixed(1)}%
                  </td>
                  <td className="px-3 py-3 text-right">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={draftWeights[row.key] ?? 0}
                      onChange={(e) =>
                        setDraftWeights((prev) => ({
                          ...prev,
                          [row.key]: Number(e.target.value),
                        }))
                      }
                      className="num w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right font-semibold focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </td>
                  <td
                    className={`num px-3 py-3 text-right font-medium ${
                      row.status === 'ON_TARGET'
                        ? 'text-slate-500'
                        : row.driftPct > 0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-blue-600 dark:text-sky-400'
                    }`}
                  >
                    {row.driftPct > 0 ? '+' : ''}
                    {row.driftPct.toFixed(1)}%
                  </td>
                  <td className="px-3 py-3 text-center">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        row.action === 'BUY'
                          ? 'bg-blue-50 text-blue-700 dark:bg-sky-950/60 dark:text-sky-300'
                          : row.action === 'SELL'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {row.action === 'BUY' ? '建议买入' : row.action === 'SELL' ? '建议卖出' : '无需操作'}
                    </span>
                  </td>
                  <td className="num px-3 py-3 text-right font-semibold text-slate-900 dark:text-white">
                    {row.action === 'HOLD' ? (
                      '—'
                    ) : (
                      <div>
                        <div>{formatCurrency(Math.abs(row.tradeAmountBase), ccy, { privacy: priv })}</div>
                        {row.estimatedShares !== null && (
                          <div className="text-[11px] font-normal text-slate-400">
                            约 {formatShares(row.estimatedShares)} 股
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="num px-3 py-3 text-right font-medium text-slate-600 dark:text-slate-300">
                    {row.postWeightPct.toFixed(1)}%
                  </td>
                  {mode === 'ASSET' && (
                    <td className="px-3 py-3 text-right">
                      {row.action !== 'HOLD' && row.assetId && (
                        <button
                          onClick={() =>
                            openTxModal({
                              asset_id: row.assetId,
                              type: row.action === 'BUY' ? 'BUY' : 'SELL',
                            })
                          }
                          className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          去记账
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-800/50">
          <div className="flex flex-wrap gap-6">
            <div>
              <span className="text-slate-500 dark:text-slate-400">总计建议买入：</span>
              <span className="num font-bold text-blue-600 dark:text-sky-400">
                {formatCurrency(plan.totalBuyBase, ccy, { privacy: priv })}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">总计建议卖出：</span>
              <span className="num font-bold text-amber-600 dark:text-amber-400">
                {formatCurrency(plan.totalSellBase, ccy, { privacy: priv })}
              </span>
            </div>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">预估交易费用：</span>
            <span className="num font-semibold text-slate-800 dark:text-slate-200">
              {formatCurrency(plan.totalEstimatedFeeBase, ccy, { privacy: priv })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
