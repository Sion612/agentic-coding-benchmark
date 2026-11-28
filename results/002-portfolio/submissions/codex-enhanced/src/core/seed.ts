import type { AssetClass, Portfolio, Quote, Transaction } from './ledger.ts'
import { today } from './ledger.ts'

// All transactions and price observations in this example are fictitious.
// A repeatable joint market path lets the example work entirely offline.
const instruments: Array<{
  symbol: string
  name: string
  category: AssetClass
  opening: number
  closing: number
  previous: number
  volatility: number
}> = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    category: 'stock',
    opening: 189.25,
    closing: 238.65,
    previous: 237.14,
    volatility: 0.014,
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    category: 'stock',
    opening: 130.37,
    closing: 170.72,
    previous: 169,
    volatility: 0.022,
  },
  {
    symbol: 'VOO',
    name: 'Vanguard S&P 500 ETF',
    category: 'etf',
    opening: 463.9,
    closing: 548.3,
    previous: 546.31,
    volatility: 0.008,
  },
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    category: 'crypto',
    opening: 81640.74,
    closing: 96450,
    previous: 95580.17,
    volatility: 0.036,
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    category: 'stock',
    opening: 438.61,
    closing: 426.32,
    previous: 422.9,
    volatility: 0.015,
  },
]

const path: Array<[number, number]> = [
  [0, 0],
  [0.08, 0.16],
  [0.15, 0.08],
  [0.23, 0.29],
  [0.28, 0.17],
  [0.35, 0.37],
  [0.4, 0.29],
  [0.46, 0.4],
  [0.5, 0.35],
  [0.54, 0.48],
  [0.57, 0.41],
  [0.6, 0.6],
  [0.63, 0.55],
  [0.67, 0.7],
  [0.7, 0.61],
  [0.74, 0.79],
  [0.77, 0.66],
  [0.81, 0.73],
  [0.85, 0.87],
  [0.88, 0.81],
  [0.91, 0.9],
  [0.94, 0.84],
  [0.97, 0.98],
  [1, 1],
]

function pathAt(time: number): number {
  const next = path.findIndex(([at]) => at >= time)
  if (next <= 0) return next === 0 ? path[0][1] : path[path.length - 1][1]
  const [left, a] = path[next - 1]
  const [right, b] = path[next]
  return a + ((b - a) * (time - left)) / (right - left)
}

function createGenerator(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4_294_967_296 - 0.5
  }
}

const closures = new Set([
  '2026-01-19',
  '2026-02-16',
  '2026-04-03',
  '2026-05-25',
  '2026-06-19',
  '2026-07-03',
  '2026-09-07',
  '2026-11-26',
])

function createQuotes(): Quote[] {
  const openingDate = Date.UTC(2026, 0, 5)
  const days = (Date.UTC(2026, 10, 27) - openingDate) / 86_400_000
  const commonNoise = createGenerator(4471)
  const assetNoise = instruments.map((_, index) => createGenerator(40523 + 39119 * index))
  const offsets = instruments.map(() => 0)
  const quotes: Quote[] = []
  let marketNoise = 0
  for (let day = 0; day <= days; day++) {
    const calendar = new Date(openingDate + day * 86_400_000)
    const date = calendar.toISOString().slice(0, 10)
    const weekday = calendar.getUTCDay()
    const closed = weekday === 0 || weekday === 6 || closures.has(date)
    const time = day / days
    const envelope = Math.sin(Math.PI * time) ** 0.5
    marketNoise = marketNoise * 0.7 + commonNoise() * 0.015
    instruments.forEach((asset, index) => {
      offsets[index] = offsets[index] * 0.65 + assetNoise[index]() * asset.volatility
      if (closed && asset.category !== 'crypto') return
      const baseline = asset.opening + (asset.closing - asset.opening) * pathAt(time)
      let price = Math.round(baseline * (1 + (marketNoise + offsets[index]) * envelope) * 100) / 100
      const prior = asset.category === 'crypto' ? '2026-11-26' : '2026-11-25'
      if (date === prior) price = asset.previous
      if (day === days) price = asset.closing
      quotes.push({ symbol: asset.symbol, date, price })
    })
  }
  return quotes
}

