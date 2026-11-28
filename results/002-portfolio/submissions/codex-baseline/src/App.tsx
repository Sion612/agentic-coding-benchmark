import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowLeftRight,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronDown,
  ChevronRight,
  Layers3,
  Menu,
  PanelLeft,
  Plus,
  Settings2,
  UserRound,
  X,
} from 'lucide-react'
import { calculate } from './domain/ledger'
import { download, importBook } from './domain/files'
import { longDate, pageNames, today } from './domain/model'
import type { Book, Entry, Page, Workspace } from './domain/model'
import { storageKey, useWorkspace } from './domain/storage'
import type { Change, SaveBook } from './domain/storage'
import { AllocationPanel, TrendPanel } from './components/Charts'
import { ErrorLine, Modal } from './components/UI'
import { HoldingsView, Metrics, TopHoldings } from './components/PortfolioPanels'
import { TradeDialog } from './components/TradeDialog'
import { DetailDialog } from './components/DetailDialog'
import { BookDialog, ExportDialog, WorkspaceDialog } from './components/WorkspaceDialogs'
import { Analysis } from './screens/Analysis'
import { DataView } from './screens/Data'
import { Ledger } from './screens/Ledger'

type Overlay =
  | { kind: 'trade'; entry?: Entry; symbol?: string; revision: number; bookId: string }
  | { kind: 'detail'; symbol: string; revision: number; bookId: string }
  | { kind: 'export' | 'switch' | 'nav' }
  | { kind: 'book'; mode: 'create' | 'import' | 'rename'; imported?: Book; revision: number; bookId: string }
