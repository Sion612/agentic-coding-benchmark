import {
  addDays,
  categoryNames,
  dayNumber,
  fail,
  isTrade,
  monthsBefore,
  today,
  typeNames,
  validDate,
} from './model.ts'
import type { Book, Entry, Holding, Point, Portfolio, PricePoint, Slice } from './model.ts'

const unitScale = 1e8
const cents = (amount: number) => Math.round((amount + Number.EPSILON) * 100)
const maxCash = 1e14 // cents
// Quantity and price each have eight decimal places. Convert their product to cents once.
const unitsPriceToCents = 100_000_000_000_000n
const fixed8 = (value: number) => BigInt(value.toFixed(8).replace('.', ''))
function roundedRatio(numerator: bigint, denominator: bigint) {
  return Number((2n * numerator + denominator) / (2n * denominator))
}
export function tradeCents(units: number, price: number) {
  if (
    !Number.isFinite(units) ||
    !Number.isFinite(price) ||
    units < 0 ||
    price < 0 ||
    units > 1e7 ||
    price > 1e9
  )
    return NaN
  return roundedRatio(fixed8(units) * fixed8(price), unitsPriceToCents)
}
const codePattern = /^[A-Z0-9][A-Z0-9.^/-]{0,19}$/
export function validSymbol(symbol: string) {
  return codePattern.test(symbol)
}
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
function textField(value: unknown, max: number) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}
function decimal(value: unknown, max: number, digits: number, allowZero = false): value is number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value > max ||
    (allowZero ? value < 0 : value <= 0)
  )
    return false
  return Number(value.toFixed(digits)) === value
}
export function checkStructure(input: unknown, end = today()): asserts input is Book {
  if (
    !object(input) ||
    !textField(input.id, 100) ||
    !textField(input.name, 50) ||
    typeof input.example !== 'boolean' ||
    !Array.isArray(input.assets) ||
    !Array.isArray(input.entries) ||
    !Array.isArray(input.quotes)
  )
    fail('组合格式不完整。')
  if (input.assets.length > 500 || input.entries.length > 30000 || input.quotes.length > 120000)
    fail('组合超出可导入的数据量。')
  const symbols = new Set<string>()
  for (const a of input.assets) {
    if (
      !object(a) ||
      typeof a.symbol !== 'string' ||
      !validSymbol(a.symbol) ||
      symbols.has(a.symbol) ||
      !textField(a.name, 80) ||
      typeof a.category !== 'string' ||
      !Object.hasOwn(categoryNames, a.category) ||
      a.category === 'cash'
    )
      fail('资产名称、代码或类别无效，或代码重复。')
    symbols.add(a.symbol)
  }
  const ids = new Set<string>()
  for (const t of input.entries) {
    if (
      !object(t) ||
      typeof t.id !== 'string' ||
      !textField(t.id, 100) ||
      ids.has(t.id) ||
      !validDate(t.date, end) ||
      typeof t.type !== 'string' ||
      !Object.hasOwn(typeNames, t.type) ||
      typeof t.memo !== 'string' ||
      t.memo.length > 400 ||
      typeof t.symbol !== 'string' ||
      !decimal(t.fee, 1e10, 2, true)
    )
      fail('交易日期、费用或记录格式无效。')
    ids.add(t.id)
    if (t.type === 'buy' || t.type === 'sell') {
      if (
        !symbols.has(t.symbol) ||
        !decimal(t.units, 1e7, 8) ||
        !decimal(t.price, 1e9, 8) ||
        t.amount !== 0 ||
        tradeCents(t.units, t.price) < 1 ||
        tradeCents(t.units, t.price) > maxCash
      )
        fail('请填写有效的资产、数量和单价。成交金额至少为 $0.01。')
    } else if (
      !decimal(t.amount, 1e12, 2) ||
      t.units !== 0 ||
      t.price !== 0 ||
      t.fee !== 0 ||
      (t.type === 'dividend' ? !symbols.has(t.symbol) : t.symbol !== '')
    )
      fail('现金交易的资产或金额无效。')
  }
  const quotes = new Set<string>()
  for (const q of input.quotes) {
    if (
      !object(q) ||
      !validDate(q.date, end) ||
      typeof q.symbol !== 'string' ||
      !symbols.has(q.symbol) ||
      !decimal(q.price, 1e9, 8) ||
      quotes.has(q.symbol + '|' + q.date)
    )
      fail('估值记录无效，或同一资产在同一天有重复报价。')
    quotes.add(q.symbol + '|' + q.date)
  }
}

export function cashDeltaCents(entry: Entry) {
  if (entry.type === 'buy') return -tradeCents(entry.units, entry.price) - cents(entry.fee)
  if (entry.type === 'sell') return tradeCents(entry.units, entry.price) - cents(entry.fee)
  return (entry.type === 'withdraw' ? -1 : 1) * cents(entry.amount)
}
type Position = { units: number; cost: number; price: number; scaledPrice: bigint; history: PricePoint[] }
function marketValue(p: Position) {
  return roundedRatio(BigInt(p.units) * p.scaledPrice, unitsPriceToCents)
}

