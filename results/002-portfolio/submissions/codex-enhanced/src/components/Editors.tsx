import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Check, PencilLine, X } from 'lucide-react'
import { snapshot, today, transactionCashFlow } from '../core/ledger'
import type { AssetClass, Portfolio, Transaction, TxType } from '../core/ledger'
import './Editors.css'

type ModalProps = {
  title: string
  description?: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
}

const focusable = [
  'button:not(:disabled)',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  'a[href]',
  '[tabindex]',
].join(',')

export function Modal({ title, description, children, onClose, wide = false }: ModalProps) {
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const pressedBackdrop = useRef(false)

  useLayoutEffect(() => {
    const dialog = dialogRef.current!
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    headingRef.current?.focus({ preventScroll: true })
    return () => {
      dialog.close()
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])

  function keepFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return
    const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(focusable)).filter(
      (element) => element.tabIndex >= 0 && element.getClientRects().length > 0,
    )
    const first = elements[0]
    const last = elements.at(-1)
    if (!first || !last) return
    if (
      event.shiftKey &&
      (document.activeElement === first || document.activeElement === headingRef.current)
    ) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`folio-modal${wide ? ' folio-modal-wide' : ''}`}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={keepFocus}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) onClose()
        pressedBackdrop.current = false
      }}
    >
      <div className="modal-content">
        <header className="modal-heading">
          <div>
            <h2 ref={headingRef} id={titleId} tabIndex={-1}>
              {title}
            </h2>
            {description && <p id={descriptionId}>{description}</p>}
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="关闭窗口">
            <X size={19} />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}

const TX_LABEL: Record<TxType, string> = {
  buy: '买入',
  sell: '卖出',
  dividend: '分红',
  deposit: '入金',
  withdraw: '出金',
}
const CATEGORY_LABEL: Record<AssetClass, string> = {
  stock: '股票',
  etf: 'ETF 基金',
  crypto: '加密资产',
  bond: '债券',
  other: '其他资产',
}
const NEW_ASSET = '__folio_new_asset__'
const UNSPECIFIED = ''
const decimalFormat = new Intl.NumberFormat('en-US', { useGrouping: false, maximumFractionDigits: 8 })

function numberInput(value?: number) {
  return value === undefined ? '' : decimalFormat.format(value)
}

type EditorBase = {
  portfolio: Portfolio
  onSave: (candidate: Portfolio) => void | Promise<void>
  onClose: () => void
}
type FormProblem = { message: string; field?: string }

function money(value: number, currency: Portfolio['currency'], signed = false) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: signed ? 'exceptZero' : 'auto',
  }).format(value)
}

function priceText(value: number, currency: Portfolio['currency']) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 8,
  }).format(value)
}

function referencePrice(portfolio: Portfolio, symbol: string, date: string) {
  let latest: { date: string; price: number } | undefined
  for (const tx of portfolio.transactions) {
    if (
      tx.symbol === symbol &&
      tx.price !== undefined &&
      tx.date <= date &&
      (!latest || tx.date >= latest.date)
    ) {
      latest = { date: tx.date, price: tx.price }
    }
  }
  for (const quote of portfolio.quotes) {
    if (quote.symbol === symbol && quote.date <= date && (!latest || quote.date >= latest.date))
      latest = quote
  }
  return latest
}

class FieldProblem extends Error {
  field: string
  constructor(field: string, message: string) {
    super(message)
    this.field = field
  }
}

function decimal(text: string, field: string, label: string, precision: number, allowZero = false) {
  const raw = text.trim()
  const value = Number(raw)
  if (
    !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ||
    !Number.isFinite(value) ||
    (allowZero ? value < 0 : value <= 0)
  ) {
    throw new FieldProblem(field, `请填写${allowZero ? '大于或等于零' : '大于零'}的${label}。`)
  }
  if ((raw.split('.')[1]?.length || 0) > precision)
    throw new FieldProblem(field, `${label}最多支持 ${precision} 位小数。`)
  const [whole, fraction = ''] = raw.split('.')
  const normalized = [whole.replace(/^0+/, '') || '0', fraction.replace(/0+$/, '')].filter(Boolean).join('.')
  if (normalized !== numberInput(value)) throw new FieldProblem(field, `${label}超出可精确记录的范围。`)
  return value
}

function checkDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today())
    throw new FieldProblem('date', '请选择今天或更早的有效日期。')
}

function reportError(error: unknown, form: HTMLFormElement, setProblem: (value: FormProblem) => void) {
  const field = error instanceof FieldProblem ? error.field : undefined
  const message = error instanceof Error ? error.message : '未能保存，请检查输入后重试。'
  setProblem({ field, message })
  if (field) {
    const element = form.elements.namedItem(field)
    if (element instanceof HTMLElement) element.focus()
  }
}

