import { useEffect, useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  ArrowLeftRight,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Home,
  Layers3,
  Menu,
  PanelLeft,
  Settings2,
  WalletCards,
  X,
} from 'lucide-react'
import type { BookId, Workspace } from '../core/storage'

export const pages = [
  { id: 'overview', label: '组合总览', icon: Home },
  { id: 'holdings', label: '我的持仓', icon: Layers3 },
  { id: 'transactions', label: '交易记录', icon: ArrowLeftRight },
  { id: 'analysis', label: '资产分析', icon: ChartNoAxesColumnIncreasing },
  { id: 'settings', label: '数据与设置', icon: Settings2 },
] as const
export type Page = (typeof pages)[number]['id']
export const currentPage = (): Page =>
  pages.find((p) => '#' + p.id === window.location.hash)?.id || 'overview'

export function Sidebar({
  workspace,
  page,
  open,
  onClose,
  onNavigate,
  onBook,
}: {
  workspace: Workspace
  page: Page
  open: boolean
  onClose: () => void
  onNavigate: (page: Page) => void
  onBook: (id: BookId) => void
}) {
  const sidebar = useRef<HTMLElement>(null)
  const bookList = useRef<HTMLDetailsElement>(null)
  const focusMainOnClose = useRef(false)

  useLayoutEffect(() => {
    if (!open || !sidebar.current) return
    const panel = sidebar.current
    const trigger = document.getElementById('workspace-menu-button')
    const workspace = trigger?.closest<HTMLElement>('.workspace')
    const previousInert = workspace?.inert || false
    const previousOverflow = document.body.style.overflow
    const compact = window.matchMedia('(max-width: 850px)')
    const focusSelection = () =>
      panel.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true })
    const closeOnDesktop = () => {
      if (!compact.matches) {
        focusMainOnClose.current = true
        onClose()
      }
    }
    focusMainOnClose.current = false
    if (workspace) workspace.inert = true
    document.body.style.overflow = 'hidden'
    focusSelection()
    // Visibility can still be transitioning on the first layout of the drawer.
    const frame = requestAnimationFrame(() => {
      if (!panel.contains(document.activeElement)) focusSelection()
    })
    compact.addEventListener('change', closeOnDesktop)
    closeOnDesktop()
    return () => {
      cancelAnimationFrame(frame)
      compact.removeEventListener('change', closeOnDesktop)
      if (workspace) workspace.inert = previousInert
      document.body.style.overflow = previousOverflow
      const destination = focusMainOnClose.current ? document.getElementById('main-content') : trigger
      destination?.focus({ preventScroll: true })
    }
  }, [open, onClose])

  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (bookList.current && !bookList.current.contains(event.target as Node)) bookList.current.open = false
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (bookList.current?.open) {
        bookList.current.open = false
        bookList.current.querySelector('summary')?.focus({ preventScroll: true })
      } else if (open) {
        focusMainOnClose.current = false
        onClose()
      }
    }
    window.addEventListener('pointerdown', dismiss)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('keydown', escape)
    }
  }, [open, onClose])

  function trapTab(event: ReactKeyboardEvent<HTMLElement>) {
    if (!open || event.key !== 'Tab') return
    const controls = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),summary'),
    ).filter(
      (element) => element.getClientRects().length && !element.closest('details:not([open]) .book-menu'),
    )
    const first = controls[0],
      last = controls.at(-1)
    if (event.shiftKey && document.activeElement === first && last) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last && first) {
      event.preventDefault()
      first.focus()
    }
  }
  function selectPage(target: Page) {
    if (open) focusMainOnClose.current = true
    onNavigate(target)
  }
  function closeDrawer() {
    focusMainOnClose.current = false
    onClose()
  }
  const nav = (p: (typeof pages)[number]) => (
    <a
      key={p.id}
      href={'#' + p.id}
      className={'nav-link' + (page === p.id ? ' active' : '')}
      aria-current={page === p.id ? 'page' : undefined}
      onClick={(e) => {
        e.preventDefault()
        selectPage(p.id)
      }}
    >
      <p.icon size={19} strokeWidth={1.75} />
      <span>{p.label}</span>
    </a>
  )
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="关闭导航"
          className="mobile-scrim"
          tabIndex={-1}
          onClick={closeDrawer}
        />
      )}
      <aside
        ref={sidebar}
        id="workspace-sidebar"
        role={open ? 'dialog' : undefined}
        aria-modal={open || undefined}
        aria-label="工作台导航"
        className={'sidebar' + (open ? ' mobile-open' : '')}
        onKeyDown={trapTab}
      >
        <div className="brand-row">
          <a
            className="brand"
            href="#overview"
            aria-label="Folio 组合总览"
            onClick={(e) => {
              e.preventDefault()
              selectPage('overview')
            }}
          >
            <img src="./folio-logo.png" alt="Folio." />
          </a>
          <button className="mobile-close" aria-label="收起侧栏" onClick={closeDrawer}>
            <X size={19} />
          </button>
        </div>
        <details ref={bookList} className="book-select">
          <summary aria-label="切换投资组合">
            <WalletCards size={17} />
            <span>{workspace[workspace.active].name}</span>
            <ChevronsUpDown size={14} />
          </summary>
          <div className="book-menu">
            {(['demo', 'personal'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (bookList.current) bookList.current.open = false
                  if (open) focusMainOnClose.current = true
                  onBook(id)
                }}
              >
                <span>
                  <strong>{workspace[id].name}</strong>
                  <small>{id === 'demo' ? '示例账本' : '个人账本'}</small>
                </span>
                {id === workspace.active && <Check size={15} />}
              </button>
            ))}
          </div>
        </details>
        <div className="nav-group-label">工作台</div>
        <nav className="main-nav" aria-label="主要导航">
          {pages.slice(0, 4).map(nav)}
        </nav>
        <div className="sidebar-bottom">
          <nav aria-label="工作区设置">{nav(pages[4])}</nav>
          <div className="identity">
            <span className="avatar">P</span>
            <div>
              <b>个人工作区</b>
              <small>本地账户</small>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}

export function Topbar({
  page,
  currency,
  issue,
  mobileOpen,
  onMenu,
  onCurrency,
}: {
  page: Page
  currency: string
  issue: boolean
  mobileOpen: boolean
  onMenu: () => void
  onCurrency: () => void
}) {
  return (
    <header className="topbar">
      <div className="crumb">
        <button
          id="workspace-menu-button"
          className="menu-btn"
          aria-label="打开导航"
          aria-expanded={mobileOpen}
          aria-controls="workspace-sidebar"
          aria-haspopup="dialog"
          onClick={onMenu}
        >
          <Menu size={19} />
        </button>
        <PanelLeft className="crumb-icon" size={15} />
        <span>工作台</span>
        <ChevronRight size={13} />
        <strong>{pages.find((p) => p.id === page)?.label}</strong>
      </div>
      <div className="topbar-meta">
        <span className={'save-status' + (issue ? ' issue' : '')}>
          <i />
          {issue ? '存储异常' : '本地已保存'}
        </span>
        <i className="bar-separator" />
        <button type="button" onClick={onCurrency} aria-label="查看记账币种">
          {currency}
          <ChevronDown size={13} />
        </button>
      </div>
    </header>
  )
}
