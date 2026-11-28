import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { filterAndSortRecords, type FilterCriteria } from '../../lib/filters';
import {
  getAgentColor,
  type BenchmarkRecord,
  type SortField,
} from '../../types/benchmark';
import { AgentIndicator } from '../shared/AgentIndicator';
import { StatusBadge } from '../shared/StatusBadge';
import { RecordsFilterBar } from './RecordsFilterBar';

interface RecordsPageProps {
  records: BenchmarkRecord[];
  agents: string[];
  criteria: FilterCriteria;
  onChangeCriteria: (next: FilterCriteria) => void;
  onResetCriteria: () => void;
  onViewRecord: (record: BenchmarkRecord) => void;
  onEditRecord: (record: BenchmarkRecord) => void;
  onDeleteRecord: (record: BenchmarkRecord) => void;
  onCreateRecord: () => void;
}

function SortHeaderButton({
  label,
  field,
  activeField,
  direction,
  onToggle,
}: {
  label: string;
  field: SortField;
  activeField: SortField;
  direction: 'asc' | 'desc';
  onToggle: (field: SortField) => void;
}) {
  const isActive = activeField === field;
  return (
    <button
      type="button"
      onClick={() => onToggle(field)}
      className="focus-ring inline-flex items-center gap-1 rounded font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
    >
      <span>{label}</span>
      {isActive ? (
        direction === 'asc' ? (
          <ArrowUp className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
        ) : (
          <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
        )
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
      )}
    </button>
  );
}

