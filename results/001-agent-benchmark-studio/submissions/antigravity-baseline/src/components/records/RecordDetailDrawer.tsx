import { Calendar, Clock, FolderGit2, Pencil, Trash2, UserCheck, X } from 'lucide-react';
import { getAgentTheme } from '../../lib/agentTheme';
import type { BenchmarkRecord } from '../../types/benchmark';
import {
  AgentBadge,
  DataSourceBadge,
  StatusBadge,
  TaskTypeTag,
} from '../common/Badges';

interface RecordDetailDrawerProps {
  record: BenchmarkRecord | null;
  onClose: () => void;
  onEdit: (record: BenchmarkRecord) => void;
  onDelete: (record: BenchmarkRecord) => void;
}

export function RecordDetailDrawer({
  record,
  onClose,
  onEdit,
  onDelete,
}: RecordDetailDrawerProps) {
  if (!record) return null;

  const theme = getAgentTheme(record.agent);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141619]/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-record-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E4E4DF] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E4DF] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <DataSourceBadge
                isSimulated={record.isSimulated}
                isModified={record.isModified}
              />
              <StatusBadge status={record.status} />
            </div>
            <h2
              id="drawer-record-title"
              className="mt-2 text-base font-semibold leading-snug text-[#141619]"
            >
              {record.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="studio-focus rounded-lg p-1.5 text-[#848C9A] hover:bg-[#F0F0EB] hover:text-[#141619]"
            aria-label="关闭详情抽屉"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Identity & Metadata */}
          <div className="flex flex-wrap items-center gap-2.5">
            <AgentBadge agent={record.agent} />
            <span className="rounded-md border border-[#E4E4DF] bg-[#F8F8F5] px-2 py-0.5 font-mono text-xs text-[#3D434E]">
              {record.model}
            </span>
            <TaskTypeTag taskType={record.taskType} />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#525866]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-[#848C9A]" />
              {record.date}
            </span>
            {record.projectTag ? (
              <span className="inline-flex items-center gap-1.5">
                <FolderGit2 className="h-3.5 w-3.5 text-[#848C9A]" />
                {record.projectTag}
              </span>
            ) : null}
          </div>

          {/* 4 Metric Tiles */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] p-3">
              <div className="text-[11px] font-medium text-[#525866]">
                质量评分
              </div>
              <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span className="text-2xl font-semibold text-[#141619]">
                  {record.qualityScore}
                </span>
                <span className="text-xs text-[#848C9A]">/ 100</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4E4DF]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${record.qualityScore}%`,
                    backgroundColor: theme.accent,
                  }}
                />
              </div>
            </div>

            <div className="rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] p-3">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[#525866]">
                <Clock className="h-3 w-3 text-[#848C9A]" />
                完成耗时
              </div>
              <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span className="text-2xl font-semibold text-[#141619]">
                  {record.durationMinutes}
                </span>
                <span className="text-xs text-[#848C9A]">分钟</span>
              </div>
              <div className="mt-2 text-[11px] text-[#848C9A]">
                {record.durationMinutes <= 20
                  ? '快速交付区间'
                  : record.durationMinutes <= 35
                    ? '标准工程耗时'
                    : '长链路深度任务'}
              </div>
            </div>

            <div className="rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] p-3">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[#525866]">
                <UserCheck className="h-3 w-3 text-[#848C9A]" />
                人工干预次数
              </div>
              <div className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span className="text-2xl font-semibold text-[#141619]">
                  {record.interventions}
                </span>
                <span className="text-xs text-[#848C9A]">次</span>
              </div>
            </div>

            <div className="rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] p-3">
              <div className="text-[11px] font-medium text-[#525866]">
                数据来源标记
              </div>
              <div className="mt-2 text-xs font-medium text-[#141619]">
                {record.isSimulated
                  ? record.isModified
                    ? '初始模拟样本（已修改）'
                    : '初始模拟样本'
                  : '用户自定义记录'}
              </div>
            </div>
          </div>

          {/* Task Summary */}
          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#525866]">
              任务目标与工程上下文
            </h3>
            <div className="mt-2 rounded-lg border border-[#E4E4DF] bg-white p-3.5 text-sm leading-relaxed text-[#141619]">
              {record.summary || '未填写任务背景说明。'}
            </div>
          </div>

          {/* Review Notes */}
          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#525866]">
              验收观察与人工干预记录
            </h3>
            <div className="mt-2 rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] p-3.5 text-sm leading-relaxed text-[#3D434E]">
              {record.notes || '未填写详细观察记录。'}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-[#E4E4DF] bg-[#FAFAF8] px-5 py-3.5">
          <button
            type="button"
            onClick={() => onDelete(record)}
            className="studio-focus inline-flex items-center gap-1.5 rounded-lg border border-[#F6C8C3] bg-[#FEF0EE] px-3.5 py-2 text-xs font-medium text-[#B42318] transition hover:bg-[#FCE3DF]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            删除记录
          </button>

          <button
            type="button"
            onClick={() => onEdit(record)}
            className="studio-focus inline-flex items-center gap-1.5 rounded-lg bg-[#141619] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#262A31]"
          >
            <Pencil className="h-3.5 w-3.5" />
            编辑评测记录
          </button>
        </div>
      </div>
    </div>
  );
}
