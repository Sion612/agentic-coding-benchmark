import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import type {
  Asset,
  Currency,
  PortfolioSnapshot,
  Transaction,
  TransactionType,
} from '@shared/types';
import { buildCsvContent, downloadTextFile } from '../lib/csv';
import {
  TX_TYPE_ZH,
  formatMoney,
  formatPrice,
  formatShares,
} from '../lib/format';

interface TransactionsViewProps {
  snapshot: PortfolioSnapshot;
  assets: Asset[];
  transactions: Transaction[];
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string) => Promise<void>;
  onOpenImportCsv: () => void;
}

const TX_BADGE_STYLE: Record<TransactionType, string> = {
  BUY: 'bg-[var(--accent-soft)] text-[var(--accent)]',
  SELL: 'bg-[var(--up-soft)] text-[var(--up)]',
  DIVIDEND: 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]',
  DEPOSIT: 'bg-[var(--down-soft)] text-[var(--down)]',
  WITHDRAW: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
};

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  snapshot,
  assets,
  transactions,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onOpenImportCsv,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (startDate && tx.date < startDate) return false;
      if (endDate && tx.date > endDate) return false;
      if (q) {
        const asset = tx.assetId ? assetMap.get(tx.assetId) : null;
        const hay = `${asset?.symbol ?? ''} ${asset?.name ?? ''} ${tx.note} ${tx.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, startDate, endDate, search, assetMap]);

  const stats = useMemo(() => {
    let buyCount = 0;
    let sellCount = 0;
    let divCount = 0;
    for (const tx of filtered) {
      if (tx.type === 'BUY') buyCount++;
      else if (tx.type === 'SELL') sellCount++;
      else if (tx.type === 'DIVIDEND') divCount++;
    }
    return { total: filtered.length, buyCount, sellCount, divCount };
  }, [filtered]);

  const handleExportCsv = () => {
    const csv = buildCsvContent(
      ['日期', '类型', '代码', '名称', '数量', '成交价', '金额', '手续费', '币种', '备注'],
      filtered.map((tx) => {
        const asset = tx.assetId ? assetMap.get(tx.assetId) : null;
        return [
          tx.date,
          tx.type,
          asset?.symbol ?? '',
          asset?.name ?? '现金账户',
          tx.shares,
          tx.price,
          tx.amount,
          tx.fee,
          tx.currency,
          tx.note,
        ];
      })
    );
    downloadTextFile(`${snapshot.portfolio.name}-交易流水.csv`, csv);
  };

  const handleDelete = async (txId: string) => {
    setErrorMsg('');
    setDeletingId(txId);
    try {
      await onDeleteTransaction(txId);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] m-0">
            交易与资金流水账本
          </h1>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5 tnum">
            当前筛选 {stats.total} 笔记录（买入 {stats.buyCount} · 卖出 {stats.sellCount} · 分红 {stats.divCount}）
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onOpenImportCsv} className="btn-secondary">
            <Upload size={15} />
            <span>导入 CSV</span>
          </button>
          <button type="button" onClick={handleExportCsv} className="btn-secondary">
            <Download size={15} />
            <span>导出流水 CSV</span>
          </button>
          <button type="button" onClick={onAddTransaction} className="btn-primary">
            <Plus size={15} />
            <span>新增交易</span>
          </button>
        </div>
      </div>

      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-56">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              placeholder="搜索代码、名称或备注"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field-input !pl-9"
            />
          </div>

          <div className="segmented overflow-x-auto">
            {(
              [
                ['ALL', '全部'],
                ['BUY', '买入'],
                ['SELL', '卖出'],
                ['DIVIDEND', '分红'],
                ['DEPOSIT', '转入'],
                ['WITHDRAW', '转出'],
              ] as const
            ).map(([t, lbl]) => (
              <button
                key={t}
                type="button"
                data-active={typeFilter === t}
                onClick={() => setTypeFilter(t)}
                className="segmented-item"
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-[13px] text-[var(--text-muted)]">
          <input
            type="date"
            aria-label="起始日期"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="field-input !w-36 tnum"
          />
          <span>至</span>
          <input
            type="date"
            aria-label="结束日期"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="field-input !w-36 tnum"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-[var(--up)] bg-[var(--up-soft)] px-4 py-2.5 text-[13px] text-[var(--up)]">
          {errorMsg}
        </div>
      )}

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--bg-subtle)]/70">
                <th className="table-header-cell pl-6">日期</th>
                <th className="table-header-cell">类型</th>
                <th className="table-header-cell">标的 / 账户</th>
                <th className="table-header-cell text-right">数量</th>
                <th className="table-header-cell text-right">成交单价</th>
                <th className="table-header-cell text-right">发生金额</th>
                <th className="table-header-cell text-right">税费</th>
                <th className="table-header-cell">备注</th>
                <th className="table-header-cell text-right pr-6">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[var(--text-muted)] text-[14px]">
                    暂无符合筛选条件的流水记录
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const asset = tx.assetId ? assetMap.get(tx.assetId) : null;
                  const curr = tx.currency as Currency;
                  return (
                    <tr key={tx.id} className="hover:bg-[var(--bg-subtle)]/50 ui-transition">
                      <td className="table-cell pl-6 tnum whitespace-nowrap">{tx.date}</td>
                      <td className="table-cell whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[13px] font-medium ${TX_BADGE_STYLE[tx.type]}`}
                        >
                          {TX_TYPE_ZH[tx.type]}
                        </span>
                      </td>
                      <td className="table-cell">
                        {asset ? (
                          <div>
                            <div className="font-medium text-[var(--text-primary)]">{asset.name}</div>
                            <div className="text-[13px] text-[var(--text-muted)] tnum">
                              {asset.symbol}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[var(--text-secondary)]">多币种现金账户 ({curr})</span>
                        )}
                      </td>
                      <td className="table-cell text-right tnum">
                        {tx.type === 'BUY' || tx.type === 'SELL' ? formatShares(tx.shares) : '--'}
                      </td>
                      <td className="table-cell text-right tnum">
                        {tx.type === 'BUY' || tx.type === 'SELL'
                          ? formatPrice(tx.price, curr)
                          : '--'}
                      </td>
                      <td className="table-cell text-right tnum font-semibold">
                        {formatMoney(tx.amount, curr)}
                      </td>
                      <td className="table-cell text-right tnum text-[var(--text-muted)]">
                        {tx.fee > 0 ? formatMoney(tx.fee, curr) : '--'}
                      </td>
                      <td className="table-cell text-[var(--text-secondary)] max-w-[220px] truncate">
                        {tx.note || '--'}
                      </td>
                      <td className="table-cell text-right pr-6 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            aria-label="编辑交易"
                            title="编辑"
                            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === tx.id}
                            onClick={() => handleDelete(tx.id)}
                            aria-label="删除交易"
                            title="删除"
                            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--up-soft)] hover:text-[var(--up)] cursor-pointer"
                          >
                            <Trash2 size={15} />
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
