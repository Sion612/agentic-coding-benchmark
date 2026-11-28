import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Check,
  ChevronRight,
  ClipboardList,
  Columns2,
  Database,
  HardDrive,
  Plus,
  Scale,
} from 'lucide-react'
import { distinctAgents, localDate, type SourceFilter, type TaskRecord } from './model.ts'
import { useRecordStore } from './storage.ts'
import { Overview } from './Overview.tsx'
import { RecordsPage } from './Records.tsx'
import { Comparison } from './Comparison.tsx'
import { DeleteDialog, RecordDetail, RecordForm } from './RecordDialogs.tsx'
import { Select } from './ui.tsx'

const navigation = [
  { id: 'overview', name: '评测总览', icon: BarChart3 },
  { id: 'records', name: '评测记录', icon: ClipboardList },
  { id: 'compare', name: 'Agent 对比', icon: Scale },
] as const
type Page = (typeof navigation)[number]['id']
type Overlay = { kind: 'detail' | 'edit' | 'delete'; record: TaskRecord } | { kind: 'new' } | null
function currentPage(): Page {
  return navigation.find((n) => '#' + n.id === window.location.hash)?.id ?? 'overview'
}
function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>
        Agent Benchmark
        <br />
        <b>Studio</b>
      </span>
    </span>
  )
}
function Navigation({ page, mobile = false }: { page: Page; mobile?: boolean }) {
  return (
    <nav className={mobile ? 'mobile-nav' : 'side-nav'} aria-label={mobile ? '移动端导航' : '主导航'}>
      {navigation.map((n) => (
        <a
          key={n.id}
          href={'#' + n.id}
          className={page === n.id ? 'active' : ''}
          aria-current={page === n.id ? 'page' : undefined}
        >
          <n.icon size={19} strokeWidth={1.65} />
          <span>{n.name}</span>
        </a>
      ))}
    </nav>
  )
}
export default function App() {
  const store = useRecordStore()
  const [page, setPage] = useState<Page>(currentPage)
  const [source, setSource] = useState<SourceFilter>('all')
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [notice, setNotice] = useState('')
  const visible = useMemo(
    () => (source === 'all' ? store.records : store.records.filter((r) => r.source === source)),
    [store.records, source],
  )
  const agents = useMemo(() => distinctAgents(store.records), [store.records])
  const dates = useMemo(() => visible.map((r) => r.date).sort(), [visible])
  const mockCount = visible.filter((r) => r.source === 'sample').length
  const provenance = !visible.length
    ? '0 条记录'
    : mockCount
      ? '含 ' + mockCount + ' 条模拟数据'
      : visible.length + ' 条实测数据'
  const dateRange = dates.length
    ? [dates[0], dates[dates.length - 1]]
        .filter((s, i, all) => all.indexOf(s) === i)
        .map((d) => d.replaceAll('-', '.'))
        .join(' — ')
    : '暂无评测日期'
  const name = navigation.find((n) => n.id === page)!.name
  useEffect(() => {
    const update = () => {
      setPage(currentPage())
      setOverlay(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    document.title = name + ' · Agent Benchmark Studio'
  }, [name])
  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 3000)
    return () => window.clearTimeout(timeout)
  }, [notice])
  const detail = (record: TaskRecord) => setOverlay({ kind: 'detail', record })
  const add = () => setOverlay({ kind: 'new' })
  const close = () => setOverlay(null)
  const go = (target: Page) => {
    window.location.hash = target
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand-link" href="#overview" aria-label="Agent Benchmark Studio 首页">
          <Brand />
        </a>
        <Navigation page={page} />
        <div className="local-workspace">
          <span className="disk-icon">
            <Database size={20} />
          </span>
          <div>
            <strong>本地工作区</strong>
            <small>
              <i className={store.issue ? 'warning-dot' : ''} />
              {store.loading ? '正在读取' : store.issue ? '存储需要检查' : '已保存至此浏览器'}
            </small>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <div className="topbar">
          <div className="breadcrumb">
            <Columns2 size={16} strokeWidth={1.65} />
            <span>工作台</span>
            <ChevronRight size={13} />
            <b>{name}</b>
          </div>
          <a href="#overview" className="mobile-brand" aria-label="Agent Benchmark Studio 首页">
            <Brand />
          </a>
          <div className="clock">
            <HardDrive size={15} />
            <span>本地</span>
            <i /> <time>{localDate().replaceAll('-', '.')}</time>
          </div>
        </div>
        <main id="main" data-ready={!store.loading}>
          <header className="page-header">
            <div>
              <h1>{name}</h1>
              <div className="page-subtitle">
                {store.loading ? (
                  '正在读取本地记录…'
                ) : page === 'overview' ? (
                  <>
                    <span className="range">{dateRange}</span>
                    <i />
                    <span>{provenance}</span>
                  </>
                ) : page === 'records' ? (
                  <>
                    <span>共 {visible.length} 条评测记录</span>
                    <i />
                    <span>{mockCount} 条模拟数据</span>
                  </>
                ) : (
                  <span>比较质量、验收与执行成本</span>
                )}
              </div>
            </div>
            <div className="header-actions">
              <Select label="数据来源筛选" value={source} onChange={(s) => setSource(s as SourceFilter)}>
                <option value="all">全部来源</option>
                <option value="measured">仅实测数据</option>
                <option value="sample">仅模拟数据</option>
              </Select>
              <button type="button" className="primary-button" onClick={add}>
                <Plus size={17} />
                添加记录
              </button>
            </div>
          </header>
          {store.issue && (
            <div className="storage-alert" role="alert">
              <AlertTriangle size={17} />
              {store.issue}
            </div>
          )}
          {!store.loading && page === 'overview' && (
            <Overview
              records={visible}
              onOpen={detail}
              onRecords={() => go('records')}
              onCompare={() => go('compare')}
              onAdd={add}
            />
          )}
          {!store.loading && page === 'records' && (
            <RecordsPage key={source} records={visible} onOpen={detail} onAdd={add} />
          )}
          {!store.loading && page === 'compare' && (
            <Comparison records={visible} agents={agents} onAdd={add} />
          )}
        </main>
      </div>
      <Navigation page={page} mobile />
      {overlay?.kind === 'detail' && (
        <RecordDetail
          record={overlay.record}
          onClose={close}
          onEdit={() => setOverlay({ kind: 'edit', record: overlay.record })}
          onDelete={() => setOverlay({ kind: 'delete', record: overlay.record })}
        />
      )}
      {(overlay?.kind === 'edit' || overlay?.kind === 'new') && (
        <RecordForm
          original={overlay.kind === 'edit' ? overlay.record : null}
          records={store.records}
          source={source === 'sample' ? 'sample' : 'measured'}
          onClose={() => (overlay.kind === 'edit' ? detail(overlay.record) : close())}
          onSave={async (next) => {
            await store.change(overlay.kind === 'edit' ? overlay.record : null, next)
            setNotice(overlay.kind === 'edit' ? '记录已更新' : '记录已添加')
            detail(next)
          }}
        />
      )}
      {overlay?.kind === 'delete' && (
        <DeleteDialog
          record={overlay.record}
          onCancel={() => detail(overlay.record)}
          onDelete={async () => {
            await store.change(overlay.record, null)
            setNotice('记录已删除')
            close()
          }}
        />
      )}
      {notice && (
        <div role="status" className="toast">
          <Check size={16} />
          {notice}
        </div>
      )}
    </div>
  )
}