export function RecordsPage({
  records,
  agents,
  criteria,
  onChangeCriteria,
  onResetCriteria,
  onViewRecord,
  onEditRecord,
  onDeleteRecord,
  onCreateRecord,
}: RecordsPageProps) {
  const filtered = filterAndSortRecords(records, criteria);

  const toggleSort = (field: SortField) => {
    if (criteria.sortField === field) {
      onChangeCriteria({
        ...criteria,
        sortDirection: criteria.sortDirection === 'desc' ? 'asc' : 'desc',
      });
    } else {
      onChangeCriteria({
        ...criteria,
        sortField: field,
        sortDirection: field === 'durationMinutes' || field === 'interventions' ? 'asc' : 'desc',
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
            评测任务记录
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            记录、检索与维护每次工程任务的执行结果、人工干预成本与验收质量。
          </p>
        </div>
      </div>

      <RecordsFilterBar
        criteria={criteria}
        agents={agents}
        totalCount={records.length}
        matchedCount={filtered.length}
        onChange={onChangeCriteria}
        onReset={onResetCriteria}
      />

      {filtered.length === 0 ? (
        <section className="surface-card p-10 text-center">
          <p className="text-[16px] font-semibold text-[var(--text-primary)]">
            {records.length === 0 ? '尚未添加任何评测记录' : '没有符合当前筛选条件的记录'}
          </p>
          <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
            {records.length === 0
              ? '点击「新建评测记录」开始记录真实工程任务的评测表现。'
              : '尝试放宽搜索关键词，或重置筛选条件查看全部记录。'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {records.length > 0 && (
              <button
                type="button"
                onClick={onResetCriteria}
                className="focus-ring ui-transition rounded-lg border border-[var(--border-subtle)] bg-white px-4 py-2 text-[14px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                重置筛选
              </button>
            )}
            <button
              type="button"
              onClick={onCreateRecord}
              className="focus-ring ui-transition inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-[14px] font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>新建评测记录</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Desktop Data Table */}
          <section className="surface-card hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[13px] font-medium text-[var(--text-secondary)]">
                    <th className="px-5 py-3.5">任务名称</th>
                    <th className="px-4 py-3.5">Agent</th>
                    <th className="px-4 py-3.5">模型</th>
                    <th className="px-4 py-3.5">任务类型</th>
                    <th className="px-4 py-3.5">
                      <SortHeaderButton
                        label="耗时"
                        field="durationMinutes"
                        activeField={criteria.sortField}
                        direction={criteria.sortDirection}
                        onToggle={toggleSort}
                      />
                    </th>
                    <th className="px-4 py-3.5">
                      <SortHeaderButton
                        label="干预次数"
                        field="interventions"
                        activeField={criteria.sortField}
                        direction={criteria.sortDirection}
                        onToggle={toggleSort}
                      />
                    </th>
                    <th className="px-4 py-3.5">
                      <SortHeaderButton
                        label="验收状态"
                        field="status"
                        activeField={criteria.sortField}
                        direction={criteria.sortDirection}
                        onToggle={toggleSort}
                      />
                    </th>
                    <th className="px-4 py-3.5">
                      <SortHeaderButton
                        label="质量评分"
                        field="qualityScore"
                        activeField={criteria.sortField}
                        direction={criteria.sortDirection}
                        onToggle={toggleSort}
                      />
                    </th>
                    <th className="px-5 py-3.5 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((record) => {
                    const color = getAgentColor(record.agentName);
                    return (
                      <tr
                        key={record.id}
                        className="group hover:bg-[var(--bg-canvas)]/75"
                      >
                        <td className="max-w-[300px] px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => onViewRecord(record)}
                            className="focus-ring text-left font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline"
                          >
                            {record.title}
                          </button>
                          <div className="mt-0.5 flex items-center gap-2 text-[13px] text-[var(--text-muted)] tabular-nums">
                            <span>{record.evaluatedAt}</span>
                            {record.isSimulated && (
                              <span className="text-[var(--text-secondary)]">
                                · 模拟数据
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[14px] whitespace-nowrap">
                          <AgentIndicator agentName={record.agentName} bold />
                        </td>
                        <td className="px-4 py-3.5 text-[13px] text-[var(--text-secondary)] whitespace-nowrap">
                          {record.model}
                        </td>
                        <td className="px-4 py-3.5 text-[14px] text-[var(--text-primary)] whitespace-nowrap">
                          {record.taskType}
                        </td>
                        <td className="px-4 py-3.5 text-[14px] text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          {record.durationMinutes} 分钟
                        </td>
                        <td className="px-4 py-3.5 text-[14px] text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          {record.interventions} 次
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <StatusBadge status={record.status} />
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2.5 tabular-nums">
                            <span className="w-8 text-[14px] font-semibold text-[var(--text-primary)]">
                              {record.qualityScore}
                            </span>
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${record.qualityScore}%`,
                                  backgroundColor: color,
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onViewRecord(record)}
                              title="查看详情"
                              aria-label={`查看 ${record.title} 详情`}
                              className="focus-ring ui-transition rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditRecord(record)}
                              title="编辑记录"
                              aria-label={`编辑 ${record.title}`}
                              className="focus-ring ui-transition rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteRecord(record)}
                              title="删除记录"
                              aria-label={`删除 ${record.title}`}
                              className="focus-ring ui-transition rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Mobile Card-List View */}
          <section className="surface-card divide-y divide-[var(--border-subtle)] md:hidden">
            {filtered.map((record) => (
              <div key={record.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onViewRecord(record)}
                    className="focus-ring text-left text-[15px] font-semibold leading-6 text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                  >
                    {record.title}
                  </button>
                  <StatusBadge status={record.status} />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[var(--text-secondary)]">
                  <AgentIndicator agentName={record.agentName} size="sm" bold />
                  <span>{record.model}</span>
                  <span>· {record.taskType}</span>
                  {record.isSimulated && <span>· 模拟数据</span>}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 text-[13px] tabular-nums text-[var(--text-secondary)]">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      评分 <strong className="font-semibold text-[var(--text-primary)]">{record.qualityScore}</strong>
                    </span>
                    <span>耗时 {record.durationMinutes} 分钟</span>
                    <span>干预 {record.interventions} 次</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onViewRecord(record)}
                      aria-label={`查看 ${record.title} 详情`}
                      className="focus-ring rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditRecord(record)}
                      aria-label={`编辑 ${record.title}`}
                      className="focus-ring rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record)}
                      aria-label={`删除 ${record.title}`}
                      className="focus-ring rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
