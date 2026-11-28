import React, { useEffect, useState } from 'react';
import { Download, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { api } from '../lib/api';
import type { CostBasisMethod, Currency } from '../../shared/types';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettingsPatch,
    fxRates,
    portfolios,
    setPortfolioModalTarget,
    refreshAll,
    toast,
  } = usePortfolio();

  const [riskFree, setRiskFree] = useState(String(settings.riskFreeRate));
  const [driftThreshold, setDriftThreshold] = useState(String(settings.driftThreshold));
  const [fxDraft, setFxDraft] = useState<Record<string, string>>({});
  const [savingFx, setSavingFx] = useState(false);

  useEffect(() => {
    setRiskFree(String(settings.riskFreeRate));
    setDriftThreshold(String(settings.driftThreshold));
  }, [settings.riskFreeRate, settings.driftThreshold]);

  useEffect(() => {
    const map: Record<string, string> = {};
    for (const r of fxRates) {
      map[r.currency] = String(r.rate_to_cny);
    }
    setFxDraft(map);
  }, [fxRates]);

  const handleSaveFx = async () => {
    setSavingFx(true);
    try {
      const payload = Object.entries(fxDraft).map(([currency, val]) => ({
        currency: currency as Currency,
        rate_to_cny: currency === 'CNY' ? 1 : Number(val),
      }));
      await api.updateFxRates(payload);
      await refreshAll();
      toast('汇率设置已更新');
    } catch (err) {
      toast(err instanceof Error ? err.message : '汇率保存失败', 'error');
    } finally {
      setSavingFx(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const data = await api.exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `foliodesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast('完整 JSON 备份已导出');
    } catch (err) {
      toast(err instanceof Error ? err.message : '导出失败', 'error');
    }
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const payload = JSON.parse(String(reader.result ?? '{}'));
        if (!window.confirm('恢复备份将覆盖当前所有本地数据，是否确认继续？')) return;
        await api.restoreBackup(payload);
        await refreshAll();
        toast('备份数据恢复成功');
      } catch (err) {
        toast(err instanceof Error ? err.message : '无效的备份文件', 'error');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleResetDemo = async () => {
    if (!window.confirm('确定要恢复内置的多账户多币种演示数据集吗？当前记录将被替换。')) return;
    await api.resetDemo();
    await refreshAll();
    toast('已恢复演示数据');
  };

  const handleClearEmpty = async () => {
    if (!window.confirm('确定清空演示数据，初始化为仅有“我的主账户”的空白组合吗？')) return;
    await api.clearToEmpty();
    await refreshAll();
    toast('已切换为个人空白组合');
  };

  return (
    <div className="space-y-6">
      {/* Preferences */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            核算口径与界面偏好
          </h3>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <label className="mb-1.5 block font-medium text-slate-600 dark:text-slate-300">
                成本核算方法
              </label>
              <select
                value={settings.costBasisMethod}
                onChange={(e) =>
                  void updateSettingsPatch({ costBasisMethod: e.target.value as CostBasisMethod })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="WAC">加权平均成本 (WAC)</option>
                <option value="FIFO">先进先出 (FIFO)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-medium text-slate-600 dark:text-slate-300">
                展示本位币
              </label>
              <select
                value={settings.baseCurrency}
                onChange={(e) =>
                  void updateSettingsPatch({ baseCurrency: e.target.value as Currency })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="CNY">人民币 (CNY ¥)</option>
                <option value="USD">美元 (USD $)</option>
                <option value="HKD">港元 (HKD HK$)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-medium text-slate-600 dark:text-slate-300">
                涨跌配色习惯
              </label>
              <select
                value={settings.colorConvention}
                onChange={(e) =>
                  void updateSettingsPatch({ colorConvention: e.target.value as 'cn' | 'us' })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="cn">红涨绿跌（中国习惯）</option>
                <option value="us">绿涨红跌（国际习惯）</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-medium text-slate-600 dark:text-slate-300">
                界面主题
              </label>
              <select
                value={settings.theme}
                onChange={(e) =>
                  void updateSettingsPatch({ theme: e.target.value as 'light' | 'dark' })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="light">浅色专业版 (Warm Alabaster)</option>
                <option value="dark">深色终端版 (Slate Terminal)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block font-medium text-slate-600 dark:text-slate-300">
                无风险利率 (%) · 用于 Sharpe
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={riskFree}
                  onChange={(e) => setRiskFree(e.target.value)}
                  className="num w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  onClick={() =>
                    void updateSettingsPatch({ riskFreeRate: Number(riskFree) || 2.5 })
                  }
                  className="rounded-lg border border-slate-200 px-3 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  应用
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-medium text-slate-600 dark:text-slate-300">
                再平衡偏离提醒阈值 (%)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.5"
                  value={driftThreshold}
                  onChange={(e) => setDriftThreshold(e.target.value)}
                  className="num w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  onClick={() =>
                    void updateSettingsPatch({ driftThreshold: Number(driftThreshold) || 5 })
                  }
                  className="rounded-lg border border-slate-200 px-3 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  应用
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* FX Rates */}
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                多币种折算汇率（兑 CNY）
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                全系统市值与盈亏统一通过基准汇率交叉换算
              </p>
            </div>
            <button
              onClick={handleSaveFx}
              disabled={savingFx}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
            >
              <Save className="h-3.5 w-3.5" />
              保存汇率
            </button>
          </div>

          <div className="space-y-2.5">
            {fxRates.map((r) => (
              <div
                key={r.currency}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="font-semibold text-slate-800 dark:text-slate-200">
                  1 {r.currency} 兑 人民币 (CNY)
                </div>
                <input
                  type="number"
                  step="0.0001"
                  disabled={r.currency === 'CNY'}
                  value={fxDraft[r.currency] ?? r.rate_to_cny}
                  onChange={(e) =>
                    setFxDraft((prev) => ({ ...prev, [r.currency]: e.target.value }))
                  }
                  className="num w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right font-medium disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Account Management */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            投资账户管理 ({portfolios.length})
          </h3>
          <button
            onClick={() => setPortfolioModalTarget('NEW')}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950"
          >
            + 新建账户
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {portfolios.map((p) => (
            <div
              key={p.id}
              onClick={() => setPortfolioModalTarget(p)}
              className="cursor-pointer rounded-xl border border-slate-200/80 p-3.5 transition-colors hover:border-blue-400 dark:border-slate-800 dark:hover:border-sky-500"
            >
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="text-xs font-bold text-slate-900 dark:text-white">{p.name}</span>
              </div>
              <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {p.description || '点击编辑账户信息'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Backup & Local Storage */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          本地数据备份与重置
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          所有数据均存储在本地 SQLite 数据库文件（<code className="mono">data/foliodesk.db</code>），不上传任何云端服务器。
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={handleExportBackup}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
          >
            <Download className="h-3.5 w-3.5" />
            导出完整 JSON 备份
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <Upload className="h-3.5 w-3.5" />
            <span>从 JSON 备份恢复</span>
            <input type="file" accept=".json,application/json" onChange={handleRestoreBackup} className="hidden" />
          </label>

          <button
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            恢复多账户演示数据
          </button>

          <button
            onClick={handleClearEmpty}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空为个人空白组合
          </button>
        </div>
      </div>
    </div>
  );
};
