import React, { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import type { HoldingSnapshot, QuoteRefreshResult } from '@shared/types';
import { formatPrice } from '../lib/format';

interface QuoteUpdateModalProps {
  open: boolean;
  holdings: HoldingSnapshot[];
  onClose: () => void;
  onRefreshQuotes: (simulate: boolean) => Promise<QuoteRefreshResult>;
  onBatchManualSave: (updates: Array<{ assetId: string; price: number }>) => Promise<void>;
}

export const QuoteUpdateModal: React.FC<QuoteUpdateModalProps> = ({
  open,
  holdings,
  onClose,
  onRefreshQuotes,
  onBatchManualSave,
}) => {
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuoteRefreshResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const init: Record<string, string> = {};
    for (const h of holdings) {
      init[h.asset.id] = String(h.asset.currentPrice);
    }
    setPrices(init);
    setResult(null);
  }, [open, holdings]);

  if (!open) return null;

  const handleSync = async (simulate: boolean) => {
    setBusy(true);
    try {
      const res = await onRefreshQuotes(simulate);
      setResult(res);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const updates: Array<{ assetId: string; price: number }> = [];
    for (const h of holdings) {
      const val = Number(prices[h.asset.id]);
      if (Number.isFinite(val) && val > 0 && Math.abs(val - h.asset.currentPrice) > 1e-6) {
        updates.push({ assetId: h.asset.id, price: val });
      }
    }
    if (updates.length === 0) {
      onClose();
      return;
    }
    setBusy(true);
    try {
      await onBatchManualSave(updates);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-label="行情更新与价格校准"
        className="w-full max-w-[620px] rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <h2 className="section-heading">行情更新与市价校准</h2>
          <button type="button" onClick={onClose} aria-label="关闭" className="btn-secondary !p-1.5">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSync(false)}
              className="btn-primary"
            >
              <RefreshCw size={15} />
              <span>尝试同步在线行情</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSync(true)}
              className="btn-secondary"
            >
              <Sparkles size={15} />
              <span>模拟盘中行情波动 (离线演练)</span>
            </button>
          </div>

          {result && (
            <div
              className={`rounded-lg px-3.5 py-2.5 text-[13px] ${
                result.mode === 'offline'
                  ? 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-strong)]'
                  : 'bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
              }`}
            >
              {result.message}
            </div>
          )}

          <form onSubmit={handleSaveManual} className="flex flex-col gap-3">
            <div className="text-[14px] font-semibold text-[var(--text-primary)]">
              手动批量校准最新市价
            </div>
            <div className="border border-[var(--border)] rounded-lg overflow-hidden max-h-[300px] overflow-y-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[var(--bg-subtle)]">
                    <th className="table-header-cell">标的</th>
                    <th className="table-header-cell text-right">当前记录价</th>
                    <th className="table-header-cell text-right">新市价</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((h) => (
                    <tr key={h.asset.id}>
                      <td className="table-cell">
                        <div className="font-medium">{h.asset.name}</div>
                        <div className="text-[13px] text-[var(--text-muted)] tnum">
                          {h.asset.symbol} · {h.asset.currency}
                        </div>
                      </td>
                      <td className="table-cell text-right tnum text-[var(--text-muted)]">
                        {formatPrice(h.asset.currentPrice, h.asset.currency)}
                      </td>
                      <td className="table-cell text-right w-36">
                        <input
                          type="number"
                          step="any"
                          min="0.0001"
                          value={prices[h.asset.id] ?? ''}
                          onChange={(e) =>
                            setPrices((prev) => ({ ...prev, [h.asset.id]: e.target.value }))
                          }
                          className="field-input text-right tnum"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button type="button" onClick={onClose} className="btn-secondary">
                关闭
              </button>
              <button type="submit" disabled={busy} className="btn-primary">
                保存手动价格
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
