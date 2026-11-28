import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ArrowRight, Check, CheckCircle2, Coins, Download, Plus, Tag, X } from 'lucide-react'
import { emptyPortfolio, latestDate, snapshot, validatePortfolio } from './core/ledger'
import type { Portfolio, Transaction } from './core/ledger'
import { createDemo } from './core/seed'
import {
  currencyNames,
  dateText,
  errorText,
  money,
  shortDate,
  transactionCash,
  txLabels,
} from './core/presentation'
import {
  downloadFile,
  encodeBackup,
  exportTransactionsCsv,
  loadWorkspace,
  saveWorkspace,
  STORAGE_KEY,
  withStorageLock,
} from './core/storage'
import type { BookId, Workspace } from './core/storage'
import { AnalysisPage, AssetDetail, HoldingsPage, Overview } from './components/Positions'
import { TransactionsPage } from './components/Transactions'
import { Modal, QuoteEditor, TransactionEditor } from './components/Editors'
import { ConfirmDialog, ExportDialog, ImportDialog, SettingsPage } from './components/Settings'
import { currentPage, pages, Sidebar, Topbar } from './components/Shell'
import type { Page } from './components/Shell'
import { AssetIcon } from './components/Primitives'

type Dialog =
  | { kind: 'trade'; tx?: Transaction; symbol?: string }
  | { kind: 'quote' | 'asset'; symbol: string }
  | { kind: 'export' | 'reset' | 'currency' | 'pickQuote' }
  | { kind: 'import'; data: Portfolio }
  | { kind: 'remove'; tx: Transaction }

const captions: Partial<Record<Page, string>> = {
  holdings: '查看资产市值、持仓成本与浮动盈亏',
  transactions: '按时间查看和管理组合的全部资金变动',
  analysis: '查看资产配置与收益构成',
  settings: '管理组合信息、本地存储与数据备份',
}

