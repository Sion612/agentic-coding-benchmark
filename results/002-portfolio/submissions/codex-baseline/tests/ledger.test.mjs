import test from 'node:test'
import assert from 'node:assert/strict'
import { calculate, checkBook, checkStructure, inPeriod, tradeCents } from '../src/domain/ledger.ts'
import { demoBook } from '../src/domain/demo.ts'
import { emptyBook, monthsBefore, validDate } from '../src/domain/model.ts'
import { makeCsv } from '../src/domain/files.ts'

const first = '2025-01-01',
  last = '2025-01-05'
function entry(id, date, type, fields = {}) {
  return { id, date, type, symbol: '', units: 0, price: 0, fee: 0, amount: 0, memo: '', ...fields }
}
function ledger(entries, quotes = []) {
  return {
    ...emptyBook('测试'),
    assets: [{ symbol: 'ABC', name: '本地资产', category: 'stock' }],
    entries,
    quotes,
  }
}
const initial = entry('cash', first, 'deposit', { amount: 1000 })
const buy = entry('b1', first, 'buy', { symbol: 'ABC', units: 2, price: 100, fee: 1 })
const buy2 = entry('b2', '2025-01-02', 'buy', { symbol: 'ABC', units: 2, price: 150, fee: 3 })
const sell = entry('s1', last, 'sell', { symbol: 'ABC', units: 1, price: 160, fee: 2 })
test('demo balances, return attribution, chart endpoint and allocation reconcile', () => {
  const b = demoBook('2025-12-01')
  checkBook(b)
  const p = calculate(b, '2025-12-01')
  assert.equal(p.total, 128430.8)
  assert.equal(p.net, 114000)
  assert.equal(p.cash, 12412.5)
  assert.equal(p.gain, 14430.8)
  assert.equal(p.dividends, 76.5)
  assert.equal(p.realized, -76.5)
  assert.equal(p.gain, p.realized + p.unrealized + p.dividends)
  assert.equal(p.points.at(-1).total, p.total)
  assert.equal(p.holdings.length, 5)
  assert.ok(Math.abs(p.slices.reduce((sum, s) => sum + s.percent, 0) - 100) < 1e-8)
  assert.equal(inPeriod(p.points, '6月')[0].date, '2025-06-01')
})
test('weighted-average basis, transaction fees and partial sale', () => {
  const p = calculate(ledger([initial, buy, buy2, sell]), last)
  assert.equal(p.cash, 654)
  assert.equal(p.holdings[0].cost, 378)
  assert.equal(p.holdings[0].units, 3)
  assert.equal(p.realized, 32)
  assert.equal(p.unrealized, 102)
  assert.equal(p.gain, 134)
})
test('half-cent trades, valuations and CSV use decimal rounding', () => {
  assert.equal(tradeCents(1, 10.075), 1008)
  assert.equal(tradeCents(0.025, 3), 8)
  const t = { ...buy, units: 1, price: 10.075, fee: 0 }
  const p = calculate(ledger([initial, t]), last)
  assert.equal(p.cash, 989.92)
  assert.equal(p.holdings[0].value, 10.08)
  assert.equal(p.gain, 0)
  assert.match(makeCsv([t]), /10\.075,10\.08,0,-10\.08,/)
})
test('dated marks override execution prices on the same day and carry forward', () => {
  const b = ledger(
    [initial, buy, buy2],
    [
      { symbol: 'ABC', date: first, price: 130 },
      { symbol: 'ABC', date: '2025-01-04', price: 160 },
    ],
  )
  const p = calculate(b, last)
  assert.deepEqual(
    p.points.map((p) => p.total),
    [1059, 1096, 1096, 1136, 1136],
  )
  assert.equal(p.holdings[0].quoteDate, '2025-01-04')
})
test('overdraft, oversell and backdated edits that invalidate later balances are rejected', () => {
  assert.throws(() => checkBook(ledger([buy, initial])), /现金不足/)
  assert.throws(() => checkBook(ledger([initial, buy, { ...sell, units: 2.1 }])), /持仓不足/)
  assert.throws(() => checkBook(ledger([{ ...initial, amount: 200 }, buy, buy2])), /现金不足/)
  assert.throws(
    () => checkBook(ledger([initial, buy, entry('w', last, 'withdraw', { amount: 800 })])),
    /现金不足/,
  )
})
test('fractional full liquidation clears remaining rounded cost; net zero and closed positions', () => {
  const b = ledger([
    initial,
    { ...buy, units: 0.01234567, price: 891.12345678 },
    { ...sell, units: 0.01234567, price: 2091.12345678 },
    entry('w', last, 'withdraw', { amount: 1000 }),
  ])
  checkBook(b)
  const p = calculate(b, last)
  assert.equal(p.holdings.length, 0)
  assert.equal(p.gainPct, null)
  assert.equal(p.realized, p.cash)
  assert.equal(p.gain, p.cash)
})
test('empty portfolios and pre-trade quotes do not invent historical values', () => {
  const b = ledger([], [{ symbol: 'ABC', date: first, price: 100 }])
  assert.deepEqual(calculate(b, last).points, [])
  assert.deepEqual(calculate(b, last).slices, [])
})
test('backup validation rejects malformed dates, duplicate IDs or quotes, precision and nonfinite numbers', () => {
  for (const entries of [
    [initial, initial],
    [{ ...initial, date: '2025-02-30' }],
    [{ ...initial, amount: NaN }],
    [initial, { ...buy, units: 0.123456789 }],
    [initial, { ...buy, symbol: 'MISSING' }],
  ]) {
    assert.throws(() => checkStructure(ledger(entries), last))
  }
  const q = { symbol: 'ABC', date: first, price: 100 }
  assert.throws(() => checkStructure(ledger([initial], [q, q]), last))
  assert.equal(validDate('2024-02-29', last), true)
  assert.equal(monthsBefore('2024-03-31', 1), '2024-02-29')
})
test('CSV preserves commas and quotes, neutralizes spreadsheet formulas, and exports cash movements numerically', () => {
  const text = makeCsv([{ ...buy, memo: '=A1,"x"' }])
  assert.ok(text.startsWith('\uFEFF'))
  assert.match(text, /-201,"'=A1,""x"""/)
})
