import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Edit3, RefreshCw, Search } from 'lucide-react';
import { holdingsToCsv } from '../../shared/finance/csv';
import { usePortfolio } from '../context/PortfolioContext';
import { api } from '../lib/api';
import {
  ASSET_CLASS_NAMES,
  MARKET_NAMES,
  formatCurrency,
  formatPercent,
  formatPrice,
  formatShares,
  getPnlColorClass,
} from '../lib/format';
import type { AssetClass, Market } from '../../shared/types';

type SortField = 'weightPct' | 'marketValueBase' | 'unrealizedPnlBase' | 'unrealizedPnlPct' | 'dayChangePct';

export const HoldingsPage: React.FC = () => {
  const {
    overview,
    settings,
    setSelectedAssetId,
    openTxModal,
    setBatchPriceOpen,
    refreshAll,
    toast,
  } = usePortfolio();

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<AssetClass | 'ALL'>('ALL');
  const [marketFilter, setMarketFilter] = useState<Market | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<SortField>('marketValueBase');
  const [sortAsc, setSortAsc] = useState(false);

  // Inline quick price edit
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState('');

  const holdings = overview?.holdings ?? [];
  const cashBalances = overview?.cashBalances ?? [];
  const ccy = settings.baseCurrency;
  const priv = settings.privacyMode;
  const conv = settings.colorConvention;

  const filteredHoldings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return holdings
      .filter((h) => {
        if (classFilter !== 'ALL' && h.asset.asset_class !== classFilter) return false;
        if (marketFilter !== 'ALL' && h.asset.market !== marketFilter) return false;
        if (
          q &&
          !h.asset.symbol.toLowerCase().includes(q) &&
          !h.asset.name.toLowerCase().includes(q) &&
          !h.asset.sector.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a[sortField] - b[sortField];
        return sortAsc ? diff : -diff;
      });
  }, [holdings, search, classFilter, marketFilter, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const handleExportCsv = () => {
    const csv = holdingsToCsv(filteredHoldings, ccy);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foliodesk-holdings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveInlinePrice = async (assetId: string) => {
    const px = Number(editingPriceValue);
    if (!Number.isFinite(px) || px <= 0) {
      setEditingPriceId(null);
      return;
    }
    try {
      await api.batchUpdatePrices([{ id: assetId, current_price: px }]);
      await refreshAll();
      toast('最新市价已更新');
    } catch (err) {
      toast(err instanceof Error ? err.message : '调价失败', 'error');
    } finally {
      setEditingPriceId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索代码、名称或板块..."
              className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as AssetClass | 'ALL')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">全部资产类别</option>
            {(Object.keys(ASSET_CLASS_NAMES) as AssetClass[])
              .filter((c) => c !== 'CASH')
              .map((c) => (
                <option key={c} value={c}>
                  {ASSET_CLASS_NAMES[c]}
                </option>
              ))}
          </select>

          <select
            value={marketFilter}
            onChange={(e) => setMarketFilter(e.target.value as Market | 'ALL')}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">全部市场</option>
            {(Object.keys(MARKET_NAMES) as Market[]).map((m) => (
              <option key={m} value={m}>
                {MARKET_NAMES[m]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setBatchPriceOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            批量调价
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            导出 CSV
          </button>
        </div>
      </div>

      {/* Main Holdings Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">标的 / 市场</th>
                <th className="px-3 py-3 text-right font-medium">持有数量</th>
                <th className="px-3 py-3 text-right font-medium">持仓均价</th>
                <th className="px-3 py-3 text-right font-medium">最新价（点击可调）</th>
                <th className="px-3 py-3 text-right font-medium">
                  <button onClick={() => toggleSort('dayChangePct')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
                    日涨跌 <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-medium">
                  <button onClick={() => toggleSort('marketValueBase')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
                    市值 ({ccy}) <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-medium">
                  <button onClick={() => toggleSort('unrealizedPnlBase')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
                    浮动盈亏 <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-medium">
                  <button onClick={() => toggleSort('weightPct')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
                    组合权重 <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right font-medium">快捷操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredHoldings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center text-slate-400">
                    暂无匹配的持仓记录
                  </td>
                </tr>
              ) : (
                filteredHoldings.map((h) => (
                  <tr
                    key={h.asset.id}
                    onClick={() => setSelectedAssetId(h.asset.id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {h.asset.name}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {MARKET_NAMES[h.asset.market]}
                        </span>
                      </div>
                      <div className="mono mt-0.5 text-[11px] text-slate-400">
                        {h.asset.symbol} · {ASSET_CLASS_NAMES[h.asset.asset_class]}
                      </div>
                    </td>

                    <td className="num px-3 py-3 text-right font-medium text-slate-800 dark:text-slate-200">
                      {formatShares(h.shares)}
                    </td>

                    <td className="num px-3 py-3 text-right text-slate-600 dark:text-slate-300">
                      {formatPrice(h.avgCostNative, h.asset.currency)}
                    </td>

                    <td
                      className="num px-3 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {editingPriceId === h.asset.id ? (
                        <input
                          type="number"
                          step="any"
                          autoFocus
                          value={editingPriceValue}
                          onChange={(e) => setEditingPriceValue(e.target.value)}
                          onBlur={() => void saveInlinePrice(h.asset.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void saveInlinePrice(h.asset.id);
                            if (e.key === 'Escape') setEditingPriceId(null);
                          }}
                          className="num w-24 rounded border border-blue-500 bg-white px-2 py-1 text-right text-xs focus:outline-none dark:bg-slate-900 dark:text-white"
                        />
                      ) : (
                        <button
                          onClick={() => {
                            setEditingPriceId(h.asset.id);
                            setEditingPriceValue(String(h.asset.current_price));
                          }}
                          className="group inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-slate-900 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800"
                          title="点击直接修改最新市价"
                        >
                          <span>{formatPrice(h.asset.current_price, h.asset.currency)}</span>
                          <Edit3 className="h-3 w-3 text-slate-400 opacity-0 group-hover:opacity-100" />
                        </button>
                      )}
                    </td>

                    <td className={`num px-3 py-3 text-right font-medium ${getPnlColorClass(h.dayChangePct, conv)}`}>
                      <div>{formatPercent(h.dayChangePct)}</div>
                      <div className="text-[11px] opacity-85">
                        {formatCurrency(h.dayChangeBase, ccy, { signed: true, privacy: priv })}
                      </div>
                    </td>

                    <td className="num px-3 py-3 text-right font-semibold text-slate-900 dark:text-white">
                      <div>{formatCurrency(h.marketValueBase, ccy, { privacy: priv })}</div>
                      {h.asset.currency !== ccy && (
                        <div className="text-[11px] font-normal text-slate-400">
                          {priv ? '••••' : formatCurrency(h.marketValueNative, h.asset.currency)}
                        </div>
                      )}
                    </td>

                    <td className={`num px-3 py-3 text-right font-semibold ${getPnlColorClass(h.unrealizedPnlBase, conv)}`}>
                      <div>
                        {formatCurrency(h.unrealizedPnlBase, ccy, { signed: true, privacy: priv })}
                      </div>
                      <div className="text-[11px]">{formatPercent(h.unrealizedPnlPct)}</div>
                    </td>

                    <td className="num px-3 py-3 text-right">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {h.weightPct.toFixed(1)}%
                      </div>
                      <div className="mt-1 ml-auto h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-600 dark:bg-sky-400"
                          style={{ width: `${Math.min(100, h.weightPct)}%` }}
                        />
                      </div>
                    </td>

                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => openTxModal({ asset_id: h.asset.id, type: 'BUY' })}
                          className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          加仓
                        </button>
                        <button
                          onClick={() => openTxModal({ asset_id: h.asset.id, type: 'SELL' })}
                          className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          卖出
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cash Breakdown */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">各币种现金余额明细</h3>
          <button
            onClick={() => openTxModal({ type: 'DEPOSIT' })}
            className="text-xs font-medium text-blue-600 hover:underline dark:text-sky-400"
          >
            + 录入入金 / 出金
          </button>
        </div>

        {cashBalances.length === 0 ? (
          <div className="text-xs text-slate-400">当前账户无现金结余</div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {cashBalances.map((c) => (
              <div
                key={c.currency}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{c.currency} 现金</div>
                  <div className="num mt-0.5 text-[11px] text-slate-400">
                    汇率折算 1 {c.currency} = {c.fxRateToBase.toFixed(4)} {ccy}
                  </div>
                </div>
                <div className="num text-right">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {formatCurrency(c.valueBase, ccy, { privacy: priv })}
                  </div>
                  {c.currency !== ccy && (
                    <div className="text-[11px] text-slate-500">
                      {formatCurrency(c.amountNative, c.currency, { privacy: priv })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