const navItems = [
  { page: 'overview', icon: Layers3 },
  { page: 'holdings', icon: BriefcaseBusiness },
  { page: 'ledger', icon: ArrowLeftRight },
  { page: 'analysis', icon: ChartNoAxesColumnIncreasing },
] as const
function getPage(): Page {
  const value = window.location.hash.slice(1)
  return Object.hasOwn(pageNames, value) ? (value as Page) : 'overview'
}
function NavLinks({ page, close }: { page: Page; close: () => void }) {
  return (
    <nav aria-label="主导航">
      {navItems.map(({ page: key, icon: Icon }) => (
        <a
          key={key}
          href={'#' + key}
          onClick={close}
          className={'nav-link' + (page === key ? ' active' : '')}
          aria-current={page === key ? 'page' : undefined}
          title={pageNames[key]}
        >
          <Icon />
          <span>{pageNames[key]}</span>
        </a>
      ))}
    </nav>
  )
}
function Recovery({ error }: { error: string }) {
  const [message, setMessage] = useState(error)
  return (
    <main className="recovery">
      <img src="./assets/folio-mark.png" alt="Folio" />
      <h1>工作区暂时无法打开</h1>
      <p>你可以保存原始数据，或选择有效的组合备份恢复工作区。</p>
      <ErrorLine message={message} />
      <button
        className="button"
        onClick={() => {
          try {
            const raw = localStorage.getItem(storageKey)
            if (!raw) throw new Error('当前地址没有可下载的原始数据。')
            download('Folio-原始工作区.json', raw, 'application/json')
          } catch (e) {
            setMessage(e instanceof Error ? e.message : '无法读取存储。')
          }
        }}
      >
        下载原始数据
      </button>
      <label className="button primary file-label">
        选择备份恢复
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            try {
              const book = await importBook(file)
              if (!window.confirm('用备份「' + book.name + '」替换当前无法载入的工作区？请先下载原始数据。'))
                return
              localStorage.setItem(
                storageKey,
                JSON.stringify({ version: 1, revision: 0, active: book.id, books: [book] }),
              )
              location.reload()
            } catch (err) {
              setMessage(err instanceof Error ? err.message : '恢复失败。')
            }
          }}
        />
      </label>
    </main>
  )
}
function Shell({ state, change }: { state: Workspace; change: Change }) {
  const [page, setPage] = useState<Page>(getPage)
  const [overlay, setOverlay] = useState<Overlay | null>(null),
    [collapsed, setCollapsed] = useState(false)
  const [toast, setToast] = useState<{ text: string } | null>(null)
  const [day, setDay] = useState(today)
  const book = state.books.find((b) => b.id === state.active)!
  const portfolio = useMemo(() => calculate(book, day), [book, day])
  useEffect(() => {
    function navigate() {
      setPage(getPage())
      setOverlay(null)
      window.scrollTo(0, 0)
    }
    function clock() {
      setDay(today())
    }
    const timer = window.setInterval(clock, 60000)
    window.addEventListener('hashchange', navigate)
    window.addEventListener('focus', clock)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('focus', clock)
      window.clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    document.title = pageNames[page] + ' · Folio'
  }, [page])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(null), 3600)
      return () => clearTimeout(id)
    }
  }, [toast])
  const close = useCallback(() => setOverlay(null), [])
  const notify = (message: string) => setToast({ text: message })
  const done = (message: string) => {
    close()
    notify(message)
  }
  const save: SaveBook = (edit, expected) =>
    change((s) => {
      if (s.active !== book.id) throw new Error('当前组合已改变，请刷新后重试。')
      return { ...s, books: s.books.map((b) => (b.id === book.id ? edit(b) : b)) }
    }, expected)
  const context = { revision: state.revision, bookId: book.id }
  const add = (entry?: Entry, symbol?: string) => setOverlay({ kind: 'trade', entry, symbol, ...context })
  const detail = (symbol: string) => setOverlay({ kind: 'detail', symbol, ...context })
  const bookDialog = (mode: 'create' | 'rename' | 'import', imported?: Book) =>
    setOverlay({ kind: 'book', mode, imported, ...context })
  const activeOverlay = overlay && (!('bookId' in overlay) || overlay.bookId === book.id) ? overlay : null
  const selectedHolding =
    activeOverlay?.kind === 'detail'
      ? portfolio.holdings.find((h) => h.symbol === activeOverlay.symbol)
      : undefined
  const dataNav = (
    <a
      className={'nav-link data-link' + (page === 'data' ? ' active' : '')}
      href="#data"
      onClick={close}
      aria-current={page === 'data' ? 'page' : undefined}
      title="数据管理"
    >
      <Settings2 />
      <span>数据管理</span>
    </a>
  )
  return (
    <div className={'app' + (collapsed ? ' collapsed' : '')}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        跳至主要内容
      </a>
      <aside className="sidebar">
        <a className="brand" href="#overview" aria-label="Folio 资产总览">
          <img src="./assets/folio-mark.png" alt="" />
          <b>Folio</b>
        </a>
        <div className="nav-group">
          <div className="nav-caption">工作空间</div>
          <NavLinks page={page} close={close} />
        </div>
        <div className="sidebar-bottom">
          {dataNav}
          <button
            className="workspace-button"
            aria-label="切换工作空间"
            onClick={() => setOverlay({ kind: 'switch' })}
          >
            <span className="avatar">
              <UserRound size={18} />
            </span>
            <span className="workspace-name">
              <b>个人工作空间</b>
              <small>本地存储 · 仅此设备</small>
            </span>
            <ChevronDown size={15} />
          </button>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="rail-toggle icon-button"
              aria-label={collapsed ? '展开侧栏' : '收起侧栏'}
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft size={17} />
            </button>
            <button
              className="mobile-toggle icon-button"
              aria-label="打开导航"
              onClick={() => setOverlay({ kind: 'nav' })}
            >
              <Menu size={20} />
            </button>
            <span>工作台</span>
            <ChevronRight size={13} />
            <b>{pageNames[page]}</b>
          </div>
          <div className="top-meta">
            <span className="status">
              <i />
              本地模式
            </span>
            <i className="meta-divider" />
            <span className="date">
              <CalendarDays size={15} />
              {longDate(day)}
            </span>
          </div>
        </header>
        <main id="main-content" className="content" tabIndex={-1}>
          <div className="page-head">
            <div>
              <h1>{page === 'overview' ? '投资组合总览' : pageNames[page]}</h1>
              <div className="page-sub">
                <button onClick={() => setOverlay({ kind: 'switch' })} title="切换投资组合">
                  {book.name}
                  <ChevronDown size={12} />
                </button>
                <i />
                美元计价
              </div>
            </div>
            {page !== 'data' && (
              <div className="page-actions">
                <button className="button export-button" onClick={() => setOverlay({ kind: 'export' })}>
                  <ArrowDownToLine size={16} />
                  导出
                </button>
                <button className="button primary" onClick={() => add()}>
                  <Plus size={18} />
                  记录交易
                </button>
              </div>
            )}
          </div>
          <div className="page-stack" key={book.id + page}>
            {page === 'overview' && (
              <>
                <Metrics portfolio={portfolio} />
                <div className="chart-grid">
                  <TrendPanel portfolio={portfolio} />
                  <AllocationPanel slices={portfolio.slices} />
                </div>
                <TopHoldings
                  portfolio={portfolio}
                  details={detail}
                  all={() => {
                    location.hash = 'holdings'
                  }}
                  add={() => add()}
                />
              </>
            )}
            {page === 'holdings' && <HoldingsView portfolio={portfolio} details={detail} add={() => add()} />}
            {page === 'ledger' && <Ledger book={book} edit={(t) => add(t)} add={() => add()} />}
            {page === 'analysis' && <Analysis portfolio={portfolio} />}
            {page === 'data' && (
              <DataView
                book={book}
                restore={(b) => bookDialog('import', b)}
                create={() => bookDialog('create')}
                rename={() => bookDialog('rename')}
                switcher={() => setOverlay({ kind: 'switch' })}
                notify={notify}
              />
            )}
          </div>
        </main>
      </div>
      {activeOverlay?.kind === 'trade' && (
        <TradeDialog
          key={book.id + (activeOverlay.entry?.id ?? 'new')}
          book={book}
          portfolio={portfolio}
          existing={activeOverlay.entry}
          initialSymbol={activeOverlay.symbol}
          revision={activeOverlay.revision}
          save={save}
          close={close}
          done={done}
        />
      )}
      {activeOverlay?.kind === 'detail' && selectedHolding && (
        <DetailDialog
          book={book}
          holding={selectedHolding}
          revision={activeOverlay.revision}
          save={save}
          close={close}
          done={done}
          trade={() => add(undefined, selectedHolding.symbol)}
        />
      )}
      {activeOverlay?.kind === 'export' && <ExportDialog book={book} close={close} done={done} />}
      {activeOverlay?.kind === 'book' && (
        <BookDialog
          mode={activeOverlay.mode}
          imported={activeOverlay.imported}
          book={book}
          revision={activeOverlay.revision}
          change={change}
          close={close}
          done={(msg) => {
            done(msg)
            if (activeOverlay.mode !== 'rename') location.hash = 'overview'
          }}
        />
      )}
      {activeOverlay?.kind === 'switch' && (
        <WorkspaceDialog
          state={state}
          change={change}
          create={() => bookDialog('create')}
          close={close}
          done={done}
        />
      )}
      {activeOverlay?.kind === 'nav' && (
        <Modal title="工作台" close={close}>
          <div className="mobile-nav">
            <NavLinks page={page} close={close} />
            {dataNav}
            <button className="nav-link" onClick={() => setOverlay({ kind: 'switch' })}>
              <UserRound />
              个人工作空间
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>
            <Check size={14} />
          </span>
          {toast.text}
          <button aria-label="关闭提示" onClick={() => setToast(null)}>
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
export default function App() {
  const { state, error, change } = useWorkspace()
  return state ? <Shell state={state} change={change} /> : <Recovery error={error} />
}
