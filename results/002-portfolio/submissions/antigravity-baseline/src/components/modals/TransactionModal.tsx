import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { api } from '../../lib/api';
import { ASSET_CLASS_NAMES, MARKET_NAMES, TX_TYPE_NAMES } from '../../lib/format';
import { ModalShell } from '../ui/ModalShell';
import type { AssetClass, Currency, Market, TransactionType } from '../../../shared/types';

const TX_TYPES: TransactionType[] = ['BUY', 'SELL', 'DIVIDEND', 'DEPOSIT', 'WITHDRAW', 'FEE', 'SPLIT'];
const CURRENCIES: Currency[] = ['CNY', 'USD', 'HKD', 'EUR', 'JPY'];

export const TransactionModal: React.FC = () => {
  const {
    txModalOpen,
    txModalPrefill,
    closeTxModal,
    portfolios,
    assets,
    portfolioId,
    refreshAll,
    toast,
  } = usePortfolio();

  const editingTx = txModalPrefill?.transaction;
  const today = new Date().toISOString().slice(0, 10);

  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string>('');
  const [type, setType] = useState<TransactionType>('BUY');
  const [assetId, setAssetId] = useState<string>('');
  const [tradeDate, setTradeDate] = useState<string>(today);
  const [quantity, setQuantity] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [fee, setFee] = useState<string>('0');
  const [currency, setCurrency] = useState<Currency>('CNY');
  const [affectsCash, setAffectsCash] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Quick inline new asset creation
  const [creatingAsset, setCreatingAsset] = useState(false);
  const [newSymbol, setNewSymbol] = useState('');
  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState<AssetClass>('EQUITY');
  const [newMarket, setNewMarket] = useState<Market>('CN');
  const [newSector, setNewSector] = useState('其他');

  useEffect(() => {
    if (!txModalOpen) return;
    setCreatingAsset(false);
    if (editingTx) {
      setSelectedPortfolioId(editingTx.portfolio_id);
      setType(editingTx.type);
      setAssetId(editingTx.asset_id ?? '');
      setTradeDate(editingTx.trade_date);
      setQuantity(String(editingTx.quantity));
      setPrice(String(editingTx.price));
      setFee(String(editingTx.fee));
      setCurrency(editingTx.currency);
      setAffectsCash(editingTx.affects_cash === 1);
      setNotes(editingTx.notes);
    } else {
      const defPid =
        txModalPrefill?.portfolio_id ||
        (portfolioId !== 'ALL' ? portfolioId : portfolios[0]?.id ?? '');
      setSelectedPortfolioId(defPid);
      setType(txModalPrefill?.type ?? 'BUY');

      const matchedAsset = txModalPrefill?.asset_id
        ? assets.find((a) => a.id === txModalPrefill.asset_id)
        : txModalPrefill?.symbol
          ? assets.find((a) => a.symbol.toUpperCase() === txModalPrefill.symbol?.toUpperCase())
          : undefined;

      if (matchedAsset) {
        setAssetId(matchedAsset.id);
        setCurrency(matchedAsset.currency);
        setPrice(String(txModalPrefill?.price ?? matchedAsset.current_price ?? ''));
      } else if (txModalPrefill?.symbol) {
        setCreatingAsset(true);
        setNewSymbol(txModalPrefill.symbol);
        setNewName(txModalPrefill.name ?? txModalPrefill.symbol);
        setCurrency(txModalPrefill.currency ?? 'USD');
        setPrice(String(txModalPrefill.price ?? ''));
        setAssetId('');
      } else {
        const firstAsset = assets[0];
        setAssetId(firstAsset?.id ?? '');
        setCurrency(txModalPrefill?.currency ?? firstAsset?.currency ?? 'CNY');
        setPrice(firstAsset ? String(firstAsset.current_price) : '');
      }

      setTradeDate(today);
      setQuantity('');
      setFee('0');
      setAffectsCash(true);
      setNotes('');
    }
  }, [txModalOpen, editingTx, txModalPrefill, portfolioId, portfolios, assets, today]);

  const needsAsset = type === 'BUY' || type === 'SELL' || type === 'SPLIT' || type === 'DIVIDEND';
  const isCashFlow = type === 'DEPOSIT' || type === 'WITHDRAW';

  const handleAssetChange = (id: string) => {
    setAssetId(id);
    const a = assets.find((item) => item.id === id);
    if (a) {
      setCurrency(a.currency);
      if (type === 'BUY' || type === 'SELL') {
        setPrice(String(a.current_price));
      }
    }
  };

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (nextType === 'DEPOSIT' || nextType === 'WITHDRAW') {
      setPrice('1');
      setAffectsCash(true);
    } else if (nextType === 'DIVIDEND') {
      setQuantity('1');
      setPrice('');
    } else if (nextType === 'SPLIT') {
      setPrice('0');
      setFee('0');
      setAffectsCash(false);
    } else if (nextType === 'FEE') {
      setQuantity('1');
      setPrice('');
    } else if (assetId) {
      const a = assets.find((item) => item.id === assetId);
      if (a) setPrice(String(a.current_price));
    }
  };

  const estimatedTotal = useMemo(() => {
    const q = Number(quantity) || 0;
    const p = Number(price) || 0;
    const f = Number(fee) || 0;
    if (type === 'BUY') return q * p + f;
    if (type === 'SELL') return Math.max(0, q * p - f);
    if (type === 'DIVIDEND') return Math.max(0, q * p - f);
    if (type === 'DEPOSIT' || type === 'WITHDRAW') return q * (p || 1);
    if (type === 'FEE') return f > 0 ? f : q * p;
    return 0;
  }, [type, quantity, price, fee]);

  const handleCreateInlineAsset = async () => {
    if (!newSymbol.trim() || !newName.trim()) {
      toast('请填写标的代码和名称', 'error');
      return;
    }
    try {
      const created = await api.createAsset({
        symbol: newSymbol.trim().toUpperCase(),
        name: newName.trim(),
        asset_class: newClass,
        market: newMarket,
        currency,
        sector: newSector.trim() || '其他',
        current_price: Number(price) || 0,
      });
      await refreshAll();
      setAssetId(created.id);
      setCreatingAsset(false);
      toast(`已创建标的 ${created.symbol}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : '创建标的失败', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPortfolioId) {
      toast('请选择投资账户', 'error');
      return;
    }
    if ((type === 'BUY' || type === 'SELL' || type === 'SPLIT') && !assetId) {
      toast('请选择或新建关联标的', 'error');
      return;
    }

    const qtyNum = Number(quantity);
    const pxNum = Number(price || (isCashFlow ? '1' : '0'));
    const feeNum = Number(fee || '0');

    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      toast('请输入大于 0 的数量或金额', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        portfolio_id: selectedPortfolioId,
        asset_id: needsAsset && assetId ? assetId : null,
        type,
        trade_date: tradeDate,
        quantity: qtyNum,
        price: type === 'SPLIT' ? 0 : pxNum,
        fee: type === 'FEE' && feeNum === 0 ? qtyNum * pxNum : feeNum,
        currency,
        affects_cash: affectsCash ? 1 : 0,
        notes: notes.trim(),
      };

      if (editingTx) {
        await api.updateTransaction(editingTx.id, payload);
        toast('交易记录已更新');
      } else {
        await api.createTransaction(payload);
        toast('交易记录已保存');
      }
      await refreshAll();
      closeTxModal();
    } catch (err) {
      toast(err instanceof Error ? err.message : '保存失败', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      open={txModalOpen}
      onClose={closeTxModal}
      title={editingTx ? '编辑交易记录' : '记录新交易 / 资金流水'}
      subtitle="支持股票、ETF、基金、债券、商品与加密资产的多币种精确记账"
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Transaction Type Pills */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            流水类型
          </label>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
            {TX_TYPES.map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => handleTypeChange(t)}
                className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                  type === t
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {TX_TYPE_NAMES[t]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Account */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              所属投资账户
            </label>
            <select
              value={selectedPortfolioId}
              onChange={(e) => setSelectedPortfolioId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {portfolios.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Trade Date */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              交易日期
            </label>
            <input
              type="date"
              value={tradeDate}
              onChange={(e) => setTradeDate(e.target.value)}
              required
              className="num w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {/* Asset Selection or Quick Create */}
        {needsAsset && (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-200">
                关联投资标的 {type === 'DIVIDEND' ? '（可选）' : ''}
              </label>
              <button
                type="button"
                onClick={() => setCreatingAsset(!creatingAsset)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-sky-400"
              >
                <Plus className="h-3.5 w-3.5" />
                {creatingAsset ? '返回选择已有标的' : '新建标的代码'}
              </button>
            </div>

            {!creatingAsset ? (
              <select
                value={assetId}
                onChange={(e) => handleAssetChange(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {type === 'DIVIDEND' && <option value="">-- 不关联特定标的 --</option>}
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.symbol} · {a.name} ({a.currency})
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-3 rounded-lg border border-blue-200 bg-white p-3 dark:border-sky-900 dark:bg-slate-900">
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    placeholder="代码，如 600036.SS / TSM"
                    value={newSymbol}
                    onChange={(e) => setNewSymbol(e.target.value)}
                    className="mono rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <input
                    placeholder="名称，如 招商银行 / 台积电"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <select
                    value={newClass}
                    onChange={(e) => setNewClass(e.target.value as AssetClass)}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {(Object.keys(ASSET_CLASS_NAMES) as AssetClass[])
                      .filter((c) => c !== 'CASH')
                      .map((c) => (
                        <option key={c} value={c}>
                          {ASSET_CLASS_NAMES[c]}
                        </option>
                      ))}
                  </select>
                  <select
                    value={newMarket}
                    onChange={(e) => setNewMarket(e.target.value as Market)}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {(Object.keys(MARKET_NAMES) as Market[]).map((m) => (
                      <option key={m} value={m}>
                        {MARKET_NAMES[m]}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="行业板块"
                    value={newSector}
                    onChange={(e) => setNewSector(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCreateInlineAsset}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
                  >
                    确认并选用该标的
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Numeric Fields */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {isCashFlow
                ? '发生金额'
                : type === 'SPLIT'
                  ? '拆股比例 (如 10)'
                  : type === 'DIVIDEND'
                    ? '份数 (默认 1)'
                    : '数量/股数'}
            </label>
            <input
              type="number"
              step="any"
              min="0"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="0"
              className="num w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {!isCashFlow && type !== 'SPLIT' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {type === 'DIVIDEND' ? '每股/总分红金额' : type === 'FEE' ? '费用金额' : '成交单价'}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="num w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}

          {type !== 'SPLIT' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                手续费/税费
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="num w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              结算币种
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cash Account Link & Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
          {type !== 'SPLIT' && !isCashFlow ? (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={affectsCash}
                onChange={(e) => setAffectsCash(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span>联动账户现金余额（自动扣减/增加 {currency} 现金）</span>
            </label>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {type === 'SPLIT'
                ? '拆股将按比例放大持股数量并摊薄单位成本，不产生盈亏。'
                : '资金划转将同步更新对应币种现金余额。'}
            </span>
          )}

          {type !== 'SPLIT' && (
            <div className="text-right text-xs">
              <span className="text-slate-500 dark:text-slate-400">预计净额：</span>
              <span className="num font-semibold text-slate-900 dark:text-white">
                {estimatedTotal.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} {currency}
              </span>
            </div>
          )}
        </div>

        {/* Notes */}
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            交易备注
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="例如：财报后回调加仓、季度股息、止盈减持..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={closeTxModal}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            {submitting ? '保存中...' : editingTx ? '更新记录' : '确认记账'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
