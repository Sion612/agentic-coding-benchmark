import React, { useEffect, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type {
  AppSettings,
  BackupPayload,
  ColorConvention,
  Currency,
  Portfolio,
  ThemeMode,
} from '@shared/types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  portfolios: Portfolio[];
  activePortfolio: Portfolio;
  onClose: () => void;
  onSaveSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onCreatePortfolio: (input: { name: string; description: string; baseCurrency: Currency }) => Promise<void>;
  onRenamePortfolio: (id: string, name: string) => Promise<void>;
  onDeletePortfolio: (id: string) => Promise<void>;
  onExportBackup: () => Promise<void>;
  onRestoreBackup: (payload: BackupPayload) => Promise<void>;
  onExportHoldingsCsv: () => void;
  onExportTransactionsCsv: () => void;
  onResetDemo: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  portfolios,
  activePortfolio,
  onClose,
  onSaveSettings,
  onCreatePortfolio,
  onRenamePortfolio,
  onDeletePortfolio,
  onExportBackup,
  onRestoreBackup,
  onExportHoldingsCsv,
  onExportTransactionsCsv,
  onResetDemo,
}) => {
  const [tab, setTab] = useState<'prefs' | 'portfolios' | 'backup'>('prefs');
  const [baseCurrency, setBaseCurrency] = useState<Currency>(settings.baseCurrency);
  const [colorConvention, setColorConvention] = useState<ColorConvention>(settings.colorConvention);
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);
  const [riskFreePct, setRiskFreePct] = useState(String((settings.riskFreeRate * 100).toFixed(2)));
  const [usdRate, setUsdRate] = useState(String(settings.fxRates.USD));
  const [hkdRate, setHkdRate] = useState(String(settings.fxRates.HKD));

  const [newPfName, setNewPfName] = useState('');
  const [newPfDesc, setNewPfDesc] = useState('');
  const [renameVal, setRenameVal] = useState(activePortfolio.name);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBaseCurrency(settings.baseCurrency);
    setColorConvention(settings.colorConvention);
    setTheme(settings.theme);
    setRiskFreePct(String((settings.riskFreeRate * 100).toFixed(2)));
    setUsdRate(String(settings.fxRates.USD));
    setHkdRate(String(settings.fxRates.HKD));
    setRenameVal(activePortfolio.name);
    setNotice('');
  }, [open, settings, activePortfolio]);

  if (!open) return null;

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      await onSaveSettings({
        baseCurrency,
        colorConvention,
        theme,
        riskFreeRate: Math.max(0, Math.min(20, Number(riskFreePct) || 2.5)) / 100,
        fxRates: {
          CNY: 1,
          USD: Math.max(0.1, Number(usdRate) || 7.24),
          HKD: Math.max(0.1, Number(hkdRate) || 0.93),
        },
      });
      setNotice('系统偏好与汇率设置已保存');
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPfName.trim()) return;
    setBusy(true);
    setNotice('');
    try {
      await onCreatePortfolio({
        name: newPfName.trim(),
        description: newPfDesc.trim(),
        baseCurrency,
      });
      setNewPfName('');
      setNewPfDesc('');
      setNotice('已创建并切换至新投资组合');
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(true);
      setNotice('');
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as BackupPayload;
        await onRestoreBackup(parsed);
        setNotice('已完成全量数据恢复');
      } catch (err) {
        setNotice((err as Error).message);
      } finally {
        setBusy(false);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-label="系统设置与数据管理"
        className="w-full max-w-[600px] rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <h2 className="section-heading">系统设置与数据管理</h2>
          <button type="button" onClick={onClose} aria-label="关闭" className="btn-secondary !p-1.5">
            <X size={18} />
          </button>
        </div>

        <div className="border-b border-[var(--border)] px-6 py-2.5 flex items-center gap-2">
          <div className="segmented">
            <button
              type="button"
              data-active={tab === 'prefs'}
              onClick={() => setTab('prefs')}
              className="segmented-item"
            >
              偏好与汇率
            </button>
            <button
              type="button"
              data-active={tab === 'portfolios'}
              onClick={() => setTab('portfolios')}
              className="segmented-item"
            >
              组合管理
            </button>
            <button
              type="button"
              data-active={tab === 'backup'}
              onClick={() => setTab('backup')}
              className="segmented-item"
            >
              导出与备份
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex flex-col gap-5">
          {tab === 'prefs' && (
            <form onSubmit={handleSavePrefs} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] text-[var(--text-muted)] mb-1.5">
                    默认折算币种
                  </label>
                  <div className="segmented w-full grid grid-cols-3">
                    {(['CNY', 'USD', 'HKD'] as Currency[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        data-active={baseCurrency === c}
                        onClick={() => setBaseCurrency(c)}
                        className="segmented-item tnum text-center"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] text-[var(--text-muted)] mb-1.5">
                    涨跌配色习惯
                  </label>
                  <div className="segmented w-full grid grid-cols-2">
                    <button
                      type="button"
                      data-active={colorConvention === 'cn'}
                      onClick={() => setColorConvention('cn')}
                      className="segmented-item text-center"
                    >
                      红涨绿跌
                    </button>
                    <button
                      type="button"
                      data-active={colorConvention === 'intl'}
                      onClick={() => setColorConvention('intl')}
                      className="segmented-item text-center"
                    >
                      绿涨红跌
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] text-[var(--text-muted)] mb-1.5">
                    界面主题
                  </label>
                  <div className="segmented w-full grid grid-cols-2">
                    <button
                      type="button"
                      data-active={theme === 'light'}
                      onClick={() => setTheme('light')}
                      className="segmented-item text-center"
                    >
                      浅色石纹
                    </button>
                    <button
                      type="button"
                      data-active={theme === 'dark'}
                      onClick={() => setTheme('dark')}
                      className="segmented-item text-center"
                    >
                      深色夜览
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                    无风险利率 (% 年化，用于夏普比率)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="20"
                    value={riskFreePct}
                    onChange={(e) => setRiskFreePct(e.target.value)}
                    className="field-input tnum"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
                <div>
                  <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                    美元汇率 (1 USD = ? CNY)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.1"
                    value={usdRate}
                    onChange={(e) => setUsdRate(e.target.value)}
                    className="field-input tnum"
                  />
                </div>
                <div>
                  <label className="block text-[13px] text-[var(--text-muted)] mb-1">
                    港币汇率 (1 HKD = ? CNY)
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.1"
                    value={hkdRate}
                    onChange={(e) => setHkdRate(e.target.value)}
                    className="field-input tnum"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button type="submit" disabled={busy} className="btn-primary">
                  保存偏好与汇率
                </button>
              </div>
            </form>
          )}

          {tab === 'portfolios' && (
            <div className="flex flex-col gap-5">
              <div className="border-b border-[var(--border)] pb-4">
                <div className="text-[14px] font-semibold text-[var(--text-primary)] mb-2">
                  当前组合操作
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={renameVal}
                    onChange={(e) => setRenameVal(e.target.value)}
                    className="field-input"
                  />
                  <button
                    type="button"
                    disabled={busy || !renameVal.trim()}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onRenamePortfolio(activePortfolio.id, renameVal.trim());
                        setNotice('组合名称已更新');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="btn-secondary shrink-0"
                  >
                    重命名
                  </button>
                  {portfolios.length > 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await onDeletePortfolio(activePortfolio.id);
                          setNotice('已删除该组合');
                        } catch (err) {
                          setNotice((err as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="btn-secondary !text-[var(--up)] shrink-0"
                    >
                      <Trash2 size={15} />
                      <span>删除</span>
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={handleCreatePf} className="flex flex-col gap-3">
                <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                  新建独立投资组合
                </div>
                <input
                  type="text"
                  required
                  placeholder="组合名称，例如：美股科技定投账户"
                  value={newPfName}
                  onChange={(e) => setNewPfName(e.target.value)}
                  className="field-input"
                />
                <input
                  type="text"
                  placeholder="组合目标与说明（可选）"
                  value={newPfDesc}
                  onChange={(e) => setNewPfDesc(e.target.value)}
                  className="field-input"
                />
                <div className="flex justify-end">
                  <button type="submit" disabled={busy} className="btn-primary">
                    创建新组合
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'backup' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button type="button" onClick={onExportHoldingsCsv} className="btn-secondary justify-start">
                  <Download size={15} />
                  <span>导出当前持仓表 (CSV)</span>
                </button>
                <button type="button" onClick={onExportTransactionsCsv} className="btn-secondary justify-start">
                  <Download size={15} />
                  <span>导出交易流水 (CSV)</span>
                </button>
                <button type="button" onClick={onExportBackup} className="btn-secondary justify-start">
                  <Download size={15} />
                  <span>导出全库备份 (JSON)</span>
                </button>
                <label className="btn-secondary justify-start cursor-pointer">
                  <Upload size={15} />
                  <span>从 JSON 备份恢复</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleRestoreFile}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="border-t border-[var(--border)] pt-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                    重置为内置演示数据
                  </div>
                  <div className="text-[13px] text-[var(--text-muted)]">
                    将恢复「核心全球配置组合」与「稳健红利组合」初始数据。
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await onResetDemo();
                      setNotice('已重置为默认演示组合');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="btn-secondary shrink-0"
                >
                  <RotateCcw size={15} />
                  <span>重置演示数据</span>
                </button>
              </div>
            </div>
          )}

          {notice && (
            <div className="rounded-lg bg-[var(--accent-soft)] px-3.5 py-2 text-[13px] font-medium text-[var(--accent)]">
              {notice}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
