export type Currency = 'USD' | 'CNY' | 'HKD'
export type AssetClass = 'stock' | 'etf' | 'crypto' | 'bond' | 'other'
export type TxType = 'deposit' | 'withdraw' | 'buy' | 'sell' | 'dividend'

export interface Asset {
  symbol: string
  name: string
  category: AssetClass
}

export interface Quote {
  symbol: string
  date: string
  price: number
}

export interface Transaction {
  id: string
  date: string
  type: TxType
  symbol?: string
  quantity?: number
  price?: number
  amount?: number
  fee: number
  note: string
}

export interface Portfolio {
  version: 1
  name: string
  currency: Currency
  assets: Asset[]
  quotes: Quote[]
  transactions: Transaction[]
}

export interface Position extends Asset {
  quantity: number
  averageCost: number
  price: number
  priceDate: string
  marketValue: number
  costBasis: number
  gain: number
  gainPercent: number
  weight: number
}

export interface Snapshot {
  date: string
  netValue: number
  cash: number
  netContributed: number
  totalGain: number
  realizedGain: number
  unrealizedGain: number
  dailyGain: number
  previousNetValue: number
  positions: Position[]
}

export interface HistoryPoint {
  date: string
  value: number
  cash: number
  gain: number
  dailyGain: number
}

const assetClasses = new Set<AssetClass>(['stock', 'etf', 'crypto', 'bond', 'other'])
const currencies = new Set<Currency>(['USD', 'CNY', 'HKD'])
const transactionTypes = new Set<TxType>(['deposit', 'withdraw', 'buy', 'sell', 'dividend'])
const unitScale = 100_000_000
const centDivisor = 100_000_000_000_000n // quantity × price at 8 decimals each, converted to cents
const safeLimit = BigInt(Number.MAX_SAFE_INTEGER)

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function plainName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  )
}

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const millis = Date.parse(value + 'T00:00:00Z')
  return Number.isFinite(millis) && new Date(millis).toISOString().slice(0, 10) === value
}

function shiftDay(date: string, days: number) {
  return new Date(Date.parse(date + 'T00:00:00Z') + days * 86_400_000).toISOString().slice(0, 10)
}

export function today(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return [String(now.getFullYear()).padStart(4, '0'), pad(now.getMonth() + 1), pad(now.getDate())].join('-')
}

export function emptyPortfolio(name = '我的投资组合', currency: Currency = 'USD'): Portfolio {
  return { version: 1, name, currency, assets: [], transactions: [], quotes: [] }
}

export function latestDate(p: Portfolio): string {
  let latest = ''
  for (const entry of p.transactions) if (entry.date > latest) latest = entry.date
  for (const entry of p.quotes) if (entry.date > latest) latest = entry.date
  return latest || today()
}

// Parse the decimal representation, including scientific notation. Monetary products
// never pass through binary floating-point rounding (e.g. a 1.005 execution price).
function fixed(value: unknown, places: number, label: string, allowZero = false): bigint {
  check(
    typeof value === 'number' && Number.isFinite(value) && (allowZero ? value >= 0 : value > 0),
    label + (allowZero ? '必须是非负数。' : '必须大于零。'),
  )
  check(value <= Number.MAX_SAFE_INTEGER, label + '超出可精确显示的范围。')
  const [mantissa, exponent = '0'] = String(value).toLowerCase().split('e')
  const [whole, fraction = ''] = mantissa.split('.')
  const extra = places + Number(exponent) - fraction.length
  check(extra >= 0, label + '最多支持 ' + places + ' 位小数。')
  return BigInt(whole + fraction) * 10n ** BigInt(extra)
}

function divideRounded(numerator: bigint, denominator: bigint): bigint {
  return (numerator + denominator / 2n) / denominator
}

function tradeValue(units: bigint, price: bigint): bigint {
  return divideRounded(units * price, centDivisor)
}

function money(cents: bigint): number {
  check(cents <= safeLimit && cents >= -safeLimit, '金额超出可精确显示的范围。')
  return Number(cents) / 100
}

interface Book {
  cash: bigint
  contributed: bigint
  lots: Map<string, { units: bigint; basis: bigint }>
  prices: Map<string, { price: bigint; date: string }>
}

interface Day {
  date: string
  trades: Transaction[]
  quotes: Quote[]
}

function timeline(p: Portfolio): Day[] {
  const days = new Map<string, Day>()
  function day(date: string) {
    let result = days.get(date)
    if (!result) {
      result = { date, trades: [], quotes: [] }
      days.set(date, result)
    }
    return result
  }
  for (const trade of p.transactions) day(trade.date).trades.push(trade)
  for (const quote of p.quotes) day(quote.date).quotes.push(quote)
  return Array.from(days.values()).sort((a, b) => a.date.localeCompare(b.date))
}

