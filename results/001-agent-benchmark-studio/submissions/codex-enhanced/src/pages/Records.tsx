import { useId, useMemo, useRef, useState } from 'react'
import {
  ArrowDownWideNarrow, ChevronDown, ChevronLeft, ChevronRight,
  FolderOpen, RotateCcw, Search, SearchX, X,
} from 'lucide-react'
import { STATUSES, TASK_TYPES, type BenchmarkRecord } from '../data'
import { AgentMark, formatNumber, SourceTag, StatusBadge } from '../components/ui'
import '../records.css'

type Props = {
  records: BenchmarkRecord[]
  onOpen: (record: BenchmarkRecord) => void
}

const sortOptions = [
  ['recent', '日期从新到旧'], ['oldest', '日期从旧到新'],
  ['scoreDown', '评分从高到低'], ['scoreUp', '评分从低到高'],
  ['fastest', '耗时从短到长'], ['slowest', '耗时从长到短'],
  ['fewest', '干预从少到多'], ['most', '干预从多到少'],
  ['title', '任务名称顺序'],
] as const
type SortOrder = typeof sortOptions[number][0]

const collator = new Intl.Collator('zh-CN', { sensitivity: 'base', numeric: true })

function sortRecords(a: BenchmarkRecord, b: BenchmarkRecord, by: SortOrder) {
  let order = 0
  switch (by) {
    case 'recent': order = b.date.localeCompare(a.date); break
    case 'oldest': order = a.date.localeCompare(b.date); break
    case 'scoreDown': order = b.score - a.score; break
    case 'scoreUp': order = a.score - b.score; break
    case 'fastest': order = a.duration - b.duration; break
    case 'slowest': order = b.duration - a.duration; break
    case 'fewest': order = a.interventions - b.interventions; break
    case 'most': order = b.interventions - a.interventions; break
    case 'title': order = collator.compare(a.title, b.title); break
  }
  return order || b.date.localeCompare(a.date)
}

function normalize(value: string) {
  return value.normalize('NFKC').toLocaleLowerCase('zh-CN')
}

function FilterSelect({ label, value, options, placeholder, onChange }: {
  label: string
  value: string
  options: readonly string[]
  placeholder: string
  onChange: (next: string) => void
}) {
  return (
    <label className="rec-select">
      <span className="sr-only">{label}</span>
      <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map(item => <option key={item}>{item}</option>)}
      </select>
      <ChevronDown size={14} aria-hidden="true" />
    </label>
  )
}

function RecordRow({ record, open }: { record: BenchmarkRecord; open: () => void }) {
  return (
    <tr onClick={open}>
      <td className="rec-task">
        <button className="rec-title" type="button" onClick={event => { event.stopPropagation(); open() }}
          aria-label={`查看 ${record.title} 的详情`} title={record.title}>{record.title}</button>
        <div className="rec-task-meta">
          <span className="rec-id">{record.id}</span><SourceTag sample={record.isSample} />
          <time dateTime={record.date}>{record.date}</time>
        </div>
      </td>
      <td className="rec-agent">
        <div className="rec-agent-inner">
          <AgentMark name={record.agent} size={27} />
          <div className="rec-agent-copy"><strong title={record.agent}>{record.agent}</strong><small title={record.model}>{record.model}</small></div>
        </div>
      </td>
      <td className="rec-type"><span>{record.type}</span></td>
      <td className="rec-time rec-quantity"><span className="rec-mobile-label">耗时</span><b>{formatNumber(record.duration, 2)}</b><small> 分钟</small></td>
      <td className="rec-touches rec-quantity"><span className="rec-mobile-label">干预</span><b>{formatNumber(record.interventions, 0)}</b><small> 次</small></td>
      <td className="rec-accept"><StatusBadge status={record.status} /></td>
      <td className="rec-quality rec-quantity"><span className="rec-mobile-label">评分</span><b>{formatNumber(record.score, 1)}</b></td>
      <td className="rec-arrow" aria-hidden="true"><ChevronRight size={15} /></td>
    </tr>
  )
}

function PageControls({ current, total, onChange }: { current: number; total: number; onChange: (next: number) => void }) {
  const numbers = [...new Set([1, current - 1, current, current + 1, total])].filter(n => n >= 1 && n <= total).sort((a, b) => a - b)
  return (
    <nav className="rec-pager" aria-label="记录分页">
      <button type="button" aria-label="上一页" disabled={current === 1} onClick={() => onChange(current - 1)}><ChevronLeft size={15} /></button>
      {numbers.map((number, index) => (
        <span key={number} className="rec-page-item">
          {index > 0 && number - numbers[index - 1] > 1 && <span className="rec-ellipsis" aria-hidden="true">…</span>}
          <button type="button" aria-label={`第 ${number} 页`} aria-current={current === number ? 'page' : undefined}
            onClick={() => onChange(number)}>{number}</button>
        </span>
      ))}
      <button type="button" aria-label="下一页" disabled={current === total} onClick={() => onChange(current + 1)}><ChevronRight size={15} /></button>
    </nav>
  )
}

