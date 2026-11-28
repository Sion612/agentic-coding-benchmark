import React, { useEffect, useMemo, useState } from 'react';
import { Save, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { api } from '../../lib/api';
import {
  ASSET_CLASS_NAMES,
  MARKET_NAMES,
  TX_TYPE_NAMES,
  formatCurrency,
  formatPercent,
  formatPrice,
  formatShares,
  getPnlColorClass,
} from '../../lib/format';

export const PositionDetailDrawer: React.FC = () => {
  const {
    selectedAssetId,
    setSelectedAssetId,
    overview,
    transactions,
    settings,
    openTxModal,
    refreshAll,
    toast,
  } = usePortfolio();

  const holding = useMemo(
    () => overview?.holdings.find((h) => h.asset.id === selectedAssetId) ?? null,
    [overview, selectedAssetId]
  );

  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (holding) {
      setNotes(holding.asset.notes || '');
    }
  }, [holding]);

  if (!selectedAssetId || !holding) return null;

  const assetTxs = transactions.filter((t) => t.asset_id === holding.asset.id);
  const baseCcy = settings.baseCurrency;

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await api.updateAsset(holding.asset.id, { notes });
      await refreshAll();
      toast('投资逻辑备忘录已保存');
    } catch (err) {
      toast(err instanceof Error ? err.message : '保存失败', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/40 backdrop-blur-xs" onClick={() => setSelectedAssetId(null)}>
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="mono rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {holding.asset.symbol}
              </span>
              <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-sky-900/40 dark:text-sky-300">
                {MARKET_NAMES[holding.asset.market]} · {ASSET_CLASS_NAMES[holding.asset.asset_class]}
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
              {holding.asset.name}
            </h2>
          </div>
          <button
            onClick={() => setSelectedAssetId(null)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Quick Actions */}
          <div className="flex gap-2">
            <button
              onClick={() => openTxModal({ asset_id: holding.asset.id, type: 'BUY' })}
              className="flex-1 rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950"
            >
              + 买入加仓
            </button>
            <button
              onClick={() => openTxModal({ asset_id: holding.asset.id, type: 'SELL' })}
              className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              卖出减仓
            </button>
            <button
              onClick={() => openTxModal({ asset_id: holding.asset.id, type: 'DIVIDEND' })}
              className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              记录分红
            </button>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">持仓市值 ({baseCcy})</div>
              <div className="num mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {formatCurrency(holding.marketValueBase, baseCcy, { privacy: settings.privacyMode })}
              </div>
              <div className="num text-[11px] text-slate-400">权重 {holding.weightPct.toFixed(2)}%</div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">未实现浮盈</div>
              <div className={`num mt-1 text-sm font-bold ${getPnlColorClass(holding.unrealizedPnlBase, settings.colorConvention)}`}>
                {formatCurrency(holding.unrealizedPnlBase, baseCcy, { signed: true, privacy: settings.privacyMode })}
              </div>
              <div className={`num text-[11px] ${getPnlColorClass(holding.unrealizedPnlPct, settings.colorConvention)}`}>
                {formatPercent(holding.unrealizedPnlPct)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">持有数量 & 均价</div>
              <div className="num mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {formatShares(holding.shares)}
              </div>
              <div className="num text-[11px] text-slate-400">
                成本 {formatPrice(holding.avgCostNative, holding.asset.currency)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">已实现盈亏</div>
              <div className={`num mt-1 text-sm font-semibold ${getPnlColorClass(holding.realizedPnlBase, settings.colorConvention)}`}>
                {formatCurrency(holding.realizedPnlBase, baseCcy, { signed: true, privacy: settings.privacyMode })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">累计分红收益</div>
              <div className="num mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {formatCurrency(holding.dividendsBase, baseCcy, { privacy: settings.privacyMode })}
              </div>
              <div className="num text-[11px] text-slate-400">YoC {holding.yieldOnCostPct.toFixed(2)}%</div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">当日涨跌</div>
              <div className={`num mt-1 text-sm font-semibold ${getPnlColorClass(holding.dayChangeBase, settings.colorConvention)}`}>
                {formatCurrency(holding.dayChangeBase, baseCcy, { signed: true, privacy: settings.privacyMode })}
              </div>
              <div className={`num text-[11px] ${getPnlColorClass(holding.dayChangePct, settings.colorConvention)}`}>
                {formatPercent(holding.dayChangePct)}
              </div>
            </div>
          </div>

          {/* Investment Thesis */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                投资逻辑备忘录
              </label>
              <button
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
              >
                <Save className="h-3 w-3" />
                {savingNotes ? '保存中...' : '保存备忘'}
              </button>
            </div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="记录买入理由、目标估值区间、止盈/止损触发条件..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
            />
          </div>

          {/* Open Tax Lots */}
          <div>
            <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              未平仓持仓批次（Tax Lots · {settings.costBasisMethod}）
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">建仓日期</th>
                    <th className="px-3 py-2 text-right">剩余股数</th>
                    <th className="px-3 py-2 text-right">批次单价</th>
                    <th className="px-3 py-2 text-right">当前盈亏</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {holding.openLots.map((lot) => {
                    const lotPnlPct =
                      lot.unitCostNative > 0
                        ? ((holding.asset.current_price - lot.unitCostNative) / lot.unitCostNative) * 100
                        : 0;
                    return (
                      <tr key={lot.id}>
                        <td className="num px-3 py-2 text-slate-600 dark:text-slate-300">{lot.date}</td>
                        <td className="num px-3 py-2 text-right">{formatShares(lot.remainingQuantity)}</td>
                        <td className="num px-3 py-2 text-right">
                          {formatPrice(lot.unitCostNative, holding.asset.currency)}
                        </td>
                        <td className={`num px-3 py-2 text-right font-medium ${getPnlColorClass(lotPnlPct, settings.colorConvention)}`}>
                          {formatPercent(lotPnlPct)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Asset Transactions */}
          <div>
            <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              历史交易记录（{assetTxs.length} 条）
            </h3>
            <div className="space-y-1.5">
              {assetTxs.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {TX_TYPE_NAMES[tx.type]}
                    </span>
                    <span className="num ml-2 text-slate-400">{tx.trade_date}</span>
                    {tx.notes && (
                      <span className="ml-2 text-slate-500 dark:text-slate-400">· {tx.notes}</span>
                    )}
                  </div>
                  <div className="num text-right font-medium text-slate-700 dark:text-slate-200">
                    {tx.type === 'SPLIT'
                      ? `1 拆 ${tx.quantity}`
                      : `${formatShares(tx.quantity)} @ ${formatPrice(tx.price, tx.currency)}`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