function ErrorLine({ problem, id }: { problem: FormProblem | null; id: string }) {
  return problem ? (
    <div className="editor-error" role="alert" id={id}>
      <AlertCircle size={17} aria-hidden="true" />
      {problem.message}
    </div>
  ) : null
}

function Actions({ label, onClose, saving }: { label: string; onClose: () => void; saving: boolean }) {
  return (
    <footer className="editor-actions">
      <button type="button" className="editor-cancel" onClick={onClose} disabled={saving}>
        取消
      </button>
      <button type="submit" className="editor-save" disabled={saving}>
        <Check size={15} aria-hidden="true" />
        {saving ? '正在保存…' : label}
      </button>
    </footer>
  )
}

export function TransactionEditor({
  portfolio,
  initial,
  presetSymbol,
  onClose,
  onSave,
}: EditorBase & { initial?: Transaction; presetSymbol?: string }) {
  const errorId = useId()
  const [saving, setSaving] = useState(false)
  const openedPortfolio = useRef(portfolio)
  const holdings = useMemo(() => snapshot(portfolio), [portfolio])
  const defaultType: TxType =
    presetSymbol || holdings.cash > 0 || holdings.positions.length ? 'buy' : 'deposit'
  const [type, setType] = useState<TxType>(initial?.type || defaultType)
  const [date, setDate] = useState(initial?.date || today)
  const firstSymbol =
    initial?.symbol ||
    presetSymbol ||
    (initial?.type === 'dividend' ? UNSPECIFIED : portfolio.assets[0]?.symbol) ||
    UNSPECIFIED
  // The select uses an index for existing assets, keeping arbitrary symbols distinct from the creation action.
  const firstIndex = portfolio.assets.findIndex((asset) => asset.symbol === firstSymbol)
  const [choice, setChoice] = useState(
    firstIndex >= 0 ? String(firstIndex) : type === 'buy' ? NEW_ASSET : UNSPECIFIED,
  )
  const [newSymbol, setNewSymbol] = useState('')
  const [newName, setNewName] = useState('')
  const [category, setCategory] = useState<AssetClass>('stock')
  const [quantity, setQuantity] = useState(numberInput(initial?.quantity))
  const [price, setPrice] = useState(numberInput(initial?.price))
  const [amount, setAmount] = useState(numberInput(initial?.amount))
  const [fee, setFee] = useState(numberInput(initial?.fee ?? 0))
  const [note, setNote] = useState(initial?.note || '')
  const [problem, setProblem] = useState<FormProblem | null>(null)
  const trading = type === 'buy' || type === 'sell'
  const hasAsset = trading || type === 'dividend'
  const creating = type === 'buy' && choice === NEW_ASSET
  const selectedAsset =
    choice !== UNSPECIFIED && choice !== NEW_ASSET ? portfolio.assets[Number(choice)] : undefined
  const reference = useMemo(
    () => (selectedAsset && trading ? referencePrice(portfolio, selectedAsset.symbol, date) : undefined),
    [portfolio, selectedAsset, trading, date],
  )
  const draft = useMemo(() => {
    try {
      const tx: Transaction = {
        id: 'draft',
        date,
        type,
        fee: decimal(fee || '0', 'fee', '手续费', 2, true),
        note: '',
      }
      if (trading) {
        tx.quantity = decimal(quantity, 'quantity', '成交数量', 8)
        tx.price = decimal(price, 'price', '成交单价', 8)
      } else tx.amount = decimal(amount, 'amount', '金额', 2)
      return { tx, flow: transactionCashFlow(tx) }
    } catch (error) {
      return { error }
    }
  }, [date, type, trading, fee, quantity, price, amount])
  const FlowIcon = draft.flow !== undefined && draft.flow < 0 ? ArrowUpRight : ArrowDownLeft

  function selectType(next: TxType) {
    setType(next)
    setProblem(null)
    if (next === 'sell' && (!selectedAsset || choice === NEW_ASSET)) {
      const index = portfolio.assets.findIndex((asset) => asset.symbol === holdings.positions[0]?.symbol)
      setChoice(index >= 0 ? String(index) : portfolio.assets.length ? '0' : UNSPECIFIED)
    } else if (next === 'buy' && choice === UNSPECIFIED) setChoice(portfolio.assets.length ? '0' : NEW_ASSET)
    else if (next === 'dividend' && choice === NEW_ASSET) setChoice(UNSPECIFIED)
  }

  function bind(field: string) {
    const invalid = field === problem?.field
    return {
      name: field,
      'aria-invalid': invalid || undefined,
      'aria-describedby': invalid ? errorId : undefined,
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    const form = event.currentTarget
    try {
      if (openedPortfolio.current !== portfolio)
        throw new Error('组合数据已更新。请关闭窗口，重新打开后再编辑。')
      checkDate(date)
      let assets = portfolio.assets
      let symbol = selectedAsset?.symbol
      if (creating) {
        symbol = newSymbol.trim().toUpperCase()
        if (!symbol) throw new FieldProblem('symbol', '请填写新资产的代码。')
        if (!newName.trim()) throw new FieldProblem('assetName', '请填写新资产的名称。')
        if (assets.some((asset) => asset.symbol.toUpperCase() === symbol))
          throw new FieldProblem('symbol', '这个代码已存在，请在交易标的中选择已有资产。')
        assets = [...assets, { symbol, name: newName.trim(), category }]
      }
      if (trading && !symbol) throw new FieldProblem('asset', '请先选择交易标的。')
      if (!draft.tx) throw draft.error
      const tx: Transaction = { ...draft.tx, id: initial?.id || crypto.randomUUID(), note: note.trim() }
      if (hasAsset && symbol) tx.symbol = symbol
      const transactions = initial
        ? portfolio.transactions.map((entry) => (entry.id === initial.id ? tx : entry))
        : [...portfolio.transactions, tx]
      const candidate = { ...portfolio, assets, transactions }
      await onSave(candidate)
      onClose()
    } catch (error) {
      setSaving(false)
      reportError(error, form, setProblem)
    }
  }

  return (
    <Modal
      title={initial ? '编辑交易' : '记录交易'}
      description={`${portfolio.name} · 记账币种 ${portfolio.currency}`}
      onClose={onClose}
    >
      <form
        className="editor-form"
        onSubmit={submit}
        noValidate
        onChange={() => {
          if (problem) setProblem(null)
        }}
      >
        <fieldset className="editor-types">
          <legend>交易类型</legend>
          <div>
            {(Object.keys(TX_LABEL) as TxType[]).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={type === value}
                onClick={() => selectType(value)}
              >
                {TX_LABEL[value]}
              </button>
            ))}
          </div>
        </fieldset>
        {hasAsset && (
          <label className="editor-field">
            <span>交易标的{type === 'dividend' && <small>选填</small>}</span>
            <select
              {...bind('asset')}
              value={choice}
              onChange={(event) => {
                setChoice(event.target.value)
                setPrice('')
              }}
            >
              {type === 'dividend' && <option value={UNSPECIFIED}>不指定资产</option>}
              {type === 'sell' && !portfolio.assets.length && (
                <option value={UNSPECIFIED}>尚无可选资产</option>
              )}
              {portfolio.assets.map((asset, index) => (
                <option key={asset.symbol} value={String(index)}>
                  {asset.symbol} · {asset.name}
                </option>
              ))}
              {type === 'buy' && <option value={NEW_ASSET}>＋ 新增资产</option>}
            </select>
          </label>
        )}
        {creating && (
          <div className="editor-new-asset">
            <div className="editor-row">
              <label className="editor-field">
                <span>资产代码</span>
                <input
                  {...bind('symbol')}
                  required
                  value={newSymbol}
                  onChange={(event) => setNewSymbol(event.target.value)}
                  placeholder="例如 AAPL"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <label className="editor-field">
                <span>资产名称</span>
                <input
                  {...bind('assetName')}
                  required
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="例如 Apple Inc."
                  autoComplete="off"
                />
              </label>
            </div>
            <label className="editor-field">
              <span>资产类别</span>
              <select value={category} onChange={(event) => setCategory(event.target.value as AssetClass)}>
                {(Object.keys(CATEGORY_LABEL) as AssetClass[]).map((item) => (
                  <option key={item} value={item}>
                    {CATEGORY_LABEL[item]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {trading ? (
          <div className="editor-row editor-trade-values">
            <label className="editor-field">
              <span>成交数量</span>
              <input
                {...bind('quantity')}
                required
                inputMode="decimal"
                autoComplete="off"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="0"
              />
            </label>
            <div className="editor-price-field">
              <label className="editor-field">
                <span>
                  成交单价 <small>{portfolio.currency}</small>
                </span>
                <input
                  {...bind('price')}
                  required
                  inputMode="decimal"
                  autoComplete="off"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="0.00"
                />
              </label>
              {reference && reference.price > 0 && (
                <button
                  type="button"
                  className="editor-reference"
                  onClick={() => {
                    setPrice(numberInput(reference.price))
                    setProblem(null)
                  }}
                  title={`使用 ${reference.date} 的参考价`}
                >
                  带入参考价 {priceText(reference.price, portfolio.currency)}
                </button>
              )}
            </div>
          </div>
        ) : (
          <label className="editor-field">
            <span>
              {TX_LABEL[type]}金额 <small>{portfolio.currency}</small>
            </span>
            <input
              {...bind('amount')}
              required
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
            />
          </label>
        )}
        <div className="editor-row">
          <label className="editor-field">
            <span>交易日期</span>
            <input
              {...bind('date')}
              required
              type="date"
              max={today()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <label className="editor-field">
            <span>
              手续费 <small>{portfolio.currency}</small>
            </span>
            <input
              {...bind('fee')}
              inputMode="decimal"
              autoComplete="off"
              value={fee}
              onChange={(event) => setFee(event.target.value)}
              placeholder="0.00"
            />
          </label>
        </div>
        <label className="editor-field">
          <span>
            备注 <small>选填</small>
          </span>
          <input
            name="note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="为这笔交易添加备注"
          />
        </label>
        <div className="editor-flow">
          <span>
            <FlowIcon size={17} aria-hidden="true" />
            净现金变动
          </span>
          <strong
            aria-live="polite"
            className={draft.flow !== undefined && draft.flow > 0 ? 'editor-positive' : ''}
          >
            {draft.flow === undefined ? '—' : money(draft.flow, portfolio.currency, true)}
          </strong>
        </div>
        <ErrorLine id={errorId} problem={problem} />
        <Actions label="保存交易" onClose={onClose} saving={saving} />
      </form>
    </Modal>
  )
}

export function QuoteEditor({ portfolio, symbol, onClose, onSave }: EditorBase & { symbol: string }) {
  const errorId = useId()
  const [saving, setSaving] = useState(false)
  const openedPortfolio = useRef(portfolio)
  const asset = portfolio.assets.find((item) => item.symbol === symbol)
  const recent = useMemo(() => referencePrice(portfolio, symbol, today()), [portfolio, symbol])
  const [date, setDate] = useState(today)
  const [price, setPrice] = useState(numberInput(recent?.price))
  const [problem, setProblem] = useState<FormProblem | null>(null)
  const existing = portfolio.quotes.find((item) => item.date === date && item.symbol === symbol)

  function changeDate(next: string) {
    setDate(next)
    const quote = portfolio.quotes.find((item) => item.date === next && item.symbol === symbol)
    setPrice(numberInput(quote?.price))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    const form = event.currentTarget
    try {
      if (openedPortfolio.current !== portfolio)
        throw new Error('组合数据已更新。请关闭窗口，重新打开后再编辑。')
      checkDate(date)
      const quote = { symbol, date, price: decimal(price, 'price', '收盘价', 8, true) }
      const quotes = existing
        ? portfolio.quotes.map((item) => (item === existing ? quote : item))
        : [...portfolio.quotes, quote]
      const candidate = { ...portfolio, quotes }
      await onSave(candidate)
      onClose()
    } catch (error) {
      setSaving(false)
      reportError(error, form, setProblem)
    }
  }

  return (
    <Modal
      title="更新报价"
      description={`${portfolio.name} · 记账币种 ${portfolio.currency}`}
      onClose={onClose}
    >
      <form
        className="editor-form"
        onSubmit={submit}
        noValidate
        onChange={() => {
          if (problem) setProblem(null)
        }}
      >
        <div className="editor-instrument">
          <span className="editor-instrument-icon">
            <PencilLine size={19} aria-hidden="true" />
          </span>
          <div>
            <strong>{symbol}</strong>
            <span>{asset?.name || symbol}</span>
          </div>
          {asset && <small>{CATEGORY_LABEL[asset.category]}</small>}
        </div>
        <div className="editor-row">
          <label className="editor-field">
            <span>报价日期</span>
            <input
              name="date"
              type="date"
              required
              max={today()}
              value={date}
              aria-invalid={problem?.field === 'date' || undefined}
              aria-describedby={problem?.field === 'date' ? errorId : undefined}
              onChange={(event) => changeDate(event.target.value)}
            />
          </label>
          <label className="editor-field">
            <span>
              收盘价 <small>{portfolio.currency}</small>
            </span>
            <input
              name="price"
              required
              inputMode="decimal"
              autoComplete="off"
              value={price}
              aria-invalid={problem?.field === 'price' || undefined}
              aria-describedby={problem?.field === 'price' ? errorId : undefined}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="0.00"
            />
          </label>
        </div>
        <p className="editor-hint">
          {existing
            ? `该日已有报价 ${priceText(existing.price, portfolio.currency)}，保存后将按新价格重新估值。`
            : '将新增该日的收盘报价。' +
              (recent
                ? '最近参考价为 ' + priceText(recent.price, portfolio.currency) + '（' + recent.date + '）。'
                : '')}
        </p>
        <ErrorLine id={errorId} problem={problem} />
        <Actions label="保存报价" onClose={onClose} saving={saving} />
      </form>
    </Modal>
  )
}