export function createDemo(asOf = today()): Portfolio {
  const rows: Omit<Transaction, 'id'>[] = [
    { date: '2026-01-02', type: 'deposit', amount: 112500, fee: 0, note: '年初投入' },
    {
      date: '2026-01-05',
      type: 'buy',
      symbol: 'AAPL',
      quantity: 120,
      price: 189.25,
      fee: 1,
      note: '建立初始仓位',
    },
    {
      date: '2026-01-05',
      type: 'buy',
      symbol: 'NVDA',
      quantity: 130,
      price: 130.37,
      fee: 1,
      note: '建立初始仓位',
    },
    {
      date: '2026-01-05',
      type: 'buy',
      symbol: 'VOO',
      quantity: 45,
      price: 463.9,
      fee: 1,
      note: '指数基金配置',
    },
    {
      date: '2026-01-05',
      type: 'buy',
      symbol: 'BTC',
      quantity: 0.16,
      price: 81640.74,
      fee: 8.9,
      note: '建立初始仓位',
    },
    {
      date: '2026-01-05',
      type: 'buy',
      symbol: 'MSFT',
      quantity: 32,
      price: 438.61,
      fee: 1,
      note: '建立初始仓位',
    },
    { date: '2026-03-31', type: 'dividend', symbol: 'VOO', amount: 82.4, fee: 0, note: '现金分红' },
    { date: '2026-04-03', type: 'withdraw', amount: 2500, fee: 0, note: '转回个人账户' },
    {
      date: '2026-06-11',
      type: 'buy',
      symbol: 'NVDA',
      quantity: 40,
      price: 153.82,
      fee: 1,
      note: '增加持仓',
    },
    { date: '2026-06-18', type: 'dividend', symbol: 'MSFT', amount: 29.12, fee: 0, note: '现金分红' },
    { date: '2026-09-30', type: 'dividend', symbol: 'VOO', amount: 85.8, fee: 0, note: '季度分红' },
    { date: '2026-10-02', type: 'dividend', symbol: 'NVDA', amount: 1.6, fee: 0, note: '现金分红' },
    {
      date: '2026-10-09',
      type: 'buy',
      symbol: 'AAPL',
      quantity: 20,
      price: 214.31,
      fee: 1,
      note: '增加持仓',
    },
    {
      date: '2026-11-04',
      type: 'buy',
      symbol: 'BTC',
      quantity: 0.02,
      price: 88986,
      fee: 3.6,
      note: '分批购入',
    },
    { date: '2026-11-12', type: 'dividend', symbol: 'AAPL', amount: 36.4, fee: 0, note: '季度分红' },
    {
      date: '2026-11-24',
      type: 'sell',
      symbol: 'NVDA',
      quantity: 10,
      price: 168.24,
      fee: 1,
      note: '部分减仓',
    },
  ]
  const end = '2026-11-27'
  const shift = asOf < end ? Date.parse(asOf + 'T00:00:00Z') - Date.parse(end + 'T00:00:00Z') : 0
  function exampleDate(date: string) {
    return shift === 0 ? date : new Date(Date.parse(date + 'T00:00:00Z') + shift).toISOString().slice(0, 10)
  }
  return {
    version: 1,
    name: '示例投资组合',
    currency: 'USD',
    assets: instruments.map(({ symbol, name, category }) => ({ symbol, name, category })),
    quotes: createQuotes().map((quote) => ({ ...quote, date: exampleDate(quote.date) })),
    transactions: rows.map((tx, index) => ({
      ...tx,
      date: exampleDate(tx.date),
      id: 'demo-' + String(index + 1).padStart(2, '0'),
    })),
  }
}
