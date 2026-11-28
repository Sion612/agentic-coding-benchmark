import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { api } from '../../lib/api';
import { BENCHMARK_NAMES } from '../../lib/format';
import { ModalShell } from '../ui/ModalShell';
import type { BenchmarkCode } from '../../../shared/types';

const COLORS = ['#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#DC2626'];

export const PortfolioModal: React.FC = () => {
  const {
    portfolioModalTarget,
    setPortfolioModalTarget,
    portfolios,
    refreshAll,
    toast,
  } = usePortfolio();

  const isEditing = portfolioModalTarget && portfolioModalTarget !== 'NEW';
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [benchmark, setBenchmark] = useState<BenchmarkCode>('CSI300');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!portfolioModalTarget) return;
    if (portfolioModalTarget === 'NEW') {
      setName('');
      setDescription('');
      setColor(COLORS[portfolios.length % COLORS.length]);
      setBenchmark('CSI300');
    } else {
      setName(portfolioModalTarget.name);
      setDescription(portfolioModalTarget.description);
      setColor(portfolioModalTarget.color);
      setBenchmark(portfolioModalTarget.benchmark);
    }
  }, [portfolioModalTarget, portfolios.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast('账户名称不能为空', 'error');
      return;
    }
    setSaving(true);
    try {
      if (isEditing) {
        await api.updatePortfolio(portfolioModalTarget.id, {
          name: name.trim(),
          description: description.trim(),
          color,
          benchmark,
        });
        toast('账户设置已更新');
      } else {
        await api.createPortfolio({
          name: name.trim(),
          description: description.trim(),
          color,
          benchmark,
        });
        toast('已创建新投资账户');
      }
      await refreshAll();
      setPortfolioModalTarget(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : '操作失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!isEditing) return;
    if (!window.confirm(`确定要删除账户“${portfolioModalTarget.name}”及其全部交易记录吗？此操作不可撤销。`)) {
      return;
    }
    try {
      await api.deletePortfolio(portfolioModalTarget.id);
      await refreshAll();
      toast('已删除投资账户');
      setPortfolioModalTarget(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : '删除失败', 'error');
    }
  };

  return (
    <ModalShell
      open={Boolean(portfolioModalTarget)}
      onClose={() => setPortfolioModalTarget(null)}
      title={isEditing ? '编辑投资账户' : '新建投资账户'}
      subtitle="按券商、策略或币种隔离管理多个账户，并支持汇总查看"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            账户名称
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例如：美股长线账户 / A股红利策略"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            策略定位说明
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="简述账户资产范围或投资目标"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
              默认对比基准
            </label>
            <select
              value={benchmark}
              onChange={(e) => setBenchmark(e.target.value as BenchmarkCode)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {(Object.keys(BENCHMARK_NAMES) as BenchmarkCode[]).map((code) => (
                <option key={code} value={code}>
                  {BENCHMARK_NAMES[code]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              标识颜色
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              {COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-6 w-6 rounded-full transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {isEditing && portfolios.length > 1 ? (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              删除账户
            </button>
          ) : (
            <div />
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPortfolioModalTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950"
            >
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};
