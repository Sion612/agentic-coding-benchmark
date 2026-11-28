import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyPortfolio } from '../src/core/ledger.ts'
import {
  decodeBackup,
  encodeBackup,
  exportTransactionsCsv,
  loadWorkspace,
  saveWorkspace,
  STORAGE_KEY,
} from '../src/core/storage.ts'

test('a stale edit or malformed archive cannot replace newer stored data', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const values = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  })
  try {
    const initial = loadWorkspace()
    saveWorkspace(initial, initial)
    const stale = loadWorkspace()
    const otherTab = loadWorkspace()
    const current = { ...otherTab, personal: { ...otherTab.personal, name: '新版账本' } }
    saveWorkspace(current, otherTab)
    const before = values.get(STORAGE_KEY)
    assert.throws(() => saveWorkspace({ ...stale, active: 'personal' }, stale), /其他标签页/)
    assert.equal(values.get(STORAGE_KEY), before)

    values.set(STORAGE_KEY, '{malformed')
    assert.throws(loadWorkspace, /本地存档读取失败/)
    assert.throws(() => saveWorkspace(current, otherTab), /本地存档读取失败/)
    assert.equal(values.get(STORAGE_KEY), '{malformed')
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

test('JSON preserves the full ledger and CSV safely quotes spreadsheet cells', () => {
  const p = emptyPortfolio('往返测试', 'CNY')
  p.transactions.push({
    id: 'record-1',
    date: '2020-01-01',
    type: 'deposit',
    amount: 100,
    fee: 0,
    note: '=SUM(1,2)\n"附注"',
  })
  assert.deepEqual(decodeBackup(encodeBackup(p)), p)
  assert.throws(() => decodeBackup('[]'), /格式或版本无效/)
  const csv = exportTransactionsCsv(p)
  assert.ok(csv.startsWith('\uFEFF'))
  assert.ok(csv.includes('"\'=SUM(1,2)\n""附注"""'))
  assert.ok(csv.includes('"CNY"'))
})
