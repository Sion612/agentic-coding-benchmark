import assert from 'node:assert/strict'
import test from 'node:test'
import {
  emptyPortfolio,
  history,
  latestDate,
  snapshot,
  today,
  transactionCashFlow,
  validatePortfolio,
} from '../src/core/ledger.ts'
import type { Portfolio, Transaction } from '../src/core/ledger.ts'
import { createDemo } from '../src/core/seed.ts'

function fixture(): Portfolio {
  const p = emptyPortfolio('测试组合')
  p.assets = [{ symbol: 'ABC', name: '示例股票', category: 'stock' }]
  p.transactions = [
    { id: '1', date: '2024-01-01', type: 'deposit', amount: 1000, fee: 1, note: '' },
    { id: '2', date: '2024-01-01', type: 'buy', symbol: 'ABC', quantity: 3, price: 100, fee: 3, note: '' },
    { id: '3', date: '2024-01-02', type: 'buy', symbol: 'ABC', quantity: 2, price: 110, fee: 2, note: '' },
    { id: '4', date: '2024-01-03', type: 'sell', symbol: 'ABC', quantity: 2, price: 125, fee: 1, note: '' },
    { id: '5', date: '2024-01-03', type: 'dividend', symbol: 'ABC', amount: 5, fee: 0.5, note: '' },
    { id: '6', date: '2024-01-03', type: 'withdraw', amount: 100, fee: 1, note: '' },
  ]
  p.quotes = [
    { symbol: 'ABC', date: '2024-01-01', price: 102 },
    { symbol: 'ABC', date: '2024-01-02', price: 120 },
  ]
  return p
}

test('weighted average, sale proceeds, dividends and cash fees reconcile to cent-level NAV', () => {
  const p = fixture()
  validatePortfolio(p)
  const s = snapshot(p)
  assert.equal(s.date, '2024-01-03')
  assert.equal(s.netValue, 1001.5)
  assert.equal(s.cash, 626.5)
  assert.equal(s.netContributed, 900)
  assert.equal(s.totalGain, 101.5)
  assert.equal(s.realizedGain, 41.5)
  assert.equal(s.unrealizedGain, 60)
  assert.equal(s.dailyGain, 27.5)
  assert.equal(s.previousNetValue, 1074)
  assert.equal(s.positions[0].quantity, 3)
  assert.equal(s.positions[0].costBasis, 315)
  assert.equal(s.positions[0].averageCost, 105)
  assert.equal(s.positions[0].gainPercent, 60 / 315)
  assert.equal(s.positions[0].weight, 375 / 1001.5)
  p.transactions.push({
    id: '7',
    date: '2024-01-04',
    type: 'sell',
    symbol: 'ABC',
    quantity: 3,
    price: 110,
    fee: 2,
    note: '',
  })
  const closed = snapshot(p)
  assert.deepEqual(closed.positions, [])
  assert.equal(closed.cash, 954.5)
  assert.equal(closed.realizedGain, 54.5)
  assert.equal(closed.unrealizedGain, 0)
})

test('replay values only available information and gives closing quotes priority over executions', () => {
  const p = fixture()
  const dates = ['2023-12-31', '2024-01-01', '2024-01-02', '2024-01-03', '2024-01-04']
  const points = history(p, dates[0], dates[4])
  assert.deepEqual(
    points.map((x) => x.value),
    [0, 1002, 1074, 1001.5, 1001.5],
  )
  assert.deepEqual(
    points.map((x) => x.dailyGain),
    [0, 2, 72, 27.5, 0],
  )
  for (const point of points) {
    const s = snapshot(p, point.date)
    assert.deepEqual(point, {
      date: s.date,
      value: s.netValue,
      cash: s.cash,
      gain: s.totalGain,
      dailyGain: s.dailyGain,
    })
  }
  assert.equal(snapshot(p, '2024-01-02').positions[0].price, 120)
  assert.equal(snapshot(p, '2024-01-03').positions[0].price, 125)
  assert.equal(snapshot(p, '2024-01-04').positions[0].priceDate, '2024-01-03')
  p.quotes.push({ symbol: 'ABC', date: '2024-01-04', price: 0 })
  validatePortfolio(p)
  const writtenDown = snapshot(p)
  assert.equal(writtenDown.positions[0].gain, -315)
  assert.equal(writtenDown.netValue, writtenDown.cash)
})

