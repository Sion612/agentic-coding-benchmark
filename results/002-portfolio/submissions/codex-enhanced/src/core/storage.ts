import { emptyPortfolio, validatePortfolio } from './ledger.ts'
import type { Portfolio, TxType } from './ledger.ts'
import { createDemo } from './seed.ts'

export type BookId = 'demo' | 'personal'

export interface Workspace {
  version: 1
  active: BookId
  demo: Portfolio
  personal: Portfolio
}

export const STORAGE_KEY = 'folio.workspace.v1'

// Chromium can grant a Web Lock in another renderer before that renderer's
// localStorage cache has observed the preceding writer. IndexedDB only stores
// a fingerprint as a cross-renderer receipt. The portfolio lives in localStorage.
const markerStore = 'receipts'
let coordinationDb: Promise<IDBDatabase | null> | undefined
let coordinatedBefore = false
let initialDrift: { marker: string; visible: string } | undefined

function openCoordinationDb(): Promise<IDBDatabase | null> {
  if (!coordinationDb)
    coordinationDb = new Promise((resolve) => {
      try {
        if (!globalThis.crypto?.subtle || !globalThis.indexedDB) return resolve(null)
        const request = indexedDB.open('folio.write-coordination', 1)
        let blocked = false
        request.onupgradeneeded = () => request.result.createObjectStore(markerStore)
        request.onblocked = () => {
          blocked = true
          resolve(null)
        }
        request.onerror = () => resolve(null)
        request.onsuccess = () => {
          const db = request.result
          if (blocked) {
            db.close()
            return
          }
          db.onversionchange = () => {
            db.close()
            coordinationDb = undefined
          }
          resolve(db)
        }
      } catch {
        resolve(null)
      }
    })
  return coordinationDb
}

function receipt(db: IDBDatabase, next?: string): Promise<string | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(markerStore, next === undefined ? 'readonly' : 'readwrite')
    const store = tx.objectStore(markerStore)
    const request = next === undefined ? store.get(STORAGE_KEY) : store.put(next, STORAGE_KEY)
    tx.oncomplete = () => resolve(next ?? (typeof request.result === 'string' ? request.result : undefined))
    tx.onabort = () => reject(tx.error)
  })
}

async function fingerprint(raw: string | null) {
  if (raw === null) return 'empty'
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function forgetCoordinator(db: IDBDatabase) {
  db.close()
  coordinationDb = Promise.resolve(null)
}

function conflict() {
  return new Error('存档已在其他标签页中变更，请刷新页面后重试。')
}

async function checkAndRun<T>(operation: () => T): Promise<T> {
  const db = await openCoordinationDb()
  if (!db) return operation()
  let marker: string | undefined
  let before: string | null
  let visible: string
  try {
    marker = await receipt(db)
    before = readSaved()
    visible = await fingerprint(before)
    const latest = readSaved()
    if (latest !== before) {
      before = latest
      visible = await fingerprint(latest)
    }
  } catch {
    forgetCoordinator(db)
    return operation()
  }
  if (marker !== undefined && marker !== visible) {
    if (!coordinatedBefore && !observation) {
      // A new page may open an older archive, a cleared store, or an interrupted
      // commit. Keep the original ledger authoritative for loading or recovery.
      initialDrift = { marker, visible }
    } else if (initialDrift?.marker !== marker || initialDrift.visible !== visible) throw conflict()
  }
  coordinatedBefore = true
  let completed = false
  try {
    const result = await operation()
    completed = true
    return result
  } finally {
    try {
      const after = readSaved()
      if (after !== before || (completed && marker === undefined)) {
        await receipt(db, after === before ? visible : await fingerprint(after))
        initialDrift = undefined
      }
    } catch {
      forgetCoordinator(db)
    }
  }
}

export async function withStorageLock<T>(operation: () => T): Promise<T> {
  const locks = globalThis.navigator?.locks
  if (typeof locks?.request !== 'function') return operation()
  return locks.request(STORAGE_KEY, { mode: 'exclusive' }, () => checkAndRun(operation))
}

// Keep the original stored bytes as the optimistic baseline, even when objects
// are copied by a caller or an imported archive used different JSON spacing.
let observation: { raw: string | null; normalized: string } | undefined
const baselines = new WeakMap<Workspace, string | null>()

function remember(workspace: Workspace, raw: string | null, normalized: string) {
  baselines.set(workspace, raw)
  observation = { raw, normalized }
}

function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    throw new Error('无法读取本地存储，请在浏览器中允许此站点保存数据。')
  }
}

