import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Download, RefreshCw, Search } from 'lucide-react';
import type {
  AssetClass,
  HoldingSnapshot,
  Market,
  PortfolioSnapshot,
} from '@shared/types';
import { buildCsvContent, downloadTextFile } from '../lib/csv';
import {
  ASSET_CLASS_ZH,
  MARKET_ZH,
  formatMoney,
  formatPct,
  formatPrice,
  formatShares,
  formatSignedMoney,
  formatSignedPct,
  pnlClass,
} from '../lib/format';

interface HoldingsViewProps {
  snapshot: PortfolioSnapshot;
  onSelectHolding: (holding: HoldingSnapshot) => void;
  onOpenQuoteModal: () => void;
}

type SortKey = 'marketValueBase' | 'weightPct' | 'dailyPnlPct' | 'unrealizedPnlBase' | 'totalPnlBase';

export const HoldingsView: React.FC<HoldingsViewProps> = ({
  snapshot,
  onSelectHolding,
  onOpenQuoteModal,
}) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<'ALL' | AssetClass>('ALL');
  const [marketFilter, setMarketFilter] = useState<'ALL' | Market>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('marketValueBase');
  const [sortAsc, setSortAsc] = useState(false);

  const { holdings, summary, baseCurrency } = snapshot;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = holdings.filter((h) => {
      if (classFilter !== 'ALL' && h.asset.assetClass !== classFilter) return false;
      if (marketFilter !== 'ALL' && h.asset.market !== marketFilter) return false;
      if (q) {
        const hay = `${h.asset.name} ${h.asset.symbol} ${h.asset.sector}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
    return list;
  }, [holdings, search, classFilter, marketFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildCsvContent(
      [
        '代码',
        '名称',
        '类别',
        '市场',
        '币种',
        '持有份额',
        '摊薄成本',
        '最新市价',
        `市值(${baseCurrency})`,
        '权重(%)',
        `浮动盈亏(${baseCurrency})`,
        '收益率(%)',
        `总盈亏(${baseCurrency})`,
      ],
      filtered.map((h) => [
        h.asset.symbol,
        h.asset.name,
        ASSET_CLASS_ZH[h.asset.assetClass],
        MARKET_ZH[h.asset.market],
        h.asset.currency,
        h.shares.toFixed(4),
        h.avgCost.toFixed(3),
        h.asset.currentPrice.toFixed(3),
        h.marketValueBase.toFixed(2),
        h.weightPct.toFixed(2),
        h.unrealizedPnlBase.toFixed(2),
        h.unrealizedPnlPct.toFixed(2),
        h.totalPnlBase.toFixed(2),
      ])
    );
    downloadTextFile(`${snapshot.portfolio.name}-持仓明细.csv`, csv);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[var(--text-primary)] m-0">
            持仓明细与实时估值
          </h1>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5 tnum">
            共 {holdings.length} 个持仓标的 · 点击任意行查看 K 线成本对比与流水明细
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onOpenQuoteModal} className="btn-secondary">
            <RefreshCw size={15} />
            <span>更新行情 / 校价</span>
          </button>
          <button type="button" onClick={handleExportCsv} className="btn-secondary">
            <Download size={15} />
            <span>导出持仓 CSV</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-60">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              placeholder="搜索代码、名称或板块"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field-input !pl-9"
            />
          </div>

          <div className="segmented overflow-x-auto">
            {(
              [
                ['ALL', '全部'],
                ['EQUITY', '股票'],
                ['ETF', 'ETF'],
                ['BOND', '债券'],
                ['GOLD', '黄金'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                data-active={classFilter === k}
                onClick={() => setClassFilter(k)}
                className="segmented-item"
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="筛选市场"
            value={marketFilter}
            onChange={(e) => setMarketFilter(e.target.value as 'ALL' | Market)}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-[14px] text-[var(--text-primary)] outline-none cursor-pointer"
          >
            <option value="ALL">全部市场</option>
            <option value="CN">A股市场 (CNY)</option>
            <option value="US">美股市场 (USD)</option>
            <option value="HK">港股市场 (HKD)</option>
          </select>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[var(--bg-subtle)]/70">
                <th className="table-header-cell pl-6">标的资产</th>
                <th className="table-header-cell">类别 / 市场</th>
                <th className="table-header-cell text-right">持有数量</th>
                <th className="table-header-cell text-right">摊薄成本</th>
                <th className="table-header-cell text-right">最新市价</th>
                <th className="table-header-cell text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('dailyPnlPct')}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <span>当日涨跌</span>
                    <ArrowDownUp size={13} />
                  </button>
                </th>
                <th className="table-header-cell text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('marketValueBase')}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <span>持仓市值 ({baseCurrency})</span>
                    <ArrowDownUp size={13} />
                  </button>
                </th>
                <th className="table-header-cell text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('weightPct')}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <span>占比 / 目标</span>
                    <ArrowDownUp size={13} />
                  </button>
                </th>
                <th className="table-header-cell text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('unrealizedPnlBase')}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <span>浮动盈亏</span>
                    <ArrowDownUp size={13} />
                  </button>
                </th>
                <th className="table-header-cell text-right pr-6">
                  <button
                    type="button"
                    onClick={() => toggleSort('totalPnlBase')}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <span>累计总盈亏</span>
                    <ArrowDownUp size={13} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-[var(--text-muted)] text-[14px]">
                    暂无符合条件的持仓记录
                  </td>
                </tr>
              ) : (
                filtered.map((h) => (
                  <tr
                    key={h.asset.id}
                    onClick={() => onSelectHolding(h)}
                    className="hover:bg-[var(--bg-subtle)]/70 cursor-pointer ui-transition"
                  >
                    <td className="table-cell pl-6">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {h.asset.name}
                      </div>
                      <div className="text-[13px] text-[var(--text-muted)] tnum">
                        {h.asset.symbol} · {h.asset.sector}
                      </div>
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      <div className="text-[var(--text-primary)]">
                        {ASSET_CLASS_ZH[h.asset.assetClass]}
                      </div>
                      <div className="text-[13px] text-[var(--text-muted)]">
                        {MARKET_ZH[h.asset.market]} ({h.asset.currency})
                      </div>
                    </td>
                    <td className="table-cell text-right tnum">{formatShares(h.shares)}</td>
                    <td className="table-cell text-right tnum">
                      {formatPrice(h.avgCost, h.asset.currency)}
                    </td>
                    <td className="table-cell text-right tnum font-medium">
                      {formatPrice(h.asset.currentPrice, h.asset.currency)}
                    </td>
                    <td className={`table-cell text-right tnum font-medium ${pnlClass(h.dailyPnlPct)}`}>
                      <div>{formatSignedPct(h.dailyPnlPct)}</div>
                      <div className="text-[13px]">
                        {formatSignedMoney(h.dailyPnlBase, baseCurrency, 0)}
                      </div>
                    </td>
                    <td className="table-cell text-right tnum font-semibold">
                      {formatMoney(h.marketValueBase, baseCurrency, 0)}
                    </td>
                    <td className="table-cell text-right tnum">
                      <div className="font-medium">{formatPct(h.weightPct, 1)}</div>
                      <div className="text-[13px] text-[var(--text-muted)]">
                        目标 {formatPct(h.targetWeightPct, 0)}
                      </div>
                    </td>
                    <td className={`table-cell text-right tnum font-semibold ${pnlClass(h.unrealizedPnlBase)}`}>
                      <div>{formatSignedMoney(h.unrealizedPnlBase, baseCurrency, 0)}</div>
                      <div className="text-[13px] font-medium">
                        {formatSignedPct(h.unrealizedPnlPct)}
                      </div>
                    </td>
                    <td className={`table-cell text-right pr-6 tnum font-semibold ${pnlClass(h.totalPnlBase)}`}>
                      {formatSignedMoney(h.totalPnlBase, baseCurrency, 0)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-[var(--bg-subtle)]/50 font-semibold tnum">
                <td colSpan={6} className="table-cell pl-6 text-[var(--text-secondary)]">
                  证券持仓小计（另含现金储备 CNY {formatMoney(summary.cashByCurrency.CNY, 'CNY', 0)} · USD{' '}
                  {formatMoney(summary.cashByCurrency.USD, 'USD', 0)} · HKD{' '}
                  {formatMoney(summary.cashByCurrency.HKD, 'HKD', 0)}）
                </td>
                <td className="table-cell text-right">
                  {formatMoney(summary.holdingsValueBase, baseCurrency, 0)}
                </td>
                <td className="table-cell text-right">
                  {summary.totalNavBase > 0
                    ? formatPct((summary.holdingsValueBase / summary.totalNavBase) * 100, 1)
                    : '0.0%'}
                </td>
                <td className={`table-cell text-right ${pnlClass(summary.unrealizedPnlBase)}`}>
                  {formatSignedMoney(summary.unrealizedPnlBase, baseCurrency, 0)}
                </td>
                <td className={`table-cell text-right pr-6 ${pnlClass(summary.totalPnlBase)}`}>
                  {formatSignedMoney(summary.totalPnlBase, baseCurrency, 0)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
