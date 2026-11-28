import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  BanknoteArrowDown,
  BanknoteArrowUp,
  ChartNoAxesColumn,
  CircleDollarSign,
  X,
} from 'lucide-react'
import { typeNames } from '../domain/model'
import type { EntryType } from '../domain/model'

export function Modal({
  title,
  sub,
  close,
  children,
  wide = false,
}: {
  title: string
  sub?: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current!
    const prior = document.activeElement as HTMLElement | null
    dialog.showModal()
    const restore = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = restore
      prior?.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'dialog' + (wide ? ' dialog-wide' : '')}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target !== ref.current) return
        const box = ref.current.getBoundingClientRect()
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
          close()
      }}
    >
      <header className="dialog-head">
        <div>
          <h2 id={id}>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        <button className="icon-button" type="button" aria-label="关闭窗口" onClick={close}>
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  )
}
export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <ChartNoAxesColumn size={23} />
      </div>
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}
const files: Record<string, string> = {
  AAPL: 'apple',
  NVDA: 'nvidia',
  BTC: 'bitcoin',
  ETH: 'ethereum',
  AMD: 'amd',
  TSLA: 'tesla',
}
export function AssetMark({ symbol }: { symbol: string }) {
  const icon = files[symbol]
  return (
    <span aria-hidden="true" className={'asset-mark mark-' + symbol.toLowerCase()}>
      {icon ? (
        <span className="brand-svg" style={{ maskImage: 'url(./assets/' + icon + '.svg)' }} />
      ) : symbol === 'MSFT' ? (
        <span className="microsoft-mark">
          <i />
          <i />
          <i />
          <i />
        </span>
      ) : ['VOO', 'BND'].includes(symbol) ? (
        <b className="vanguard-mark">V</b>
      ) : (
        <b>{symbol.slice(0, 2)}</b>
      )}
    </span>
  )
}
const tradeIcons = {
  buy: ArrowDownLeft,
  sell: ArrowUpRight,
  deposit: BanknoteArrowDown,
  withdraw: BanknoteArrowUp,
  dividend: CircleDollarSign,
}
export function EntryTag({ type }: { type: EntryType }) {
  const Icon = tradeIcons[type]
  return (
    <span className={'entry-tag type-' + type}>
      <Icon size={13} />
      {typeNames[type]}
    </span>
  )
}
export function ErrorLine({ message }: { message: string }) {
  return message ? (
    <p className="error-line" role="alert">
      {message}
    </p>
  ) : null
}
export function Value({ value, children }: { value: number; children: ReactNode }) {
  return <span className={value > 0 ? 'positive' : value < 0 ? 'negative' : ''}>{children}</span>
}
