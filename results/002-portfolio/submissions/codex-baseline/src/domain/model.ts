export const categoryNames = {
  stock: '股票',
  etf: 'ETF',
  crypto: '数字资产',
  bond: '债券',
  other: '其他',
  cash: '现金',
} as const
export const categoryColors = {
  stock: '#67e6b0',
  etf: '#91a9ff',
  crypto: '#f5c66e',
  bond: '#c6a0ed',
  other: '#70c5db',
  cash: '#8496a2',
}
export const typeNames = {
  buy: '买入',
  sell: '卖出',
  deposit: '入金',
  withdraw: '出金',
  dividend: '股息',
} as const
export type Category = Exclude<keyof typeof categoryNames, 'cash'>
export type EntryType = keyof typeof typeNames
export type Asset = { symbol: string; name: string; category: Category }
export type Entry = {
  id: string
  date: string
  type: EntryType
  symbol: string
  units: number
  price: number
  amount: number
  fee: number
  memo: string
}
export type Quote = { symbol: string; date: string; price: number }
export type Book = {
  id: string
  name: string
  example: boolean
  assets: Asset[]
  entries: Entry[]
  quotes: Quote[]
}
export type Workspace = { version: 1; revision: number; active: string; books: Book[] }
export type Point = { date: string; total: number; net: number }
export type PricePoint = { date: string; price: number }
export type Holding = Asset & {
  units: number
  cost: number
  value: number
  price: number
  gain: number
  gainPct: number | null
  quoteDate: string
  history: PricePoint[]
  monthPct: number | null
}
export type Slice = { key: keyof typeof categoryNames; value: number; percent: number }
export type Portfolio = {
  total: number
  cash: number
  net: number
  gain: number
  gainPct: number | null
  realized: number
  unrealized: number
  dividends: number
  holdings: Holding[]
  slices: Slice[]
  points: Point[]
}
export type Page = 'overview' | 'holdings' | 'ledger' | 'analysis' | 'data'
export const pageNames: Record<Page, string> = {
  overview: '资产总览',
  holdings: '我的持仓',
  ledger: '交易流水',
  analysis: '资产分析',
  data: '数据管理',
}
export const dayMs = 86_400_000
export function today() {
  const now = new Date()
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}
export function dayNumber(date: string) {
  return Date.parse(date + 'T00:00:00Z') / dayMs
}
export function addDays(date: string, days: number) {
  return new Date((dayNumber(date) + days) * dayMs).toISOString().slice(0, 10)
}
export function validDate(value: unknown, end = today()): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > end)
    return false
  const stamp = dayNumber(value)
  return Number.isFinite(stamp) && new Date(stamp * dayMs).toISOString().slice(0, 10) === value
}
export function monthsBefore(date: string, months: number) {
  const [year, month, day] = date.split('-').map(Number)
  const last = new Date(Date.UTC(year, month - months, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1 - months, Math.min(day, last))).toISOString().slice(0, 10)
}
export function isTrade(type: EntryType) {
  return type === 'buy' || type === 'sell'
}
export function makeId() {
  return crypto.randomUUID()
}
export function emptyBook(name: string): Book {
  return { id: makeId(), name, example: false, assets: [], entries: [], quotes: [] }
}
export function fail(message: string): never {
  throw new Error(message)
}
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const quantityFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 })
export function usd(value: number) {
  return dollars.format(value === 0 ? 0 : value)
}
const quoteFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 8,
})
export function quoteUsd(value: number) {
  return quoteFormat.format(value)
}
export function signedUsd(value: number) {
  return (value > 0 ? '+' : '') + usd(value)
}
export function pct(value: number | null, signed = false) {
  return value === null ? '—' : (signed && value > 0 ? '+' : '') + value.toFixed(2) + '%'
}
export function qty(value: number) {
  return quantityFormat.format(value)
}
export function longDate(value: string) {
  const [y, m, d] = value.split('-').map(Number)
  return y + '年' + m + '月' + d + '日'
}