test('revalidating historical transactions rejects intermediate overdrafts, short sales and unfunded fees', () => {
  const p = fixture()
  p.transactions[0].date = '2024-01-02'
  assert.throws(() => validatePortfolio(p), /2024-01-01.*现金不足/)
  const reversed = fixture()
  const [first, second] = reversed.transactions
  reversed.transactions.splice(0, 2, second, first)
  assert.throws(() => validatePortfolio(reversed), /现金不足/)
  const oversold = fixture()
  oversold.transactions[3].quantity = 6
  assert.throws(() => validatePortfolio(oversold), /持仓不足/)
  const fees = fixture()
  fees.transactions[0].amount = 303
  assert.throws(() => validatePortfolio(fees), /现金不足/)
})

test('preview and ledger use identical decimal multiplication, including fractional quantities', () => {
  const p = emptyPortfolio()
  p.assets.push({ symbol: 'C', name: '测试币', category: 'crypto' })
  const tx: Transaction = {
    id: 'b',
    type: 'buy',
    date: '2024-01-01',
    symbol: 'C',
    quantity: 1,
    price: 1.005,
    fee: 0.02,
    note: '',
  }
  assert.equal(transactionCashFlow(tx), -1.03)
  assert.equal(transactionCashFlow({ ...tx, type: 'sell' }), 0.99)
  p.transactions = [
    { id: 'a', type: 'deposit', date: tx.date, amount: 2, fee: 0, note: '' },
    tx,
    { ...tx, id: 'c', quantity: 1e-8, price: 1_000_000, fee: 0 },
  ]
  validatePortfolio(p)
  assert.equal(snapshot(p).cash, 0.96)
  assert.equal(snapshot(p).positions[0].quantity, 1.00000001)
  assert.throws(() => transactionCashFlow({ ...tx, quantity: 1e-9 }), /8 位/)
  assert.throws(() => transactionCashFlow({ ...tx, quantity: 1e-8 }), /不足 0.01/)
  assert.throws(() => transactionCashFlow({ ...tx, fee: 0.001 }), /2 位/)
})

test('import validation rejects malformed, duplicate, unknown and future-dated records', () => {
  const p = fixture()
  const corrupted: unknown[] = [
    null,
    { ...p, currency: 'XXX' },
    { ...p, assets: p.assets.concat({ ...p.assets[0], symbol: 'abc' }) },
    { ...p, quotes: [...p.quotes, p.quotes[0]] },
    { ...p, quotes: [{ ...p.quotes[0], symbol: 'GHOST' }] },
    { ...p, quotes: [{ ...p.quotes[0], date: '2023-02-29' }] },
    { ...p, quotes: [{ ...p.quotes[0], date: '9999-12-31' }] },
    { ...p, quotes: [{ ...p.quotes[0], price: Infinity }] },
    { ...p, transactions: [...p.transactions, p.transactions[0]] },
    { ...p, transactions: [{ ...p.transactions[0], price: {} }] },
    { ...p, transactions: [{ ...p.transactions[0], quantity: '2' }] },
    { ...p, transactions: [p.transactions[0], { ...p.transactions[1], amount: {} }] },
    { ...p, transactions: [{ ...p.transactions[0], amount: 0.001 }] },
    { ...p, transactions: [{ ...p.transactions[0], fee: NaN }] },
  ]
  for (const value of corrupted) assert.throws(() => validatePortfolio(value))
})

test('empty and long-range histories preserve endpoints and prior-calendar-day earnings', () => {
  const empty = emptyPortfolio('空账本', 'CNY')
  validatePortfolio(empty)
  assert.equal(latestDate(empty), today())
  assert.equal(snapshot(empty).netValue, 0)
  assert.deepEqual(snapshot(empty).positions, [])
  const p = fixture()
  const chart = history(p, '1900-01-01', '2024-01-03')
  assert.ok(chart.length <= 1096)
  assert.equal(chart[0].date, '1900-01-01')
  assert.equal(chart.at(-1)?.date, '2024-01-03')
  assert.equal(chart.at(-1)?.dailyGain, 27.5)
  assert.throws(() => history(p, '2024-04-01', '2024-03-01'))
})

test('demo metrics are derived from the supplied ledger and survive a move to an earlier device date', () => {
  for (const frame of [today(), '2024-08-03']) {
    const p = createDemo(frame)
    validatePortfolio(p)
    const s = snapshot(p)
    assert.equal(s.date, frame < '2026-11-27' ? frame : '2026-11-27')
    assert.equal(s.netValue, 128450.8)
    assert.equal(s.cash, 12047.86)
    assert.equal(s.netContributed, 110000)
    assert.equal(s.totalGain, 18450.8)
    assert.equal(s.dailyGain, 842.16)
    assert.equal(s.positions.length, 5)
    assert.equal(history(p, s.date, s.date)[0].value, s.netValue)
  }
})
