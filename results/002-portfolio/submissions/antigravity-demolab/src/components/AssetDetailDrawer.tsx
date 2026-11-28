import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { Currency, HoldingSnapshot, Transaction } from '@shared/types';
import {
  ASSET_CLASS_ZH,
  MARKET_ZH,
  TX_TYPE_ZH,
  formatMoney,
  formatPct,
  formatPrice,
  formatShares,
  formatSignedMoney,
  formatSignedPct,
  pnlClass,
} from '../lib/format';
import { MiniPriceChart } from './charts/MiniPriceChart';

interface AssetDetailDrawerProps {
  holding: HoldingSnapshot | null;
  transactions: Transaction[];
  baseCurrency: Currency;
  onClose: () => void;
  onUpdatePrice: (assetId: string, nextPrice: number) => Promise<void>;
  onQuickTrade: (assetId: string) => void;
}

export const AssetDetailDrawer: React.FC<AssetDetailDrawerProps> = ({
  holding,
  transactions,
  baseCurrency,
  onClose,
  onUpdatePrice,
  onQuickTrade,
}) => {
  const [priceInput, setPriceInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (holding) {
      setPriceInput(String(holding.asset.currentPrice));
    }
  }, [holding]);

  if (!holding) return null;

  const assetTxs = transactions.filter((t) => t.assetId === holding.asset.id);

  const handleSavePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(priceInput);
    if (!Number.isFinite(val) || val <= 0) return;
    setSaving(true);
    try {
      await onUpdatePrice(holding.asset.id, val);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-label={`${holding.asset.name} 持仓详情`}
        className="relative z-50 h-full w-full max-w-[520px] bg-[var(--bg-surface)] border-l border-[var(--border)] shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold text-[var(--text-primary)] truncate">
              {holding.asset.name}
            </h2>
            <p className="text-[13px] text-[var(--text-muted)] tnum mt-0.5">
              {holding.asset.symbol} · {MARKET_ZH[holding.asset.market]} ·{' '}
              {ASSET_CLASS_ZH[holding.asset.assetClass]} · {holding.asset.sector}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onQuickTrade(holding.asset.id)}
              className="btn-primary !py-1.5 !px-3"
            >
              <Plus size={15} />
              <span>记一笔</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭抽屉"
              className="btn-secondary !p-1.5"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-6">
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div>
                <div className="text-[13px] text-[var(--text-muted)]">最新市价</div>
                <div className="text-[24px] font-bold text-[var(--text-primary)] tnum">
                  {formatPrice(holding.asset.currentPrice, holding.asset.currency)}
                </div>
              </div>
              <div className="text-right tnum">
                <div className="text-[13px] text-[var(--text-muted)]">当日涨跌</div>
                <div className={`text-[15px] font-semibold ${pnlClass(holding.dailyPnlPct)}`}>
                  {formatSignedPct(holding.dailyPnlPct)} ({formatSignedMoney(holding.dailyPnlBase, baseCurrency, 0)})
                </div>
              </div>
            </div>

            <MiniPriceChart
              points={holding.recentPrices}
              avgCost={holding.avgCost}
              currency={holding.asset.currency}
            />
          </div>

          <form
            onSubmit={handleSavePrice}
            className="flex items-end gap-2.5 border-y border-[var(--border)] py-3.5"
          >
            <div className="flex-1">
              <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                手动校准市价 ({holding.asset.currency})
              </label>
              <input
                type="number"
                step="any"
                min="0.0001"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                className="field-input tnum"
              />
            </div>
            <button type="submit" disabled={saving} className="btn-secondary h-[36px]">
              {saving ? '更新中...' : '更新价格'}
            </button>
          </form>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 text-[14px] tnum">
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">持有份额</div>
              <div className="font-semibold text-[var(--text-primary)]">
                {formatShares(holding.shares)}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">当前市值 ({baseCurrency})</div>
              <div className="font-semibold text-[var(--text-primary)]">
                {formatMoney(holding.marketValueBase, baseCurrency)}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">摊薄成本价</div>
              <div className="font-semibold text-[var(--text-primary)]">
                {formatPrice(holding.avgCost, holding.asset.currency)}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">持仓占比 / 目标</div>
              <div className="font-semibold text-[var(--text-primary)]">
                {formatPct(holding.weightPct, 1)} / {formatPct(holding.targetWeightPct, 1)}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">浮动盈亏</div>
              <div className={`font-semibold ${pnlClass(holding.unrealizedPnlBase)}`}>
                {formatSignedMoney(holding.unrealizedPnlBase, baseCurrency)} ({formatSignedPct(holding.unrealizedPnlPct)})
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">累计总盈亏 (含分红/已实现)</div>
              <div className={`font-semibold ${pnlClass(holding.totalPnlBase)}`}>
                {formatSignedMoney(holding.totalPnlBase, baseCurrency)}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">已实现盈亏</div>
              <div className={`font-medium ${pnlClass(holding.realizedPnlBase)}`}>
                {formatSignedMoney(holding.realizedPnlBase, baseCurrency)}
              </div>
            </div>
            <div>
              <div className="text-[13px] text-[var(--text-muted)]">累计现金分红</div>
              <div className="font-medium text-[var(--accent)]">
                {formatMoney(holding.dividendsBase, baseCurrency)}
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)] mb-2.5">
              该标的交易流水 ({assetTxs.length})
            </h3>
            {assetTxs.length === 0 ? (
              <p className="text-[14px] text-[var(--text-muted)]">暂无交易流水</p>
            ) : (
              <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                {assetTxs.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-[14px] tnum">
                    <div>
                      <div className="font-medium text-[var(--text-primary)]">
                        {TX_TYPE_ZH[tx.type]} · {tx.date}
                      </div>
                      <div className="text-[13px] text-[var(--text-muted)]">
                        {tx.type === 'BUY' || tx.type === 'SELL'
                          ? `${formatShares(tx.shares)} 股 × ${formatPrice(tx.price, tx.currency)}`
                          : tx.note || '现金派息'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {formatMoney(tx.amount, tx.currency)}
                      </div>
                      {tx.fee > 0 && (
                        <div className="text-[13px] text-[var(--text-muted)]">
                          手续费 {formatMoney(tx.fee, tx.currency)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
