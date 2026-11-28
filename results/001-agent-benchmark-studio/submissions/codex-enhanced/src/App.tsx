import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, BarChart3, CalendarDays, Check, ChevronDown, ClipboardList, Columns2, Database, GitCompareArrows, Menu, Monitor, Plus, Search, X } from 'lucide-react'
import { addRecord, deleteRecord, loadRecords, STORAGE_KEY, updateRecord, type BenchmarkRecord } from './data'
import { inPeriod, PERIODS, type Period } from './analysis'
import { Modal } from './components/ui'
import { Overview } from './pages/Overview'
import { Records } from './pages/Records'
import { Compare } from './pages/Compare'
import { RecordDialog, type RecordDialogState } from './components/RecordDialog'
import brand from './assets/brand.png?inline'

const pages = {
  overview: { label: '评测总览', description: '跟踪工程任务的质量、效率与人工投入。', Icon: BarChart3 },
  records: { label: '任务记录', description: '检索、整理并维护每一次工程任务的评测结果。', Icon: ClipboardList },
  compare: { label: 'Agent 对比', description: '在相同任务类型下，比较两个 Agent 的质量与效率。', Icon: GitCompareArrows },
}
type Page = keyof typeof pages
type Source = 'all' | 'personal' | 'sample'
type ViewScope = { source: Source; period: Period }
const viewKey = 'agent-benchmark-studio.view.v1'
function readViewScope(): ViewScope {
  try {
    const value = JSON.parse(localStorage.getItem(viewKey) ?? 'null')
    if (value && ['all', 'personal', 'sample'].includes(value.source) && Object.hasOwn(PERIODS, value.period)) {
      return { source: value.source, period: value.period }
    }
  } catch { /* A fresh view still works if preferences are unreadable. */ }
  return { source: 'all', period: 'all' }
}