export function Records({ records, onOpen }: Props) {
  const searchId = useId()
  const region = useRef<HTMLElement>(null)
  const [query, setQuery] = useState('')
  const [agent, setAgent] = useState('')
  const [taskType, setTaskType] = useState('')
  const [status, setStatus] = useState('')
  const [order, setOrder] = useState<SortOrder>('recent')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const agents = useMemo(() => [...new Set(records.map(record => record.agent))].sort(collator.compare), [records])
  const filtered = useMemo(() => {
    const terms = normalize(query.trim()).split(/\s+/).filter(Boolean)
    return records.filter(record => {
      if ((agent && record.agent !== agent) || (taskType && record.type !== taskType) || (status && record.status !== status)) return false
      if (!terms.length) return true
      const text = normalize([record.title, record.id, record.agent, record.model, record.type, record.status, record.date,
        record.notes, record.isSample ? '模拟数据' : '个人记录'].join(' '))
      return terms.every(term => text.includes(term))
    }).reverse().sort((a, b) => sortRecords(a, b, order))
  }, [records, query, agent, taskType, status, order])
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const constrained = Boolean(query.trim() || agent || taskType || status)

  function reset() {
    setQuery('')
    setAgent('')
    setTaskType('')
    setStatus('')
    setPage(1)
  }

  function turnPage(next: number) {
    if (next === currentPage) return
    setPage(next)
    if (region.current && region.current.getBoundingClientRect().top < 0) {
      requestAnimationFrame(() => {
        region.current?.scrollIntoView({ block: 'start' })
        region.current?.querySelector<HTMLButtonElement>('.rec-title')?.focus({ preventScroll: true })
      })
    }
  }

  return (
    <section ref={region} className="rec-library panel" aria-label="评测记录库">
      <div className="rec-toolbar" role="search" aria-label="搜索和筛选评测记录">
        <div className="rec-search">
          <Search size={16} aria-hidden="true" />
          <label className="sr-only" htmlFor={searchId}>搜索记录</label>
          <input id={searchId} type="search" placeholder="搜索任务、Agent 或模型" autoComplete="off" value={query}
            onChange={event => { setQuery(event.target.value); setPage(1) }} />
          {query && <button type="button" aria-label="清空搜索" onClick={() => { setQuery(''); setPage(1); document.getElementById(searchId)?.focus() }}><X size={14} /></button>}
        </div>
        <FilterSelect label="筛选 Agent" value={agent} placeholder="全部 Agent" options={agent && !agents.includes(agent) ? [...agents, agent] : agents}
          onChange={value => { setAgent(value); setPage(1) }} />
        <FilterSelect label="筛选任务类型" value={taskType} placeholder="全部类型" options={TASK_TYPES}
          onChange={value => { setTaskType(value); setPage(1) }} />
        <FilterSelect label="筛选验收状态" value={status} placeholder="全部状态" options={STATUSES}
          onChange={value => { setStatus(value); setPage(1) }} />
        <label className="rec-select rec-sort"><span className="sr-only">排序方式</span>
          <ArrowDownWideNarrow size={15} aria-hidden="true" />
          <select aria-label="排序方式" value={order} onChange={event => { setOrder(event.target.value as SortOrder); setPage(1) }}>
            {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label>
      </div>
      {visible.length > 0 ? (
        <div className="rec-table-wrap">
          <table className="rec-table">
            <caption className="sr-only">工程评测记录，点击任务名称查看详情。</caption>
            <thead><tr>
              <th scope="col" className="rec-task">评测任务</th><th scope="col" className="rec-agent">Agent / 模型</th>
              <th scope="col" className="rec-type">任务类型</th><th scope="col" className="rec-time">耗时</th>
              <th scope="col" className="rec-touches">人工干预</th><th scope="col" className="rec-accept">验收状态</th>
              <th scope="col" className="rec-quality">质量评分</th><th scope="col" className="rec-arrow"><span className="sr-only">详情</span></th>
            </tr></thead>
            <tbody>{visible.map(record => <RecordRow key={record.id} record={record} open={() => onOpen(record)} />)}</tbody>
          </table>
        </div>
      ) : (
        <div className="rec-empty">
          {constrained ? <SearchX size={28} /> : <FolderOpen size={28} />}
          <h2>{constrained ? '没有符合条件的记录' : '暂无评测记录'}</h2>
          <p>{constrained ? '试试其他关键词，或清除筛选条件。' : '点击「添加记录」，保存第一条工程评测。'}</p>
          {constrained && <button type="button" className="btn btn-sm" onClick={reset}>清除条件</button>}
        </div>
      )}
      <div className="rec-table-footer">
        <div className="rec-results"><span aria-live="polite">共 <strong>{filtered.length}</strong> 条记录{constrained && ` · 总计 ${records.length} 条`}</span>
          {constrained && visible.length > 0 && <button className="rec-reset" type="button" onClick={reset}><RotateCcw size={13} />清除条件</button>}
        </div>
        {filtered.length > 0 && <div className="rec-paging">
          <label className="rec-page-size"><span>每页</span>
            <select aria-label="每页条数" value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1) }}>
              {[10, 20, 50].map(n => <option key={n} value={n}>{n} 条</option>)}
            </select>
          </label>
          <PageControls current={currentPage} total={totalPages} onChange={turnPage} />
        </div>}
      </div>
    </section>
  )
}
