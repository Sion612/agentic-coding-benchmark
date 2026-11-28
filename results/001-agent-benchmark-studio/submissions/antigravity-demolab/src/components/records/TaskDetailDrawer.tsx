import { useEffect } from 'react';
import { GitCompareArrows, Pencil, Trash2, X } from 'lucide-react';
import { computeRelativeBenchmark } from '../../lib/analytics';
import type { BenchmarkRecord } from '../../types/benchmark';
import { AgentIndicator } from '../shared/AgentIndicator';
import { StatusBadge } from '../shared/StatusBadge';

interface TaskDetailDrawerProps {
  record: BenchmarkRecord | null;
  allRecords: BenchmarkRecord[];
  onClose: () => void;
  onEdit: (record: BenchmarkRecord) => void;
  onDelete: (record: BenchmarkRecord) => void;
  onCompareAgent: (agentName: string) => void;
}

export function TaskDetailDrawer({
  record,
  allRecords,
  onClose,
  onEdit,
  onDelete,
  onCompareAgent,
}: TaskDetailDrawerProps) {
  useEffect(() => {
    if (!record) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [record, onClose]);

  if (!record) return null;

  const relative = computeRelativeBenchmark(record, allRecords);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-task-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[var(--text-secondary)]">
              <AgentIndicator agentName={record.agentName} bold />
              <span>· {record.model}</span>
              <span>· {record.taskType}</span>
              <span>· {record.evaluatedAt}</span>
            </div>
            <h2
              id="drawer-task-title"
              className="mt-2 text-[20px] font-bold leading-snug text-[var(--text-primary)]"
            >
              {record.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭详情抽屉"
            className="focus-ring ui-transition shrink-0 rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {record.isSimulated && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-[13px] text-[var(--text-secondary)]">
              此条为内置「模拟数据」示例记录，用于展示初始评测分布；您可以随时编辑或删除它。
            </div>
          )}

          {/* Key Metric Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
            <div className="p-3.5">
              <div className="text-[13px] text-[var(--text-secondary)]">验收状态</div>
              <div className="mt-1.5">
                <StatusBadge status={record.status} />
              </div>
            </div>
            <div className="p-3.5 border-l sm:border-l-0 border-[var(--border-subtle)]">
              <div className="text-[13px] text-[var(--text-secondary)]">质量评分</div>
              <div className="mt-1 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {record.qualityScore} <span className="text-[13px] font-normal text-[var(--text-muted)]">/ 100</span>
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-[13px] text-[var(--text-secondary)]">耗时</div>
              <div className="mt-1 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {record.durationMinutes} <span className="text-[13px] font-normal text-[var(--text-muted)]">分钟</span>
              </div>
            </div>
            <div className="p-3.5 border-l sm:border-l-0 border-[var(--border-subtle)]">
              <div className="text-[13px] text-[var(--text-secondary)]">人工干预</div>
              <div className="mt-1 text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {record.interventions} <span className="text-[13px] font-normal text-[var(--text-muted)]">次</span>
              </div>
            </div>
          </div>

          {/* Relative benchmark */}
          <div className="rounded-lg bg-[var(--bg-canvas)] px-4 py-3 text-[13px] text-[var(--text-secondary)] tabular-nums">
            对比同类型「{record.taskType}」任务均值（共 {relative.sameTypeCount} 条，均分 {relative.typeAvgScore} 分、平均耗时 {relative.typeAvgDuration} 分钟）：
            评分{' '}
            <strong
              className={
                relative.scoreDelta >= 0 ? 'text-[#0F766E]' : 'text-[#B91C1C]'
              }
            >
              {relative.scoreDelta >= 0 ? `+${relative.scoreDelta}` : relative.scoreDelta} 分
            </strong>
            ，耗时{' '}
            <strong
              className={
                relative.durationDelta <= 0 ? 'text-[#0F766E]' : 'text-[#B45309]'
              }
            >
              {relative.durationDelta > 0
                ? `+${relative.durationDelta}`
                : relative.durationDelta}{' '}
              分钟
            </strong>
            。
          </div>

          {/* Detail Sections */}
          <div className="space-y-4">
            {record.techStack && (
              <div>
                <h3 className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  涉及技术栈
                </h3>
                <p className="mt-1 text-[14px] text-[var(--text-primary)]">
                  {record.techStack}
                </p>
              </div>
            )}

            <div>
              <h3 className="text-[13px] font-semibold text-[var(--text-secondary)]">
                任务描述与完成情况
              </h3>
              <p className="mt-1 text-[14px] leading-6 text-[var(--text-primary)]">
                {record.summary || '未填写任务说明。'}
              </p>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4">
              <h3 className="text-[13px] font-semibold text-[var(--text-secondary)]">
                人工干预记录
              </h3>
              <p className="mt-1 text-[14px] leading-6 text-[var(--text-primary)]">
                {record.interventionNotes || '未记录具体人工干预备注。'}
              </p>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-4">
              <h3 className="text-[13px] font-semibold text-[var(--text-secondary)]">
                验收评审结论
              </h3>
              <p className="mt-1 text-[14px] leading-6 text-[var(--text-primary)]">
                {record.reviewNotes || '未填写验收结论。'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-6 py-4">
          <button
            type="button"
            onClick={() => onCompareAgent(record.agentName)}
            className="focus-ring ui-transition inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
            <span>对比 {record.agentName}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDelete(record)}
              className="focus-ring ui-transition inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-white px-3.5 py-2 text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>删除</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(record)}
              className="focus-ring ui-transition inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>编辑记录</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
