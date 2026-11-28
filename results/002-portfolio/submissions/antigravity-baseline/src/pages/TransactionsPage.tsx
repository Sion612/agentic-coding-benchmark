import React, { useMemo, useState } from 'react';
import { Download, Edit2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { transactionsToCsv } from '../../shared/finance/csv';
import { usePortfolio } from '../context/PortfolioContext';
import { api } from '../lib/api';
import { TX_TYPE_NAMES, formatCurrency, formatPrice, formatShares } from '../lib/format';
import type { TransactionType } from '../../shared/types';

const TYPE_FILTERS: Array<{ value: TransactionType | 'ALL'; label: string }> = [
  { value: 'ALL', label: '全部流水' },
  { value: 'BUY', label: '买入' },
  { value: 'SELL', label: '卖出' },
  { value: 'DIVIDEND', label: '分红' },
  { value: 'DEPOSIT', label: '入金' },
  { value: 'WITHDRAW', label: '出金' },
  { value: 'FEE', label: '费用' },
  { value: 'SPLIT', label: '拆股' },
];

const TYPE_BADGE: Record<TransactionType, string> = {
  BUY: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-sky-300 dark:border-blue-900',
  SELL: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
  DIVIDEND: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
  DEPOSIT: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900',
  WITHDRAW: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900',
  FEE: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  SPLIT: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-900',
};

export const TransactionsPage: React.FC = () => {
  const {
    transactions,
    assets,
    portfolios,
    settings,
    openTxModal,
    setCsvImportOpen,
    refreshAll,
    toast,
  } = usePortfolio();

  const [typeFilter, setTypeFilter] = useState<TransactionType | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);
  const portfolioMap = useMemo(() => new Map(portfolios.map((p) => [p.id, p])), [portfolios]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (dateFrom && tx.trade_date < dateFrom) return false;
      if (dateTo && tx.trade_date > dateTo) return false;
      if (q) {
        const asset = tx.asset_id ? assetMap.get(tx.asset_id) : undefined;
        const matchSymbol = asset?.symbol.toLowerCase().includes(q);
        const matchName = asset?.name.toLowerCase().includes(q);
        const matchNotes = tx.notes.toLowerCase().includes(q);
        if (!matchSymbol && !matchName && !matchNotes) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, dateFrom, dateTo, search, assetMap]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('确定要删除这条交易流水吗？组合持仓与收益指标将立即重算。')) return;
    try {
      await api.deleteTransaction(id);
      await refreshAll();
      toast('已删除交易流水');
    } catch (err) {
      toast(err instanceof Error ? err.message : '删除失败', 'error');
    }
  };

  const handleExportCsv = () => {
    const csv = transactionsToCsv(filtered, assets, portfolios);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foliodesk-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TYPE_FILTERS.map((item) => (
              <button
                key={item.value}
                onClick={() => setTypeFilter(item.value)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  typeFilter === item.value
                    ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setCsvImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Upload className="h-3.5 w-3.5" />
              CSV 导入
            </button>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              导出 CSV
            </button>
            <button
              onClick={() => openTxModal()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" />
              新增记录
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索标的或备注..."
                className="w-48 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-8 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <span className="text-xs text-slate-400">至</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="num text-xs text-slate-500 dark:text-slate-400">
            共筛选出 <span className="font-semibold text-slate-900 dark:text-white">{filtered.length}</span> 条流水
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">日期</th>
                <th className="px-3 py-3 font-medium">类型</th>
                <th className="px-3 py-3 font-medium">所属账户</th>
                <th className="px-3 py-3 font-medium">关联标的</th>
                <th className="px-3 py-3 text-right font-medium">数量</th>
                <th className="px-3 py-3 text-right font-medium">单价</th>
                <th className="px-3 py-3 text-right font-medium">费用</th>
                <th className="px-3 py-3 text-right font-medium">发生总额</th>
                <th className="px-3 py-3 font-medium">备注</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    暂无匹配的交易流水
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const asset = tx.asset_id ? assetMap.get(tx.asset_id) : undefined;
                  const portfolio = portfolioMap.get(tx.portfolio_id);
                  const amount =
                    tx.type === 'SPLIT'
                      ? 0
                      : tx.type === 'DEPOSIT' || tx.type === 'WITHDRAW'
                        ? tx.quantity * (tx.price || 1)
                        : tx.type === 'FEE'
                          ? tx.fee > 0
                            ? tx.fee
                            : tx.quantity * tx.price
                          : tx.quantity * tx.price;

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="num px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                        {tx.trade_date}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            TYPE_BADGE[tx.type]
                          }`}
                        >
                          {TX_TYPE_NAMES[tx.type]}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {portfolio?.name ?? tx.portfolio_id}
                      </td>
                      <td className="px-3 py-3">
                        {asset ? (
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {asset.name}
                            </span>
                            <span className="mono ml-1.5 text-[11px] text-slate-400">
                              {asset.symbol}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="num px-3 py-3 text-right text-slate-800 dark:text-slate-200">
                        {tx.type === 'DEPOSIT' || tx.type === 'WITHDRAW'
                          ? '—'
                          : tx.type === 'SPLIT'
                            ? `1:${tx.quantity}`
                            : formatShares(tx.quantity)}
                      </td>
                      <td className="num px-3 py-3 text-right text-slate-600 dark:text-slate-300">
                        {tx.type === 'DEPOSIT' || tx.type === 'WITHDRAW' || tx.type === 'SPLIT'
                          ? '—'
                          : formatPrice(tx.price, tx.currency)}
                      </td>
                      <td className="num px-3 py-3 text-right text-slate-500">
                        {tx.fee > 0
                          ? formatCurrency(tx.fee, tx.currency, { privacy: settings.privacyMode })
                          : '—'}
                      </td>
                      <td className="num px-3 py-3 text-right font-semibold text-slate-900 dark:text-white">
                        {tx.type === 'SPLIT'
                          ? '除权'
                          : formatCurrency(amount, tx.currency, { privacy: settings.privacyMode })}
                      </td>
                      <td className="max-w-[200px] truncate px-3 py-3 text-slate-500 dark:text-slate-400">
                        {tx.notes || '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openTxModal({ transaction: tx })}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                            title="编辑"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => void handleDelete(tx.id)}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                            title="删除"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
