import { RotateCcw, Search } from 'lucide-react';
import {
  DEFAULT_FILTER_CRITERIA,
  type FilterCriteria,
} from '../../lib/filters';
import {
  TASK_TYPES,
  type AcceptanceStatus,
  type DataSourceFilter,
  type SortDirection,
  type SortField,
  type TaskType,
} from '../../types/benchmark';

interface RecordsFilterBarProps {
  criteria: FilterCriteria;
  agents: string[];
  totalCount: number;
  matchedCount: number;
  onChange: (next: FilterCriteria) => void;
  onReset: () => void;
}

const SORT_OPTIONS: {
  value: `${SortField}:${SortDirection}`;
  label: string;
}[] = [
  { value: 'evaluatedAt:desc', label: '评测日期：最新优先' },
  { value: 'evaluatedAt:asc', label: '评测日期：最早优先' },
  { value: 'qualityScore:desc', label: '质量评分：由高到低' },
  { value: 'qualityScore:asc', label: '质量评分：由低到高' },
  { value: 'durationMinutes:asc', label: '耗时：由短到长' },
  { value: 'durationMinutes:desc', label: '耗时：由长到短' },
  { value: 'interventions:asc', label: '人工干预：由少到多' },
  { value: 'interventions:desc', label: '人工干预：由多到少' },
  { value: 'status:desc', label: '验收状态：通过优先' },
];

export function RecordsFilterBar({
  criteria,
  agents,
  totalCount,
  matchedCount,
  onChange,
  onReset,
}: RecordsFilterBarProps) {
  const isDirty =
    criteria.search !== DEFAULT_FILTER_CRITERIA.search ||
    criteria.agent !== DEFAULT_FILTER_CRITERIA.agent ||
    criteria.taskType !== DEFAULT_FILTER_CRITERIA.taskType ||
    criteria.status !== DEFAULT_FILTER_CRITERIA.status ||
    criteria.source !== DEFAULT_FILTER_CRITERIA.source ||
    criteria.sortField !== DEFAULT_FILTER_CRITERIA.sortField ||
    criteria.sortDirection !== DEFAULT_FILTER_CRITERIA.sortDirection;

  const sortValue = `${criteria.sortField}:${criteria.sortDirection}` as `${SortField}:${SortDirection}`;

  return (
    <section className="surface-card p-4 sm:p-5" aria-label="任务筛选与排序">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {/* Search */}
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={criteria.search}
            onChange={(e) => onChange({ ...criteria, search: e.target.value })}
            placeholder="搜索任务标题、模型、技术栈或评审说明..."
            aria-label="搜索任务记录"
            className="focus-ring ui-transition w-full rounded-lg border border-[var(--border-subtle)] bg-white py-2 pl-9 pr-3 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)]"
          />
        </div>

        {/* Agent */}
        <select
          aria-label="按 Agent 筛选"
          value={criteria.agent}
          onChange={(e) => onChange({ ...criteria, agent: e.target.value })}
          className="focus-ring ui-transition rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        >
          <option value="all">全部 Agent</option>
          {agents.map((agent) => (
            <option key={agent} value={agent}>
              {agent}
            </option>
          ))}
        </select>

        {/* Task Type */}
        <select
          aria-label="按任务类型筛选"
          value={criteria.taskType}
          onChange={(e) =>
            onChange({
              ...criteria,
              taskType: e.target.value as TaskType | 'all',
            })
          }
          className="focus-ring ui-transition rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        >
          <option value="all">全部任务类型</option>
          {TASK_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        {/* Status */}
        <select
          aria-label="按验收状态筛选"
          value={criteria.status}
          onChange={(e) =>
            onChange({
              ...criteria,
              status: e.target.value as AcceptanceStatus | 'all',
            })
          }
          className="focus-ring ui-transition rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        >
          <option value="all">全部状态</option>
          <option value="passed">通过</option>
          <option value="partial">部分通过</option>
          <option value="failed">未通过</option>
        </select>

        {/* Source */}
        <select
          aria-label="按数据来源筛选"
          value={criteria.source}
          onChange={(e) =>
            onChange({
              ...criteria,
              source: e.target.value as DataSourceFilter,
            })
          }
          className="focus-ring ui-transition rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        >
          <option value="all">全部来源</option>
          <option value="simulated">仅模拟数据</option>
          <option value="real">仅自建记录</option>
        </select>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
        <div className="text-[13px] text-[var(--text-secondary)] tabular-nums">
          显示 <strong className="font-semibold text-[var(--text-primary)]">{matchedCount}</strong> / {totalCount} 条评测记录
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
            <span>排序</span>
            <select
              aria-label="排序方式"
              value={sortValue}
              onChange={(e) => {
                const [field, direction] = e.target.value.split(':') as [
                  SortField,
                  SortDirection,
                ];
                onChange({ ...criteria, sortField: field, sortDirection: direction });
              }}
              className="focus-ring ui-transition rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-[13px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {isDirty && (
            <button
              type="button"
              onClick={onReset}
              className="focus-ring ui-transition inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>重置筛选</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