function terms(trade: Transaction) {
  const fee = fixed(trade.fee, 2, '手续费', true)
  money(fee)
  if (trade.type === 'buy' || trade.type === 'sell') {
    const units = fixed(trade.quantity, 8, '交易数量')
    const price = fixed(trade.price, 8, '成交价')
    const gross = tradeValue(units, price)
    check(gross > 0n, '成交总额不足 0.01。')
    money(gross)
    return { units, price, gross, flow: (trade.type === 'buy' ? -gross : gross) - fee }
  }
  const gross = fixed(trade.amount, 2, '交易金额')
  money(gross)
  return { units: 0n, price: 0n, gross, flow: (trade.type === 'withdraw' ? -gross : gross) - fee }
}

export function transactionCashFlow(trade: Transaction): number {
  return money(terms(trade).flow)
}

function post(book: Book, trade: Transaction) {
  const prefix = trade.date + ' '
  const { units, price, gross, flow } = terms(trade)
  if (trade.type === 'buy' || trade.type === 'sell') {
    const symbol = trade.symbol!
    const lot = book.lots.get(symbol) ?? { units: 0n, basis: 0n }
    if (trade.type === 'buy') {
      lot.units += units
      lot.basis -= flow
      book.lots.set(symbol, lot)
    } else {
      check(lot.units >= units, prefix + symbol + ' 持仓不足，卖出数量超过当时持仓。')
      // Release a proportion of the remaining weighted-average cost, rounded to a cent.
      // Selling the last unit necessarily releases the entire residual basis.
      lot.basis -= divideRounded(lot.basis * units, lot.units)
      lot.units -= units
      if (lot.units === 0n) book.lots.delete(symbol)
    }
    book.prices.set(symbol, { price, date: trade.date })
  } else if (trade.type === 'deposit') {
    book.contributed += gross
  } else if (trade.type === 'withdraw') {
    book.contributed -= gross
  }
  book.cash += flow
  check(book.cash >= 0n, prefix + '可用现金不足，请检查该日期之前的入金、交易顺序及手续费。')
  money(book.cash)
  money(book.contributed)
}

function advanceDay(book: Book, day: Day) {
  for (const trade of day.trades) post(book, trade)
  // Explicit end-of-day quotes take precedence over executions of the same day.
  for (const quote of day.quotes) {
    book.prices.set(quote.symbol, { price: fixed(quote.price, 8, '估值价格', true), date: day.date })
  }
}

function valuation(book: Book): bigint {
  let total = book.cash
  for (const [symbol, lot] of book.lots) {
    total += tradeValue(lot.units, book.prices.get(symbol)!.price)
  }
  return total
}

function reader(p: Portfolio) {
  const days = timeline(p)
  const book: Book = { cash: 0n, contributed: 0n, lots: new Map(), prices: new Map() }
  let cursor = 0
  function through(date: string) {
    while (cursor < days.length && days[cursor].date <= date) advanceDay(book, days[cursor++])
  }
  return { book, through }
}