function currentPage(): Page {
  const path = window.location.hash.replace(/^#\/?/, '')
  return path === 'records' || path === 'compare' ? path : 'overview'
}

function Navigation({ page, onSelect }: { page: Page; onSelect?: () => void }) {
  return <nav className="main-nav" aria-label="工作空间导航">
    {(Object.keys(pages) as Page[]).map(key => {
      const { Icon, label } = pages[key]
      return <a href={'#/' + key} key={key} aria-current={page === key ? 'page' : undefined}
        className={page === key ? 'selected' : undefined} onClick={onSelect}>
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />{label}</a>
    })}
  </nav>
}

function Sidebar({ page }: { page: Page }) {
  return <aside className="sidebar">
    <a href="#/overview" className="brand" aria-label="Agent Benchmark Studio 首页">
      <img src={brand} width="45" height="45" alt="" /><span><small>Agent</small>Benchmark<br />Studio</span>
    </a>
    <div className="sidebar-navigation"><p>工作空间</p><Navigation page={page} /></div>
    <div className="workspace"><span className="workspace-icon"><Monitor size={20} strokeWidth={1.6} /></span>
      <div><strong>个人工作区</strong><small>本地存储</small></div></div>
  </aside>
}

function DateSelect({ period, onChange }: { period: Period; onChange: (period: Period) => void }) {
  return <label className="date-select">
    <CalendarDays size={16} aria-hidden="true" /><select value={period} aria-label="总览时间范围" onChange={event => onChange(event.target.value as Period)}>
      {(Object.entries(PERIODS) as [Period, string][]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select><ChevronDown size={14} aria-hidden="true" />
  </label>
}

export function App() {
  const [page, setPage] = useState<Page>(currentPage)
  const [store, setStore] = useState(loadRecords)
  const [scope, setScope] = useState(readViewScope)
  const { source, period } = scope
  const [dialog, setDialog] = useState<RecordDialogState | null>(null)
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState<{ text: string } | null>(null)
  const { records, error } = store
  const scoped = useMemo(() => source === 'all' ? records : records.filter(record => record.isSample === (source === 'sample')), [records, source])
  const overview = useMemo(() => inPeriod(scoped, period), [scoped, period])
  useEffect(() => {
    const navigate = () => { setPage(currentPage()); setMenu(false); setDialog(null); window.scrollTo(0, 0) }
    const syncStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setStore(loadRecords())
    }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('storage', syncStorage)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('storage', syncStorage)
    }
  }, [])
  useEffect(() => { document.title = pages[page].label + ' · Agent Benchmark Studio' }, [page])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3300)
    return () => window.clearTimeout(timer)
  }, [toast])

  function finish(next: BenchmarkRecord[], message: string) {
    setStore({ records: next, error: null })
    setDialog(null)
    setToast({ text: message })
  }
  function changeScope(change: Partial<ViewScope>) {
    const next = { ...scope, ...change }
    setScope(next)
    try { localStorage.setItem(viewKey, JSON.stringify(next)) }
    catch { setToast({ text: '筛选已应用，浏览器未能保存此设置' }) }
  }
  async function save(record: BenchmarkRecord, expected?: BenchmarkRecord) {
    const next = expected ? await updateRecord(expected, record) : await addRecord(record)
    finish(next, expected ? '记录已更新' : source === 'sample' ? '已保存到个人记录' : '记录已添加')
  }
  async function remove(record: BenchmarkRecord) { finish(await deleteRecord(record), '记录已删除') }
  const openRecord = (record: BenchmarkRecord) => setDialog({ mode: 'detail', record })
  const focusSearch = () => {
    window.location.hash = '/records'
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>('main input[type=search]')?.focus()))
  }

  return <div className="app-shell">
    <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus() }}>跳到主要内容</a>
    <Sidebar page={page} />
    <div className="app-column">
      <header className="topbar"><div className="breadcrumbs" aria-label="当前位置"><Columns2 size={16} strokeWidth={1.6} /><span>工作空间</span><i>/</i><strong>{pages[page].label}</strong></div>
        <div className="mobile-brand"><button className="icon-button" aria-label="打开导航" onClick={() => setMenu(true)}><Menu size={21} /></button>
          <a href="#/overview"><img src={brand} alt="" />Agent Benchmark Studio</a></div>
        <div className="topbar-tools"><label className="scope-select">
          <Database size={14} aria-hidden="true" /><select aria-label="工作区数据来源" value={source} onChange={event => changeScope({ source: event.target.value as Source })}>
            <option value="all">全部来源</option><option value="personal">个人记录</option><option value="sample">模拟数据</option>
          </select><ChevronDown size={12} aria-hidden="true" />
        </label><span className="local-indicator"><i />本地模式</span></div>
        <button className="icon-button mobile-search" aria-label="搜索任务记录" onClick={focusSearch}><Search size={19} /></button>
      </header>
      <main className="main" id="main" tabIndex={-1}>
        <div className="page-heading"><div><h1>{pages[page].label}</h1><p>{pages[page].description}</p></div>
          <div className="page-actions">{page === 'overview' && <DateSelect period={period} onChange={period => changeScope({ period })} />}
            <button type="button" className="btn btn-primary new-record" onClick={() => setDialog({ mode: 'add' })}><Plus size={19} strokeWidth={2} />添加记录</button>
          </div>
        </div>
        {error && <div className="storage-alert" role="alert"><AlertCircle size={18} /><span>{error}</span><button type="button" className="btn btn-sm" onClick={() => setStore(loadRecords())}>重新读取</button></div>}
        {page === 'overview' ? <Overview records={overview} onOpen={openRecord} /> : page === 'records' ? <Records records={scoped} onOpen={openRecord} /> : <Compare records={scoped} />}
      </main>
    </div>
    {menu && <Modal title="工作空间" onClose={() => setMenu(false)}><div className="mobile-nav"><Navigation page={page} onSelect={() => setMenu(false)} /></div></Modal>}
    {dialog && <RecordDialog state={dialog} records={records} onChange={setDialog} onClose={() => setDialog(null)} onSave={save} onDelete={remove} />}
    {toast && <div className="toast" role="status"><Check size={16} />{toast.text}<button type="button" aria-label="关闭提示" onClick={() => setToast(null)}><X size={14} /></button></div>}
  </div>
}
