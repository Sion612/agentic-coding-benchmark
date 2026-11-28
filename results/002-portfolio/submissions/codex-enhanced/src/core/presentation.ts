import { history } from './ledger'
import type { AssetClass, Currency, Portfolio, Position, Snapshot, TxType } from './ledger'
export { transactionCashFlow as transactionCash } from './ledger'

export const categories: Record<AssetClass | 'cash', { label: string; color: string }> = {
  stock: { label: '股票', color: '#b4e954' },
  etf: { label: 'ETF 基金', color: '#a396ed' },
  crypto: { label: '加密资产', color: '#ffb56f' },
  bond: { label: '债券', color: '#69b9ad' },
  other: { label: '其他资产', color: '#d49bb4' },
  cash: { label: '现金', color: '#95aabc' },
}

export const currencyNames: Record<Currency, string> = { USD: '美元', CNY: '人民币', HKD: '港元' }
export const txLabels: Record<TxType, string> = {
  buy: '买入',
  sell: '卖出',
  dividend: '分红',
  deposit: '入金',
  withdraw: '出金',
}
const marks: Record<Currency, string> = { USD: '$', CNY: '¥', HKD: 'HK$' }
const numeric = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const precise = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 8 })
export const quantity = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 }).format(n)
export function money(n: number, currency: Currency, signed = false) {
  return (n < 0 ? '−' : signed && n > 0 ? '+' : '') + marks[currency] + numeric.format(Math.abs(n))
}
export function price(n: number, currency: Currency) {
  return marks[currency] + (n > 0 && n < 1 ? precise : numeric).format(n)
}
export const axisMoney = (n: number, currency: Currency, step: number) =>
  marks[currency] + (step < 1 || Math.abs(step % 1) > 0.000001 ? numeric : integer).format(n)
export const pct = (n: number, signed = false, digits = 2) =>
  (n < 0 ? '−' : signed && n > 0 ? '+' : '') + (Math.abs(n) * 100).toFixed(digits) + '%'
export const tone = (n: number) => (n > 0 ? 'positive' : n < 0 ? 'negative' : '')
export const dateText = (date: string) =>
  date ? date.slice(0, 4) + '年' + Number(date.slice(5, 7)) + '月' + Number(date.slice(8)) + '日' : '—'
export const shortDate = (date: string) => date.replaceAll('-', '.')
export const errorText = (err: unknown) => (err instanceof Error ? err.message : '操作失败，请重试。')

function startOfPeriod(end: string, months: number) {
  const origin = new Date(end + 'T00:00:00Z')
  const start = new Date(Date.UTC(origin.getUTCFullYear(), origin.getUTCMonth() - months, 1))
  const monthEnd = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate()
  start.setUTCDate(Math.min(origin.getUTCDate(), monthEnd))
  return start.toISOString().slice(0, 10)
}

export function chartHistory(p: Portfolio, end: string, months: number) {
  if (!p.transactions.length) return []
  const first = p.transactions.reduce((date, tx) => (tx.date < date ? tx.date : date), end)
  const requested = months ? startOfPeriod(end, months) : first
  return history(p, requested > first ? requested : first, end)
}

export interface Allocation {
  key: AssetClass | 'cash'
  label: string
  color: string
  value: number
  weight: number
}
export function allocations(s: Snapshot): Allocation[] {
  const totals = new Map<AssetClass | 'cash', number>()
  for (const pos of s.positions) totals.set(pos.category, (totals.get(pos.category) || 0) + pos.marketValue)
  totals.set('cash', s.cash)
  return (Object.keys(categories) as Allocation['key'][])
    .filter((key) => (totals.get(key) || 0) > 0)
    .map((key) => ({
      key,
      ...categories[key],
      value: totals.get(key)!,
      weight: totals.get(key)! / s.netValue,
    }))
}

export type SortKey = 'market' | 'gain' | 'symbol'
export function sortedPositions(positions: Position[], order: SortKey) {
  return [...positions].sort((a, b) => {
    if (order === 'symbol') return a.symbol.localeCompare(b.symbol)
    return (
      (order === 'gain' ? b.gainPercent - a.gainPercent : b.marketValue - a.marketValue) ||
      a.symbol.localeCompare(b.symbol)
    )
  })
}