function validateWorkspace(value: unknown): asserts value is Workspace {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('version' in value) ||
    value.version !== 1 ||
    !('active' in value) ||
    (value.active !== 'demo' && value.active !== 'personal') ||
    !('demo' in value) ||
    !('personal' in value)
  ) {
    throw new Error('无法识别工作区格式或版本。')
  }
  validatePortfolio(value.demo)
  validatePortfolio(value.personal)
}

function parseWorkspace(raw: string): Workspace {
  try {
    const value: unknown = JSON.parse(raw)
    validateWorkspace(value)
    return value
  } catch (error) {
    const detail =
      error instanceof SyntaxError ? 'JSON 格式错误。' : error instanceof Error ? error.message : '格式错误。'
    throw new Error('本地存档读取失败。' + detail)
  }
}

export function loadWorkspace(): Workspace {
  const raw = readSaved()
  const workspace: Workspace =
    raw === null
      ? { version: 1, active: 'demo', demo: createDemo(), personal: emptyPortfolio('我的投资组合', 'USD') }
      : parseWorkspace(raw)
  remember(workspace, raw, JSON.stringify(workspace))
  return workspace
}

export function saveWorkspace(workspace: Workspace, previous?: Workspace): void {
  validateWorkspace(workspace)
  const serialized = JSON.stringify(workspace)
  const current = readSaved()
  if (current === serialized) {
    remember(workspace, serialized, serialized)
    return
  }
  // Verify unfamiliar bytes before overwriting. Formatting changes and repeated
  // saves of the same archive represent the same successful state.
  const normalized =
    current === null
      ? undefined
      : current === observation?.raw
        ? observation.normalized
        : JSON.stringify(parseWorkspace(current))
  if (normalized === serialized) {
    remember(workspace, current, serialized)
    return
  }
  const reference = previous ?? workspace
  const previousJson = previous ? JSON.stringify(previous) : undefined
  let expected = observation?.raw
  if (baselines.has(reference)) expected = baselines.get(reference)
  else if (previous && previousJson !== observation?.normalized) expected = previousJson
  const initial = current === null && expected === undefined
  const samePrevious = normalized !== undefined && normalized === previousJson
  if (!initial && current !== expected && !samePrevious) {
    throw conflict()
  }
  try {
    localStorage.setItem(STORAGE_KEY, serialized)
  } catch {
    throw new Error('保存失败。请检查浏览器存储权限和剩余空间，并导出备份。')
  }
  remember(workspace, serialized, serialized)
}

export function decodeBackup(text: string): Portfolio {
  let parsed: unknown
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('无法读取 JSON，请选择 Folio 导出的组合备份。')
  }
  validatePortfolio(parsed)
  return parsed
}

export function encodeBackup(portfolio: Portfolio): string {
  validatePortfolio(portfolio)
  return JSON.stringify(portfolio, null, 2)
}

const transactionNames: Record<TxType, string> = {
  buy: '买入',
  sell: '卖出',
  deposit: '入金',
  withdraw: '出金',
  dividend: '分红',
}

function csvCell(value: string | number | undefined): string {
  if (value === undefined) return ''
  if (typeof value === 'number') return String(value)
  const formula = /^[\t\n\r]|^[\s\u0000-\u0020]*[=+@\-＝＋＠－]/u.test(value)
  const safe = formula ? "'" + value : value
  return '"' + safe.replace(/"/g, '""') + '"'
}

export function exportTransactionsCsv(portfolio: Portfolio): string {
  const assets = new Map(portfolio.assets.map((asset) => [asset.symbol, asset]))
  const rows: (string | number | undefined)[][] = [
    [
      '流水编号',
      '日期',
      '交易类型',
      '资产代码',
      '资产名称',
      '资产类别',
      '数量',
      '成交单价',
      '资金金额',
      '手续费',
      '币种',
      '备注',
    ],
  ]
  for (const tx of portfolio.transactions) {
    const asset = assets.get(tx.symbol ?? '')
    rows.push([
      tx.id,
      tx.date,
      transactionNames[tx.type],
      tx.symbol,
      asset?.name,
      asset?.category,
      tx.quantity,
      tx.price,
      tx.amount,
      tx.fee,
      portfolio.currency,
      tx.note,
    ])
  }
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename.replace(/[<>:"/\\|?*]/g, '_')
  link.hidden = true
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    // Give the browser time to claim the blob, including on mobile Safari.
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
  }
}