export function calculate(book: Book, end = today()): Portfolio {
  const states = new Map<string, Position>(
    book.assets.map((a) => [a.symbol, { units: 0, cost: 0, price: 0, scaledPrice: 0n, history: [] }]),
  )
  const events = new Map<string, { entries: Entry[]; quotes: Book['quotes'] }>()
  function eventsOn(date: string) {
    let group = events.get(date)
    if (!group) {
      group = { entries: [], quotes: [] }
      events.set(date, group)
    }
    return group
  }
  for (const entry of book.entries) eventsOn(entry.date).entries.push(entry)
  for (const quote of book.quotes) eventsOn(quote.date).quotes.push(quote)
  const firstEntryDate = book.entries.reduce((first, entry) => (entry.date < first ? entry.date : first), end)
  let cash = 0,
    net = 0,
    realized = 0,
    dividends = 0
  const points: Point[] = []
  function mark(position: Position, date: string, price: number) {
    position.price = price
    position.scaledPrice = fixed8(price)
    const last = position.history.at(-1)
    if (last?.date === date) last.price = price
    else position.history.push({ date, price })
  }
  function apply(entry: Entry) {
    const change = cashDeltaCents(entry)
    if (isTrade(entry.type)) {
      const p = states.get(entry.symbol)!
      const units = Math.round(entry.units * unitScale)
      if (entry.type === 'buy') {
        p.units += units
        p.cost -= change
      } else {
        if (units > p.units) fail(entry.date + ' 的 ' + entry.symbol + ' 持仓不足，无法卖出此数量。')
        const basis =
          units === p.units ? p.cost : roundedRatio(BigInt(p.cost) * BigInt(units), BigInt(p.units))
        p.units -= units
        p.cost -= basis
        realized += change - basis
      }
      if (!Number.isSafeInteger(p.units)) fail('持仓数量超过可精确记录的范围。')
      mark(p, entry.date, entry.price)
    } else if (entry.type === 'dividend') dividends += change
    else net += change
    cash += change
    if (cash < 0) fail(entry.date + ' 的可用现金不足。请先记录入金，或核对当日交易顺序。')
    if (cash > maxCash || Math.abs(net) > maxCash) fail('账本金额超出支持范围。')
  }
  for (const date of [...events.keys()].sort()) {
    if (date > end) break
    const group = events.get(date)!
    for (const entry of group.entries) apply(entry)
    for (const quote of group.quotes) mark(states.get(quote.symbol)!, date, quote.price)
    let total = cash
    for (const p of states.values()) total += marketValue(p)
    if (!Number.isSafeInteger(total) || total > maxCash) fail('总资产超出可精确记录的范围。')
    if (!book.entries.length || date < firstEntryDate) continue
    const previous = points.at(-1)
    if (previous && dayNumber(date) - dayNumber(previous.date) > 1)
      points.push({ ...previous, date: addDays(date, -1) })
    points.push({ date, total: total / 100, net: net / 100 })
  }
  const last = points.at(-1)
  if (last && last.date < end) points.push({ ...last, date: end })
  const holdings: Holding[] = []
  let valueCents = 0,
    basisCents = 0
  for (const asset of book.assets) {
    const p = states.get(asset.symbol)!
    if (!p.units) continue
    const units = p.units / unitScale
    const value = marketValue(p)
    const cutoff = addDays(end, -30)
    const old = p.history.findLast((point) => point.date <= cutoff)
    holdings.push({
      ...asset,
      units,
      price: p.price,
      value: value / 100,
      cost: p.cost / 100,
      gain: (value - p.cost) / 100,
      gainPct: p.cost ? ((value - p.cost) / p.cost) * 100 : null,
      history: p.history,
      quoteDate: p.history.at(-1)!.date,
      monthPct: old ? (p.price / old.price - 1) * 100 : null,
    })
    valueCents += value
    basisCents += p.cost
  }
  holdings.sort((a, b) => b.value - a.value)
  const total = cash + valueCents
  const buckets = new Map<Slice['key'], number>()
  for (const h of holdings) buckets.set(h.category, (buckets.get(h.category) || 0) + cents(h.value))
  if (cash) buckets.set('cash', cash)
  const slices = [...buckets]
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ key, value: value / 100, percent: (value / total) * 100 }))
  return {
    total: total / 100,
    cash: cash / 100,
    net: net / 100,
    gain: (total - net) / 100,
    gainPct: net > 0 ? ((total - net) / net) * 100 : null,
    realized: realized / 100,
    dividends: dividends / 100,
    unrealized: (valueCents - basisCents) / 100,
    holdings,
    slices,
    points,
  }
}

export function checkBook(input: unknown): Book {
  checkStructure(input)
  calculate(input)
  return input
}
export type Period = '1月' | '3月' | '6月' | '1年' | '全部'
export const periods: Period[] = ['1月', '3月', '6月', '1年', '全部']
export function inPeriod(points: Point[], period: Period): Point[] {
  if (period === '全部' || !points.length) return points
  const start = monthsBefore(points.at(-1)!.date, { '1月': 1, '3月': 3, '6月': 6, '1年': 12 }[period])
  const index = points.findIndex((p) => p.date >= start)
  const sliced = points.slice(index)
  if (index > 0 && sliced[0].date > start) sliced.unshift({ ...points[index - 1], date: start })
  return sliced
}
