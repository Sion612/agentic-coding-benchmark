import { useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, ListFilter, RotateCcw, Search, X } from 'lucide-react'
import {
  distinctAgents,
  filterRecords,
  formatNumber,
  initialFilters,
  statuses,
  taskTypes,
  type Filters,
  type SortKey,
  type TaskRecord,
} from './model.ts'
import { AgentMark, Empty, Select, SourceTag, StatusTag } from './ui.tsx'

export function RecordTable({ records, onOpen }: { records: TaskRecord[]; onOpen: (r: TaskRecord) => void }) {
  return (
    <div className="table-scroll">
      <table className="records-table">
        <thead>
          <tr>
            <th scope="col">任务名称</th>
            <th scope="col">Agent / 模型</th>
            <th scope="col">任务类型</th>
            <th scope="col">耗时</th>
            <th scope="col">人工干预</th>
            <th scope="col">验收</th>
            <th scope="col">评分</th>
            <th scope="col">
              <span className="sr-only">详情</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id} onClick={() => onOpen(r)}>
              <td className="task-cell">
                <button
                  type="button"
                  className="row-title"
                  title={r.title}
                  aria-label={'查看详情 · ' + r.title}
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpen(r)
                  }}
                >
                  {r.title}
                </button>
                <div className="row-meta">
                  <SourceTag source={r.source} />
                  <time dateTime={r.date}>{r.date.replaceAll('-', '.')}</time>
                </div>
              </td>
              <td className="agent-cell">
                <span className="agent-cell-content">
                  <AgentMark name={r.agent} small />
                  <span className="agent-text">
                    <b title={r.agent}>{r.agent}</b>
                    <small title={r.model}>{r.model}</small>
                  </span>
                </span>
              </td>
              <td className="type-cell" data-label="类型">
                {r.type}
              </td>
              <td data-label="耗时" className="number-cell">
                <span>{formatNumber(r.duration)}</span>
                <small> 分钟</small>
              </td>
              <td data-label="干预" className="number-cell">
                <span>{formatNumber(r.interventions)}</span>
                <small> 次</small>
              </td>
              <td className="status-cell">
                <StatusTag status={r.status} />
              </td>
              <td data-label="评分" className="score-cell">
                {formatNumber(r.score)}
              </td>
              <td className="row-chevron">
                <ChevronRight size={15} aria-hidden="true" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const sorts: [SortKey, string][] = [
  ['date-desc', '日期 · 最新优先'],
  ['date-asc', '日期 · 最早优先'],
  ['score-desc', '评分 · 从高到低'],
  ['score-asc', '评分 · 从低到高'],
  ['duration-asc', '耗时 · 从短到长'],
  ['duration-desc', '耗时 · 从长到短'],
  ['interventions-asc', '干预 · 从少到多'],
  ['interventions-desc', '干预 · 从多到少'],
]
export function RecordsPage({
  records,
  onOpen,
  onAdd,
}: {
  records: TaskRecord[]
  onOpen: (r: TaskRecord) => void
  onAdd: () => void
}) {
  const [filters, setFilters] = useState<Filters>(initialFilters)
  const [requestedPage, setPage] = useState(0)
  const rows = useMemo(() => filterRecords(records, filters), [records, filters])
  const agents = useMemo(() => distinctAgents(records), [records])
  const pageSize = 10
  const pages = Math.ceil(rows.length / pageSize)
  const page = Math.max(0, Math.min(requestedPage, pages - 1))
  const first = page * pageSize
  const changed = Object.keys(initialFilters).some(
    (k) => filters[k as keyof Filters] !== initialFilters[k as keyof Filters],
  )
  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((old) => ({ ...old, [key]: value }))
    setPage(0)
  }
  function reset() {
    setFilters(initialFilters)
    setPage(0)
  }
  return (
    <section className="surface library-panel" aria-label="评测记录列表">
      <div className="library-tools">
        <div className="search-box">
          <Search size={17} />
          <input
            type="search"
            aria-label="搜索评测记录"
            placeholder="搜索任务、Agent 或模型…"
            value={filters.query}
            onChange={(e) => update('query', e.target.value)}
          />
          {filters.query && (
            <button
              type="button"
              className="search-clear"
              aria-label="清空搜索"
              onClick={() => update('query', '')}
            >
              <X size={15} />
            </button>
          )}
        </div>
        <Select label="记录排序" value={filters.sort} onChange={(s) => update('sort', s as SortKey)}>
          {sorts.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </Select>
      </div>
      <div className="filter-line">
        <ListFilter size={16} aria-hidden="true" />
        <Select label="筛选 Agent" value={filters.agent} onChange={(s) => update('agent', s)}>
          <option value="">所有 Agent</option>
          {agents.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </Select>
        <Select label="筛选任务类型" value={filters.type} onChange={(s) => update('type', s)}>
          <option value="">所有任务类型</option>
          {taskTypes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
        <Select label="筛选验收状态" value={filters.status} onChange={(s) => update('status', s)}>
          <option value="">所有验收状态</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
        {changed && (
          <button type="button" className="quiet-button" onClick={reset}>
            <RotateCcw size={13} />
            重置筛选
          </button>
        )}
        <span className="result-count" aria-live="polite">
          {rows.length} 条匹配
        </span>
      </div>
      {rows.length ? (
        <RecordTable records={rows.slice(first, first + pageSize)} onOpen={onOpen} />
      ) : (
        <Empty
          title={records.length ? '没有匹配的评测记录' : '当前来源暂无记录'}
          body={records.length ? '调整关键词或筛选条件后再试。' : '添加一条任务，记录首次评测。'}
          action={
            <button type="button" className="quiet-button" onClick={records.length ? reset : onAdd}>
              {records.length ? '清除筛选' : '添加记录'}
              <ArrowRight size={15} />
            </button>
          }
        />
      )}
      {pages > 0 && (
        <div className="table-footer">
          <span>
            显示 {first + 1}–{Math.min(first + pageSize, rows.length)} 条，共 {rows.length} 条
          </span>
          <div className="pager">
            <button
              type="button"
              className="icon-button"
              aria-label="上一页"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              {page + 1} / {pages}
            </span>
            <button
              type="button"
              className="icon-button"
              aria-label="下一页"
              disabled={page + 1 >= pages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
