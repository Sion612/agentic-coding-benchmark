import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  Asset,
  AssetClass,
  Currency,
  Market,
  Transaction,
  TransactionType,
} from '@shared/types';
import type { CreateTxPayload } from '../lib/api';
import { ASSET_CLASS_ZH, TX_TYPE_ZH, formatMoney } from '../lib/format';

interface TransactionModalProps {
  open: boolean;
  assets: Asset[];
  editingTx: Transaction | null;
  defaultAssetId?: string | null;
  defaultCurrency: Currency;
  onClose: () => void;
  onSubmit: (payload: CreateTxPayload, txId?: string) => Promise<void>;
}

const TX_TYPES: TransactionType[] = ['BUY', 'SELL', 'DIVIDEND', 'DEPOSIT', 'WITHDRAW'];
const ASSET_CLASSES: AssetClass[] = ['EQUITY', 'ETF', 'BOND', 'GOLD', 'ALTERNATIVE'];
const MARKETS: Market[] = ['CN', 'US', 'HK', 'GLOBAL'];
const CURRENCIES: Currency[] = ['CNY', 'USD', 'HKD'];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  assets,
  editingTx,
  defaultAssetId,
  defaultCurrency,
  onClose,
  onSubmit,
}) => {
  const [type, setType] = useState<TransactionType>('BUY');
  const [date, setDate] = useState('2026-11-27');
  const [assetMode, setAssetMode] = useState<'existing' | 'new'>('existing');
  const [assetId, setAssetId] = useState<string>('');
  const [newSymbol, setNewSymbol] = useState('');
  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState<AssetClass>('EQUITY');
  const [newSector, setNewSector] = useState('');
  const [newMarket, setNewMarket] = useState<Market>('CN');
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [shares, setShares] = useState('100');
  const [price, setPrice] = useState('');
  const [amount, setAmount] = useState('');
  const [fee, setFee] = useState('0');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingTx) {
      setType(editingTx.type);
      setDate(editingTx.date);
      setAssetMode('existing');
      setAssetId(editingTx.assetId ?? assets[0]?.id ?? '');
      setCurrency(editingTx.currency);
      setShares(String(editingTx.shares || ''));
      setPrice(String(editingTx.price || ''));
      setAmount(String(editingTx.amount || ''));
      setFee(String(editingTx.fee || '0'));
      setNote(editingTx.note || '');
    } else {
      const targetId = defaultAssetId ?? assets[0]?.id ?? '';
      const targetAsset = assets.find((a) => a.id === targetId);
      setType('BUY');
      setDate('2026-11-27');
      setAssetMode(assets.length > 0 ? 'existing' : 'new');
      setAssetId(targetId);
      setNewSymbol('');
      setNewName('');
      setNewClass('EQUITY');
      setNewSector('');
      setNewMarket('CN');
      setCurrency(targetAsset?.currency ?? defaultCurrency);
      setShares('100');
      setPrice(targetAsset ? String(targetAsset.currentPrice) : '');
      setAmount('');
      setFee('5');
      setNote('');
    }
  }, [open, editingTx, defaultAssetId, assets, defaultCurrency]);

  if (!open) return null;

  const needsAsset = type === 'BUY' || type === 'SELL' || type === 'DIVIDEND';
  const isTrade = type === 'BUY' || type === 'SELL';

  const handleSelectExistingAsset = (id: string) => {
    setAssetId(id);
    const a = assets.find((item) => item.id === id);
    if (a) {
      setCurrency(a.currency);
      if (isTrade && !editingTx) {
        setPrice(String(a.currentPrice));
      }
    }
  };

  const numShares = Number(shares) || 0;
  const numPrice = Number(price) || 0;
  const numFee = Number(fee) || 0;
  const computedTotal = isTrade ? numShares * numPrice : Number(amount) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const payload: CreateTxPayload = {
        type,
        date,
        currency,
        fee: numFee,
        note,
      };

      if (needsAsset) {
        if (assetMode === 'new' && !editingTx) {
          payload.newAsset = {
            symbol: newSymbol.trim().toUpperCase(),
            name: newName.trim(),
            assetClass: newClass,
            sector: newSector.trim() || '自选',
            market: newMarket,
            currency,
            currentPrice: isTrade && numPrice > 0 ? numPrice : undefined,
          };
        } else {
          payload.assetId = assetId;
        }
      }

      if (isTrade) {
        payload.shares = numShares;
        payload.price = numPrice;
        payload.amount = numShares * numPrice;
      } else {
        payload.amount = Number(amount) || 0;
      }

      setSubmitting(true);
      await onSubmit(payload, editingTx?.id);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-label={editingTx ? '编辑交易记录' : '新增交易记录'}
        className="w-full max-w-[540px] rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <h2 className="section-heading">
            {editingTx ? '编辑交易记录' : '记录新交易 / 资金流水'}
          </h2>
          <button type="button" onClick={onClose} aria-label="关闭弹窗" className="btn-secondary !p-1.5">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 max-h-[82vh] overflow-y-auto">
          <div>
            <label className="block text-[13px] text-[var(--text-muted)] mb-1.5">
              交易类型
            </label>
            <div className="segmented w-full grid grid-cols-5">
              {TX_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  data-active={type === t}
                  onClick={() => setType(t)}
                  className="segmented-item text-center"
                >
                  {TX_TYPE_ZH[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                交易日期
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="field-input tnum"
              />
            </div>
            <div>
              <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                结算币种
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="field-input"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {needsAsset && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 p-3.5 flex flex-col gap-3">
              {!editingTx && (
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                    选择标的
                  </span>
                  <div className="segmented">
                    <button
                      type="button"
                      data-active={assetMode === 'existing'}
                      onClick={() => setAssetMode('existing')}
                      className="segmented-item"
                    >
                      已有标的
                    </button>
                    <button
                      type="button"
                      data-active={assetMode === 'new'}
                      onClick={() => setAssetMode('new')}
                      className="segmented-item"
                    >
                      新建标的
                    </button>
                  </div>
                </div>
              )}

              {assetMode === 'existing' || editingTx ? (
                <select
                  value={assetId}
                  onChange={(e) => handleSelectExistingAsset(e.target.value)}
                  className="field-input"
                  required
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.symbol} · {a.currency})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="代码，如 AAPL / 600036.SH"
                    value={newSymbol}
                    onChange={(e) => setNewSymbol(e.target.value)}
                    className="field-input"
                  />
                  <input
                    type="text"
                    required
                    placeholder="名称，如 苹果 / 招商银行"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="field-input"
                  />
                  <select
                    value={newClass}
                    onChange={(e) => setNewClass(e.target.value as AssetClass)}
                    className="field-input"
                  >
                    {ASSET_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {ASSET_CLASS_ZH[c]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newMarket}
                    onChange={(e) => setNewMarket(e.target.value as Market)}
                    className="field-input"
                  >
                    {MARKETS.map((m) => (
                      <option key={m} value={m}>
                        {m} 市场
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="所属板块，如 科技消费"
                    value={newSector}
                    onChange={(e) => setNewSector(e.target.value)}
                    className="field-input col-span-2"
                  />
                </div>
              )}
            </div>
          )}

          {isTrade ? (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                  成交数量
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  required
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                  className="field-input tnum"
                />
              </div>
              <div>
                <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                  成交单价
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="field-input tnum"
                />
              </div>
              <div>
                <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                  手续费
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="field-input tnum"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                  {type === 'DIVIDEND' ? '分红总额' : '资金金额'}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="field-input tnum"
                />
              </div>
              <div>
                <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                  税费 / 手续费
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="field-input tnum"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[13px] text-[var(--text-muted)] mb-1">
              备注说明
            </label>
            <input
              type="text"
              placeholder="可选：记录交易逻辑或调仓原因"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="field-input"
            />
          </div>

          <div className="flex items-center justify-between rounded-lg bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[14px] tnum">
            <span className="text-[var(--text-secondary)]">
              {type === 'BUY'
                ? '预计资金支出 (含费)'
                : type === 'SELL'
                ? '预计资金回笼 (扣费)'
                : '净现金变动'}
            </span>
            <span className="font-bold text-[var(--text-primary)]">
              {formatMoney(
                type === 'BUY'
                  ? computedTotal + numFee
                  : Math.max(0, computedTotal - numFee),
                currency
              )}
            </span>
          </div>

          {error && (
            <div className="rounded-lg border border-[var(--up)] bg-[var(--up-soft)] px-3 py-2 text-[13px] text-[var(--up)]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? '保存中...' : editingTx ? '保存修改' : '确认记录'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