export function App({ initial, initialIssue }: { initial: Workspace; initialIssue?: string }) {
  const [workspace, setWorkspace] = useState(initial)
  const [page, setPage] = useState<Page>(currentPage)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [message, setMessage] = useState<{ text: string; problem?: boolean } | null>(null)
  const [storageIssue, setStorageIssue] = useState(initialIssue || '')
  const bookId = workspace.active
  const portfolio = workspace[bookId]
  const summary = useMemo(() => snapshot(portfolio), [portfolio])
  const position = dialog?.kind === 'asset' && summary.positions.find((p) => p.symbol === dialog.symbol)
  const closeMenu = useCallback(() => setMobileOpen(false), [])
  const close = useCallback(() => setDialog(null), [])
  const notify = (text: string, problem = false) => setMessage({ text, problem })
  useEffect(() => {
    const syncRoute = () => {
      setPage(currentPage())
      setMobileOpen(false)
      setDialog(null)
      window.scrollTo(0, 0)
    }
    const syncData = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return
      setDialog(null)
      try {
        setWorkspace(loadWorkspace())
        setStorageIssue('')
        setMessage({ text: '已载入其他标签页的最新数据。' })
      } catch (err) {
        setStorageIssue(errorText(err))
      }
    }
    window.addEventListener('hashchange', syncRoute)
    window.addEventListener('storage', syncData)
    return () => {
      window.removeEventListener('hashchange', syncRoute)
      window.removeEventListener('storage', syncData)
    }
  }, [])
  useEffect(() => {
    document.title = (pages.find((p) => p.id === page)?.label || '') + ' · Folio'
  }, [page])
  useEffect(() => {
    if (message === null) return
    const id = window.setTimeout(() => setMessage(null), message.problem ? 7000 : 3400)
    return () => window.clearTimeout(id)
  }, [message])
  const navigate = (target: Page) => {
    closeMenu()
    close()
    if (currentPage() !== target || !window.location.hash) window.location.hash = target
    setPage(target)
    window.scrollTo(0, 0)
  }
  async function persist(next: Workspace) {
    try {
      await withStorageLock(() => saveWorkspace(next, workspace))
      setWorkspace(next)
      setStorageIssue('')
    } catch (err) {
      setStorageIssue(errorText(err))
      throw err
    }
  }
  async function savePortfolio(p: Portfolio, success: string) {
    validatePortfolio(p)
    await persist({ ...workspace, [bookId]: p })
    notify(success)
  }
  const switchBook = async (id: BookId) => {
    try {
      if (id !== bookId) await persist({ ...workspace, active: id })
      navigate('overview')
    } catch (err) {
      notify(errorText(err), true)
    }
  }
  const trade = () => setDialog({ kind: 'trade' })
  const openAsset = (symbol: string) => setDialog({ kind: 'asset', symbol })
  const doExport = (format: 'json' | 'csv') => {
    const safeName = portfolio.name.replace(/[<>:"/\\|?*]/gu, '_')
    downloadFile(
      'Folio-' + safeName + '-' + latestDate(portfolio) + '.' + format,
      format === 'json' ? encodeBackup(portfolio) : exportTransactionsCsv(portfolio),
      format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8',
    )
    notify(format === 'json' ? '组合备份已导出。' : '交易明细已导出。')
  }
  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        跳至主要内容
      </a>
      <Sidebar
        workspace={workspace}
        page={page}
        open={mobileOpen}
        onClose={closeMenu}
        onNavigate={navigate}
        onBook={switchBook}
      />
      <div className="workspace">
        <Topbar
          page={page}
          mobileOpen={mobileOpen}
          currency={portfolio.currency}
          issue={!!storageIssue}
          onMenu={() => setMobileOpen(true)}
          onCurrency={() => setDialog({ kind: 'currency' })}
        />
        <main id="main-content" tabIndex={-1}>
          <div className="page-heading">
            <div>
              <h1>{pages.find((p) => p.id === page)?.label}</h1>
              <p>
                {page === 'overview' ? (
                  <>
                    {portfolio.name}
                    <i />
                    数据截至 {dateText(summary.date)}
                  </>
                ) : (
                  captions[page]
                )}
              </p>
            </div>
            {page !== 'settings' && (
              <div className="page-actions">
                {page === 'holdings' && portfolio.assets.length > 0 ? (
                  <button type="button" className="btn" onClick={() => setDialog({ kind: 'pickQuote' })}>
                    <Tag size={16} />
                    更新报价
                  </button>
                ) : (
                  <button type="button" className="btn" onClick={() => setDialog({ kind: 'export' })}>
                    <Download size={16} />
                    导出
                  </button>
                )}
                <button type="button" className="btn primary" onClick={trade}>
                  <Plus size={17} />
                  记录交易
                </button>
              </div>
            )}
          </div>
          {storageIssue && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <span>{storageIssue}</span>
              <button className="text-action" onClick={() => window.location.reload()}>
                重新读取
              </button>
            </div>
          )}
          <div key={bookId} className="page-content">
            {page === 'overview' && (
              <Overview
                portfolio={portfolio}
                summary={summary}
                onOpen={openAsset}
                onTrade={trade}
                onHoldings={() => navigate('holdings')}
                onAnalysis={() => navigate('analysis')}
              />
            )}
            {page === 'holdings' && (
              <HoldingsPage portfolio={portfolio} summary={summary} onOpen={openAsset} onTrade={trade} />
            )}
            {page === 'transactions' && (
              <TransactionsPage
                portfolio={portfolio}
                onEdit={(tx) => setDialog({ kind: 'trade', tx })}
                onDelete={(tx) => setDialog({ kind: 'remove', tx })}
                onTrade={trade}
              />
            )}
            {page === 'analysis' && (
              <AnalysisPage portfolio={portfolio} summary={summary} onOpen={openAsset} />
            )}
            {page === 'settings' && (
              <SettingsPage
                key={portfolio.name + portfolio.currency}
                portfolio={portfolio}
                active={bookId}
                onSave={(p) => savePortfolio(p, '组合设置已保存。')}
                onExport={() => setDialog({ kind: 'export' })}
                onImport={(data) => setDialog({ kind: 'import', data })}
                onReset={() => setDialog({ kind: 'reset' })}
                onPersonal={() => switchBook('personal')}
              />
            )}
          </div>
        </main>
      </div>
      {dialog?.kind === 'trade' && (
        <TransactionEditor
          portfolio={portfolio}
          initial={dialog.tx}
          presetSymbol={dialog.symbol}
          onSave={(p) => savePortfolio(p, '交易已保存，组合估值已更新。')}
          onClose={close}
        />
      )}
      {dialog?.kind === 'quote' && (
        <QuoteEditor
          portfolio={portfolio}
          symbol={dialog.symbol}
          onSave={(p) => savePortfolio(p, '报价已保存，估值已重新计算。')}
          onClose={close}
        />
      )}
      {dialog?.kind === 'asset' && position && (
        <AssetDetail
          portfolio={portfolio}
          position={position}
          onClose={close}
          onQuote={() => setDialog({ kind: 'quote', symbol: position.symbol })}
          onTrade={() => setDialog({ kind: 'trade', symbol: position.symbol })}
        />
      )}
      {dialog?.kind === 'pickQuote' && (
        <Modal title="选择要更新的资产" onClose={close}>
          <div className="picker-list">
            {portfolio.assets.map((a) => (
              <button
                type="button"
                onClick={() => setDialog({ kind: 'quote', symbol: a.symbol })}
                key={a.symbol}
              >
                <AssetIcon symbol={a.symbol} category={a.category} />
                <span>
                  <b>{a.symbol}</b>
                  <small>{a.name}</small>
                </span>
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {dialog?.kind === 'export' && (
        <ExportDialog portfolio={portfolio} onClose={close} onExport={doExport} />
      )}
      {dialog?.kind === 'import' && (
        <ImportDialog
          targetName={portfolio.name}
          candidate={dialog.data}
          onSave={(p) => savePortfolio(p, '组合备份已恢复。')}
          onClose={close}
        />
      )}
      {dialog?.kind === 'remove' && (
        <ConfirmDialog
          title="删除这笔交易？"
          description={
            shortDate(dialog.tx.date) +
            ' · ' +
            txLabels[dialog.tx.type] +
            ' · ' +
            (dialog.tx.symbol || '现金') +
            ' · ' +
            money(transactionCash(dialog.tx), portfolio.currency, true) +
            '。删除后将重新计算持仓和现金。'
          }
          label="删除交易"
          onClose={close}
          onConfirm={() =>
            savePortfolio(
              { ...portfolio, transactions: portfolio.transactions.filter((tx) => tx.id !== dialog.tx.id) },
              '交易已删除。',
            )
          }
        />
      )}
      {dialog?.kind === 'reset' && (
        <ConfirmDialog
          title={bookId === 'demo' ? '还原示例组合？' : '清空当前组合？'}
          description={'这将替换「' + portfolio.name + '」中的所有交易和报价。你可以先导出 JSON 备份。'}
          label={bookId === 'demo' ? '还原示例' : '确认清空'}
          onConfirm={() =>
            savePortfolio(
              bookId === 'demo' ? createDemo() : emptyPortfolio(portfolio.name, portfolio.currency),
              '组合已更新。',
            )
          }
          onClose={close}
        />
      )}
      {dialog?.kind === 'currency' && (
        <Modal title="记账币种" description="本组合的交易、报价、收益与图表均以此币种计量。" onClose={close}>
          <div className="currency-selected">
            <span className="option-icon">
              <Coins size={22} />
            </span>
            <div>
              <strong>{portfolio.currency}</strong>
              <small>{currencyNames[portfolio.currency]}</small>
            </div>
            <Check size={18} />
          </div>
          <div className="dialog-actions">
            <button className="btn" onClick={close}>
              关闭
            </button>
            <button className="btn primary" onClick={() => navigate('settings')}>
              组合设置
              <ArrowRight size={15} />
            </button>
          </div>
        </Modal>
      )}
      {message && (
        <div className={'toast' + (message.problem ? ' problem' : '')} role="status">
          {message.problem ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} aria-label="关闭提示">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
