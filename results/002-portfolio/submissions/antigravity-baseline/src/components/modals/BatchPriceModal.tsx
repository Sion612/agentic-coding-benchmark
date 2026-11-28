import React, { useEffect, useState } from 'react';
import { Globe, Save } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { api } from '../../lib/api';
import { ModalShell } from '../ui/ModalShell';

export const BatchPriceModal: React.FC = () => {
  const { batchPriceOpen, setBatchPriceOpen, assets, refreshAll, toast } = usePortfolio();
  const [drafts, setDrafts] = useState<Record<string, { current: string; prev: string }>>({});
  const [syncingOnline, setSyncingOnline] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!batchPriceOpen) return;
    setSyncMessage(null);
    const next: Record<string, { current: string; prev: string }> = {};
    for (const a of assets) {
      next[a.id] = {
        current: String(a.current_price),
        prev: String(a.previous_close || a.current_price),
      };
    }
    setDrafts(next);
  }, [batchPriceOpen, assets]);

  const handleOnlineRefresh = async () => {
    setSyncingOnline(true);
    setSyncMessage(null);
    try {
      const report = await api.refreshLiveQuotes();
      setSyncMessage(report.message);
      await refreshAll();
      toast(report.message, report.offline ? 'info' : 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : '在线同步失败', 'error');
    } finally {
      setSyncingOnline(false);
    }
  };

  const handleSaveBatch = async () => {
    setSaving(true);
    try {
      const prices = Object.entries(drafts)
        .map(([id, val]) => ({
          id,
          current_price: Number(val.current),
          previous_close: Number(val.prev),
        }))
        .filter((p) => Number.isFinite(p.current_price) && p.current_price > 0);

      await api.batchUpdatePrices(prices);
      await refreshAll();
      toast('标的价格已批量更新');
      setBatchPriceOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : '更新失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={batchPriceOpen}
      onClose={() => setBatchPriceOpen(false)}
      title="更新标的实时行情 / 手动调价"
      subtitle="支持联网一键同步公开行情，亦可在完全离线环境中直接录入最新收盘价"
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            尝试从公开行情源拉取所有持仓的最新价与汇率（超时 4 秒自动降级离线模式）
          </div>
          <button
            type="button"
            onClick={handleOnlineRefresh}
            disabled={syncingOnline}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950"
          >
            <Globe className={`h-3.5 w-3.5 ${syncingOnline ? 'animate-spin' : ''}`} />
            {syncingOnline ? '正在同步行情...' : '在线一键同步行情'}
          </button>
        </div>

        {syncMessage && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-200">
            {syncMessage}
          </div>
        )}

        <div className="max-h-[48vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">标的</th>
                <th className="px-3.5 py-2.5 font-medium">币种</th>
                <th className="px-3.5 py-2.5 text-right font-medium">最新价格</th>
                <th className="px-3.5 py-2.5 text-right font-medium">昨收参考价</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {assets.map((a) => {
                const row = drafts[a.id] ?? { current: String(a.current_price), prev: String(a.previous_close) };
                return (
                  <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-3.5 py-2.5">
                      <div className="font-semibold text-slate-900 dark:text-white">{a.name}</div>
                      <div className="mono text-[11px] text-slate-400">{a.symbol}</div>
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-500 dark:text-slate-400">{a.currency}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={row.current}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [a.id]: { ...row, current: e.target.value },
                          }))
                        }
                        className="num w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={row.prev}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [a.id]: { ...row, prev: e.target.value },
                          }))
                        }
                        className="num w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right text-xs text-slate-600 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setBatchPriceOpen(false)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            关闭
          </button>
          <button
            type="button"
            onClick={handleSaveBatch}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? '保存中...' : '保存手动调价'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
