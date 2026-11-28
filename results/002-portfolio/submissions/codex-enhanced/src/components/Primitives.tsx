import { Layers3, ListFilter, Wallet } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import type { AssetClass } from '../core/ledger'

const stockMarks: Record<string, string> = { AAPL: 'apple', NVDA: 'nvidia', BTC: 'bitcoin', ETH: 'ethereum' }
export function AssetIcon({
  symbol,
  category,
  large = false,
}: {
  symbol: string
  category?: AssetClass
  large?: boolean
}) {
  const standard = Object.hasOwn(stockMarks, symbol) ? stockMarks[symbol] : undefined
  const known = standard || (['VOO', 'VTI', 'MSFT'].includes(symbol) ? symbol.toLowerCase() : '')
  const style: CSSProperties = standard ? { maskImage: 'url(./marks/' + standard + '.svg)' } : {}
  return (
    <span
      aria-hidden="true"
      className={'asset-icon ' + (known || category || 'other') + (large ? ' large' : '')}
    >
      {standard ? (
        <i className="brand-mask" style={style} />
      ) : symbol === 'MSFT' ? (
        <i className="microsoft-mark">
          <b />
          <b />
          <b />
          <b />
        </i>
      ) : symbol === 'VOO' || symbol === 'VTI' ? (
        <i className="vanguard-mark">V</i>
      ) : (
        <b>{symbol.slice(0, 2)}</b>
      )}
    </span>
  )
}

export function Empty({
  title,
  children,
  kind = 'assets',
  action,
}: {
  title: string
  children?: ReactNode
  kind?: 'assets' | 'cash' | 'filter'
  action?: ReactNode
}) {
  const Icon = kind === 'cash' ? Wallet : kind === 'filter' ? ListFilter : Layers3
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={24} strokeWidth={1.6} />
      </span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function Sparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  if (values.length < 2) return null
  const min = Math.min(...values),
    max = Math.max(...values)
  const points = values.map((v, i) => [
    (i * 100) / (values.length - 1),
    max === min ? 21 : 34 - ((v - min) / (max - min)) * 28,
  ])
  const coords = points.map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ')
  return (
    <svg className="sparkline" viewBox="0 0 102 42" preserveAspectRatio="none" role="img" aria-label={label}>
      <polygon points={'0,42 ' + coords + ' 100,42'} fill={color} opacity=".08" />
      <polyline
        points={coords}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
