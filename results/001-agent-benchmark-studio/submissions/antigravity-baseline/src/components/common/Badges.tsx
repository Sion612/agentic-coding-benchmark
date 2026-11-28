import { getAgentTheme, STATUS_META } from '../../lib/agentTheme';
import type { AcceptanceStatus, TaskType } from '../../types/benchmark';

export function AgentBadge({
  agent,
  size = 'sm',
}: {
  agent: string;
  size?: 'xs' | 'sm';
}) {
  const theme = getAgentTheme(agent);
  const pad = size === 'xs' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap ${pad}`}
      style={{
        backgroundColor: theme.tint,
        borderColor: theme.border,
        color: theme.text,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: theme.dot }}
      />
      {agent}
    </span>
  );
}

export function StatusBadge({
  status,
  compact = false,
}: {
  status: AcceptanceStatus;
  compact?: boolean;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{
        backgroundColor: meta.bg,
        borderColor: meta.border,
        color: meta.color,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.color }}
      />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

export function DataSourceBadge({
  isSimulated,
  isModified,
}: {
  isSimulated: boolean;
  isModified?: boolean;
}) {
  if (isSimulated) {
    return (
      <span
        title="初始内置的模拟评测样本，可自由编辑或删除"
        className="inline-flex items-center rounded border border-dashed border-[#CBD0D9] bg-[#F4F5F7] px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-tight text-[#5F6775] whitespace-nowrap"
      >
        {isModified ? '模拟 · 已改' : '模拟数据'}
      </span>
    );
  }

  return (
    <span
      title="用户在本地新增的真实评测记录"
      className="inline-flex items-center rounded border border-[#C5D6FA] bg-[#EEF3FD] px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-tight text-[#2554C7] whitespace-nowrap"
    >
      自定义
    </span>
  );
}

export function TaskTypeTag({ taskType }: { taskType: TaskType }) {
  return (
    <span className="inline-flex items-center rounded border border-[#E4E4DF] bg-[#F8F8F5] px-2 py-0.5 text-xs font-medium text-[#3D434E] whitespace-nowrap">
      {taskType}
    </span>
  );
}