export function validatePortfolio(value: unknown): asserts value is Portfolio {
  check(record(value) && value.version === 1, '组合备份格式或版本无效。')
  check(plainName(value.name), '组合名称不能为空，也不能包含首尾空格或控制字符。')
  check(typeof value.currency === 'string' && currencies.has(value.currency as Currency), '组合币种无效。')
  check(
    Array.isArray(value.assets) && Array.isArray(value.quotes) && Array.isArray(value.transactions),
    '组合缺少资产、报价或交易列表。',
  )
  const symbols = new Set<string>()
  const symbolsFolded = new Set<string>()
  for (const asset of value.assets) {
    check(record(asset) && plainName(asset.symbol) && plainName(asset.name), '资产代码或名称无效。')
    check(
      typeof asset.category === 'string' && assetClasses.has(asset.category as AssetClass),
      '资产类别无效。',
    )
    const folded = asset.symbol.toUpperCase()
    check(!symbolsFolded.has(folded), '发现重复资产代码 ' + asset.symbol + '。')
    symbolsFolded.add(folded)
    symbols.add(asset.symbol)
  }
  const lastAllowed = today()
  function checkDate(date: unknown): asserts date is string {
    check(validDate(date), '请输入有效日期，格式为 YYYY-MM-DD。')
    check(date <= lastAllowed, '记录日期不能晚于今天。')
  }
  const quoteKeys = new Set<string>()
  for (const quote of value.quotes) {
    check(
      record(quote) && typeof quote.symbol === 'string' && symbols.has(quote.symbol),
      '报价引用了不存在的资产。',
    )
    checkDate(quote.date)
    fixed(quote.price, 8, '估值价格', true)
    const key = quote.date + '\n' + quote.symbol
    check(!quoteKeys.has(key), quote.symbol + ' 在 ' + quote.date + ' 已有报价。')
    quoteKeys.add(key)
  }
  const ids = new Set<string>()
  for (const tx of value.transactions) {
    check(record(tx) && plainName(tx.id) && !ids.has(tx.id), '交易编号无效或重复。')
    ids.add(tx.id)
    checkDate(tx.date)
    check(typeof tx.type === 'string' && transactionTypes.has(tx.type as TxType), '交易类型无效。')
    check(typeof tx.note === 'string', '交易备注格式无效。')
    if (tx.symbol !== undefined)
      check(typeof tx.symbol === 'string' && symbols.has(tx.symbol), '交易引用了不存在的资产。')
    if (tx.type === 'buy' || tx.type === 'sell') {
      check(tx.symbol !== undefined, '买卖交易必须选择资产。')
      if (tx.amount !== undefined) fixed(tx.amount, 2, '交易金额', true)
    } else {
      if (tx.quantity !== undefined) fixed(tx.quantity, 8, '交易数量', true)
      if (tx.price !== undefined) fixed(tx.price, 8, '成交价', true)
    }
  }
  const p = value as unknown as Portfolio
  const book: Book = { cash: 0n, contributed: 0n, lots: new Map(), prices: new Map() }
  let previousNet = 0n
  let previousContributed = 0n
  for (const day of timeline(p)) {
    advanceDay(book, day)
    const net = valuation(book)
    let totalBasis = 0n
    for (const lot of book.lots.values()) {
      money(lot.basis)
      totalBasis += lot.basis
    }
    const totalGain = net - book.contributed
    const unrealized = net - book.cash - totalBasis
    money(net)
    money(totalGain)
    money(unrealized)
    money(totalGain - unrealized)
    money(net - previousNet - (book.contributed - previousContributed))
    previousNet = net
    previousContributed = book.contributed
  }
}

export function snapshot(p: Portfolio, date = latestDate(p)): Snapshot {
  check(validDate(date) && date <= today(), '估值日期无效或晚于今天。')
  const { book, through } = reader(p)
  through(shiftDay(date, -1))
  const previous = valuation(book)
  const previousContributed = book.contributed
  through(date)
  const net = valuation(book)
  const totalGain = net - book.contributed
  const assets = new Map(p.assets.map((asset) => [asset.symbol, asset]))
  const positions: Position[] = []
  let unrealized = 0n
  for (const [symbol, lot] of book.lots) {
    const quote = book.prices.get(symbol)!
    const value = tradeValue(lot.units, quote.price)
    const gain = value - lot.basis
    const quantity = Number(lot.units) / unitScale
    const costBasis = money(lot.basis)
    unrealized += gain
    positions.push({
      ...assets.get(symbol)!,
      quantity,
      costBasis,
      averageCost: costBasis / quantity,
      price: Number(quote.price) / unitScale,
      priceDate: quote.date,
      marketValue: money(value),
      gain: money(gain),
      gainPercent: lot.basis > 0n ? Number(gain) / Number(lot.basis) : 0,
      weight: net > 0n ? Number(value) / Number(net) : 0,
    })
  }
  positions.sort((a, b) => b.marketValue - a.marketValue || a.symbol.localeCompare(b.symbol))
  return {
    date,
    netValue: money(net),
    cash: money(book.cash),
    netContributed: money(book.contributed),
    totalGain: money(totalGain),
    realizedGain: money(totalGain - unrealized),
    unrealizedGain: money(unrealized),
    dailyGain: money(net - previous - (book.contributed - previousContributed)),
    previousNetValue: money(previous),
    positions,
  }
}

export function history(p: Portfolio, start: string, end: string): HistoryPoint[] {
  check(validDate(start) && validDate(end) && start <= end && end <= today(), '历史区间的起止日期无效。')
  const { book, through } = reader(p)
  const days = (Date.parse(end + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86_400_000
  // Bound chart size for decades-long imports. Always include both endpoints
  // and value the prior calendar day separately so dailyGain is still a day.
  const stride = Math.max(1, Math.ceil(days / 1095))
  const points: HistoryPoint[] = []
  for (let offset = 0; ; offset = Math.min(days, offset + stride)) {
    const date = shiftDay(start, offset)
    through(shiftDay(date, -1))
    const previous = valuation(book)
    const previousContributed = book.contributed
    through(date)
    const value = valuation(book)
    points.push({
      date,
      value: money(value),
      cash: money(book.cash),
      gain: money(value - book.contributed),
      dailyGain: money(value - previous - (book.contributed - previousContributed)),
    })
    if (offset === days) break
  }
  return points
}
