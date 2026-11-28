import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { getAgentTheme } from '../../lib/agentTheme';
import { filterAndSortRecords, getUniqueAgents } from '../../lib/analytics';
import {
  TASK_TYPES,
  type BenchmarkRecord,
  type DataSourceFilter,
  type RecordFilters,
  type SortConfig,
  type SortField,
} from '../../types/benchmark';
import {
  AgentBadge,
  DataSourceBadge,
  StatusBadge,
  TaskTypeTag,
} from '../common/Badges';
import { EmptyState } from '../common/EmptyState';

interface RecordsPageProps {
  records: BenchmarkRecord[];
  filters: RecordFilters;
  sort: SortConfig;
  onChangeFilters: (next: RecordFilters) => void;
  onChangeSort: (next: SortConfig) => void;
  onResetFilters: () => void;
  onCreateNew: () => void;
  onViewDetail: (record: BenchmarkRecord) => void;
  onEdit: (record: BenchmarkRecord) => void;
  onDelete: (record: BenchmarkRecord) => void;
}

export function RecordsPage({
  records,
  filters,
  sort,
  onChangeFilters,
  onChangeSort,
  onResetFilters,
  onCreateNew,
  onViewDetail,
  onEdit,
  onDelete,
}: RecordsPageProps) {
  const agents = getUniqueAgents(records);
  const visibleRecords = filterAndSortRecords(records, filters, sort);

  const hasActiveFilter =
    filters.search.trim() !== '' ||
    filters.agent !== 'all' ||
    filters.taskType !== 'all' ||
    filters.status !== 'all' ||
    filters.source !== 'all';

  const handleSortField = (field: SortField) => {
    if (sort.field === field) {
      onChangeSort({
        field,
        direction: sort.direction === 'desc' ? 'asc' : 'desc',
      });
    } else {
      onChangeSort({
        field,
        direction: field === 'durationMinutes' || field === 'interventions' ? 'asc' : 'desc',
      });
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sort.field !== field) {
      return <ArrowUpDown className="h-3 w-3 text-[#848C9A]" />;
    }
    return sort.direction === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[#141619]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#141619]" />
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#141619] sm:text-2xl">
            工程任务评测记录
          </h1>
          <p className="mt-1 text-xs text-[#525866] sm:text-sm">
            支持按关键词搜索、多维度筛选与排序；点击任意记录行查看完整工程上下文，或新增/编辑/删除评测数据。
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="studio-focus hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#141619] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#262A31]"
        >
          <Plus className="h-3.5 w-3.5" />
          新建评测记录
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <section
        aria-label="筛选与排序工具栏"
        className="studio-card rounded-xl p-3.5 sm:p-4 space-y-3"
      >
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#848C9A]" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) =>
                onChangeFilters({ ...filters, search: e.target.value })
              }
              placeholder="搜索任务标题、模型、项目或备注..."
              aria-label="搜索任务记录"
              className="studio-focus w-full rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] py-2 pr-8 pl-9 text-xs text-[#141619] placeholder:text-[#848C9A] focus:bg-white"
            />
            {filters.search ? (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, search: '' })}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#848C9A] hover:text-[#141619]"
                aria-label="清空搜索"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Agent Filter */}
          <div className="grid grid-cols-2 gap-2.5 md:col-span-8 md:grid-cols-4">
            <select
              aria-label="按 Agent 筛选"
              value={filters.agent}
              onChange={(e) =>
                onChangeFilters({ ...filters, agent: e.target.value })
              }
              className="studio-focus rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-2 text-xs text-[#141619]"
            >
              <option value="all">全部 Agent</option>
              {agents.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <select
              aria-label="按任务类型筛选"
              value={filters.taskType}
              onChange={(e) =>
                onChangeFilters({ ...filters, taskType: e.target.value })
              }
              className="studio-focus rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-2 text-xs text-[#141619]"
            >
              <option value="all">全部任务类型</option>
              {TASK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="按验收状态筛选"
              value={filters.status}
              onChange={(e) =>
                onChangeFilters({ ...filters, status: e.target.value })
              }
              className="studio-focus rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-2 text-xs text-[#141619]"
            >
              <option value="all">全部验收状态</option>
              <option value="passed">验收通过</option>
              <option value="revised">修改后通过</option>
              <option value="failed">验收未通过</option>
            </select>

            <select
              aria-label="按数据来源筛选"
              value={filters.source}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  source: e.target.value as DataSourceFilter,
                })
              }
              className="studio-focus rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-2 text-xs text-[#141619]"
            >
              <option value="all">全部来源</option>
              <option value="simulated">仅模拟数据</option>
              <option value="custom">仅自定义记录</option>
            </select>
          </div>
        </div>

        {/* Summary & Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4DF] pt-2.5">
          <div className="flex items-center gap-2.5 text-xs text-[#525866] tabular-nums">
            <span>
              当前显示{' '}
              <strong className="font-semibold text-[#141619]">
                {visibleRecords.length}
              </strong>{' '}
              / {records.length} 条记录
            </span>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="studio-focus inline-flex items-center gap-1 rounded border border-[#E4E4DF] bg-[#F8F8F5] px-2 py-0.5 text-[11px] font-medium text-[#3D434E] hover:bg-[#F0F0EB]"
              >
                <RotateCcw className="h-3 w-3" />
                重置筛选
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-field-select" className="text-xs text-[#848C9A]">
              排序:
            </label>
            <select
              id="sort-field-select"
              value={sort.field}
              onChange={(e) =>
                onChangeSort({
                  ...sort,
                  field: e.target.value as SortField,
                })
              }
              className="studio-focus rounded-md border border-[#E4E4DF] bg-white px-2 py-1 text-xs text-[#141619]"
            >
              <option value="date">评测日期</option>
              <option value="qualityScore">质量评分</option>
              <option value="durationMinutes">完成耗时</option>
              <option value="interventions">人工干预</option>
              <option value="status">验收状态</option>
              <option value="agent">Agent 名称</option>
            </select>
            <button
              type="button"
              onClick={() =>
                onChangeSort({
                  ...sort,
                  direction: sort.direction === 'desc' ? 'asc' : 'desc',
                })
              }
              className="studio-focus inline-flex items-center gap-1 rounded-md border border-[#E4E4DF] bg-white px-2 py-1 text-xs font-medium text-[#3D434E] hover:bg-[#F8F8F5]"
              aria-label="切换升序降序"
            >
              {sort.direction === 'desc' ? (
                <>
                  <ArrowDown className="h-3.5 w-3.5" />
                  降序
                </>
              ) : (
                <>
                  <ArrowUp className="h-3.5 w-3.5" />
                  升序
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Results Area */}
      {visibleRecords.length === 0 ? (
        <EmptyState
          title="没有匹配当前筛选条件的记录"
          description="请尝试放宽关键词或筛选维度，或者直接新增一条新的工程评测记录。"
          action={
            <div className="flex items-center gap-2">
              {hasActiveFilter ? (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="studio-focus rounded-lg border border-[#E4E4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#3D434E] hover:bg-[#F8F8F5]"
                >
                  清空筛选条件
                </button>
              ) : null}
              <button
                type="button"
                onClick={onCreateNew}
                className="studio-focus inline-flex items-center gap-1.5 rounded-lg bg-[#141619] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#262A31]"
              >
                <Plus className="h-3.5 w-3.5" />
                新建评测记录
              </button>
            </div>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block studio-card overflow-hidden rounded-xl">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E4E4DF] bg-[#F8F8F5] text-[11px] font-semibold tracking-wide text-[#525866]">
                    <th className="py-3 pl-4 pr-3">工程任务名称</th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleSortField('agent')}
                        className="inline-flex items-center gap-1 hover:text-[#141619]"
                      >
                        Agent / 模型
                        {renderSortIcon('agent')}
                      </button>
                    </th>
                    <th className="py-3 px-3">任务类型</th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleSortField('durationMinutes')}
                        className="inline-flex items-center gap-1 hover:text-[#141619]"
                      >
                        耗时
                        {renderSortIcon('durationMinutes')}
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleSortField('interventions')}
                        className="inline-flex items-center gap-1 hover:text-[#141619]"
                      >
                        人工干预
                        {renderSortIcon('interventions')}
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleSortField('status')}
                        className="inline-flex items-center gap-1 hover:text-[#141619]"
                      >
                        验收状态
                        {renderSortIcon('status')}
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleSortField('qualityScore')}
                        className="inline-flex items-center gap-1 hover:text-[#141619]"
                      >
                        质量评分
                        {renderSortIcon('qualityScore')}
                      </button>
                    </th>
                    <th className="py-3 pl-3 pr-4 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4DF]">
                  {visibleRecords.map((record) => {
                    const theme = getAgentTheme(record.agent);
                    return (
                      <tr
                        key={record.id}
                        onClick={() => onViewDetail(record)}
                        className="cursor-pointer transition hover:bg-[#F8F8F5]"
                      >
                        <td className="py-3 pl-4 pr-3 max-w-[300px]">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-[#141619]">
                              {record.title}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <DataSourceBadge
                              isSimulated={record.isSimulated}
                              isModified={record.isModified}
                            />
                            {record.projectTag ? (
                              <span className="text-[11px] text-[#848C9A]">
                                {record.projectTag}
                              </span>
                            ) : null}
                            <span className="tabular-nums font-mono text-[11px] text-[#848C9A]">
                              · {record.date}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <AgentBadge agent={record.agent} size="xs" />
                          <div className="mt-1 font-mono text-[11px] text-[#525866]">
                            {record.model}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <TaskTypeTag taskType={record.taskType} />
                        </td>
                        <td className="py-3 px-3 tabular-nums text-xs font-medium text-[#141619] whitespace-nowrap">
                          {record.durationMinutes} 分钟
                        </td>
                        <td className="py-3 px-3 tabular-nums text-xs text-[#3D434E] whitespace-nowrap">
                          {record.interventions} 次
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <StatusBadge status={record.status} />
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums text-sm font-semibold text-[#141619] w-7">
                              {record.qualityScore}
                            </span>
                            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#F0F0EB]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${record.qualityScore}%`,
                                  backgroundColor: theme.accent,
                                }}
                              />
                            </div>
                          </div>
                        </td>
                        <td
                          className="py-3 pl-3 pr-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onViewDetail(record)}
                              className="studio-focus rounded-md p-1.5 text-[#525866] hover:bg-[#F0F0EB] hover:text-[#141619]"
                              title="查看详情"
                              aria-label={`查看 ${record.title} 详情`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEdit(record)}
                              className="studio-focus rounded-md p-1.5 text-[#525866] hover:bg-[#F0F0EB] hover:text-[#141619]"
                              title="编辑记录"
                              aria-label={`编辑 ${record.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(record)}
                              className="studio-focus rounded-md p-1.5 text-[#848C9A] hover:bg-[#FEF0EE] hover:text-[#B42318]"
                              title="删除记录"
                              aria-label={`删除 ${record.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {visibleRecords.map((record) => (
              <div
                key={record.id}
                onClick={() => onViewDetail(record)}
                className="studio-card cursor-pointer rounded-xl p-3.5 active:bg-[#F8F8F5]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DataSourceBadge
                        isSimulated={record.isSimulated}
                        isModified={record.isModified}
                      />
                      <span className="tabular-nums font-mono text-[11px] text-[#848C9A]">
                        {record.date}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold leading-snug text-[#141619]">
                      {record.title}
                    </h3>
                  </div>
                  <StatusBadge status={record.status} compact />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <AgentBadge agent={record.agent} size="xs" />
                  <span className="font-mono text-[11px] text-[#525866]">
                    {record.model}
                  </span>
                  <TaskTypeTag taskType={record.taskType} />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] px-2.5 py-2 text-center tabular-nums">
                  <div>
                    <div className="text-[10px] text-[#848C9A]">耗时</div>
                    <div className="text-xs font-semibold text-[#141619]">
                      {record.durationMinutes} 分
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#848C9A]">人工干预</div>
                    <div className="text-xs font-semibold text-[#141619]">
                      {record.interventions} 次
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#848C9A]">质量评分</div>
                    <div className="text-xs font-semibold text-[#141619]">
                      {record.qualityScore} 分
                    </div>
                  </div>
                </div>

                <div
                  className="mt-2.5 flex items-center justify-between border-t border-[#E4E4DF] pt-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[11px] text-[#848C9A]">
                    {record.projectTag}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(record)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E4E4DF] bg-white px-2.5 py-1 text-xs font-medium text-[#3D434E]"
                    >
                      <Pencil className="h-3 w-3" />
                      编辑
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(record)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#F6C8C3] bg-[#FEF0EE] px-2.5 py-1 text-xs font-medium text-[#B42318]"
                    >
                      <Trash2 className="h-3 w-3" />
                      删除
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
