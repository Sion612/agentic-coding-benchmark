import { addDays, emptyBook, today } from './model.ts'
import type { Asset, Book, Entry, Quote, Workspace } from './model.ts'

export const catalog: Asset[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', category: 'stock' },
  { symbol: 'NVDA', name: 'NVIDIA', category: 'stock' },
  { symbol: 'VOO', name: 'Vanguard S&P 500 ETF', category: 'etf' },
  { symbol: 'BTC', name: 'Bitcoin', category: 'crypto' },
  { symbol: 'MSFT', name: 'Microsoft', category: 'stock' },
  { symbol: 'AMD', name: 'Advanced Micro Devices', category: 'stock' },
  { symbol: 'ETH', name: 'Ethereum', category: 'crypto' },
  { symbol: 'QQQ', name: 'Invesco QQQ Trust', category: 'etf' },
  { symbol: 'TSLA', name: 'Tesla', category: 'stock' },
  { symbol: 'BND', name: 'Vanguard Total Bond Market ETF', category: 'etf' },
]
export const aliases: Record<string, string> = {
  AAPL: '苹果公司',
  NVDA: '英伟达',
  VOO: '标普 500 指数基金',
  BTC: '比特币',
  MSFT: '微软',
  ETH: '以太坊',
  AMD: '超威半导体',
}
const anchors = [
  [0, 0],
  [0.16, 0.09],
  [0.27, -0.23],
  [0.4, 0.15],
  [0.49, -0.1],
  [0.54, 0.08],
  [0.59, 0.3],
  [0.63, 0.39],
  [0.68, 0.34],
  [0.72, 0.57],
  [0.765, 0.14],
  [0.79, 0.37],
  [0.82, 0.32],
  [0.855, 0.6],
  [0.885, 0.66],
  [0.91, 0.84],
  [0.938, 0.62],
  [0.96, 0.85],
  [0.985, 0.91],
  [1, 1],
]
function demoQuotes(asset: Asset, startPrice: number, endPrice: number, seed: number, end: string): Quote[] {
  let random = seed * 9173 + 29,
    drift = 0
  const start = addDays(end, -365)
  return Array.from({ length: 366 }, (_, i) => {
    const t = i / 365
    const high =
      anchors[
        Math.max(
          1,
          anchors.findIndex((a) => a[0] >= t),
        )
      ]
    const low = anchors[anchors.indexOf(high) - 1]
    const factor = low[1] + ((high[1] - low[1]) * (t - low[0])) / (high[0] - low[0])
    random = (Math.imul(1664525, random) + 1013904223) >>> 0
    drift = drift * 0.68 + (random / 4294967296 - 0.5) * 0.012
    const edge = Math.min(1, i / 8, (365 - i) / 7)
    const variation =
      (Math.sin(i * 1.79) * 0.0035 + Math.sin(i * 0.49) * 0.003 + Math.sin(i * 0.18 + seed) * 0.005 + drift) *
      edge
    const price = (startPrice + (endPrice - startPrice) * factor) * (1 + variation)
    return {
      symbol: asset.symbol,
      date: addDays(start, i),
      price: i === 365 ? endPrice : Number(price.toFixed(2)),
    }
  })
}
export function demoBook(end = today()): Book {
  const book = emptyBook('示例组合')
  book.example = true
  book.assets = catalog.slice(0, 6)
  function record(offset: number, type: Entry['type'], values: Partial<Entry>) {
    book.entries.push({
      id: 'example-' + book.entries.length,
      date: addDays(end, offset),
      type,
      symbol: '',
      price: 0,
      units: 0,
      fee: 0,
      amount: 0,
      memo: '',
      ...values,
    })
  }
  record(-365, 'deposit', { amount: 114000, memo: '初始投资资金' })
  const trades = [
    { units: 140, price: 213, last: 245.6, fee: 8.5 },
    { units: 160, price: 140.5, last: 180.45, fee: 7 },
    { units: 48, price: 482, last: 540.25, fee: 6 },
    { units: 0.16, price: 102000, last: 97553.75, fee: 9 },
    { units: 23, price: 426, last: 487.9, fee: 3 },
  ]
  trades.forEach((trade, i) => {
    const asset = book.assets[i]
    record(-364 + i, 'buy', { symbol: asset.symbol, price: trade.price, units: trade.units, fee: trade.fee })
    book.quotes.push(...demoQuotes(asset, trade.price, trade.last, i + 1, end))
  })
  record(-34, 'dividend', { symbol: 'VOO', amount: 76.5, memo: '基金分配' })
  record(-22, 'buy', { symbol: 'AMD', units: 10, price: 144.5, fee: 1 })
  record(-8, 'sell', { symbol: 'AMD', units: 10, price: 137.15, fee: 2 })
  return book
}
export function newWorkspace(): Workspace {
  const book = demoBook()
  return { version: 1, revision: 0, active: book.id, books: [book] }
}
