import { useCallback, useEffect, useState } from 'react'
import { newWorkspace } from './demo'
import { checkBook } from './ledger'
import { fail } from './model'
import type { Book, Workspace } from './model'

export const storageKey = 'folio.workspace.v1'
function parse(raw: string): Workspace {
  const data = JSON.parse(raw)
  if (
    data?.version !== 1 ||
    !Number.isSafeInteger(data.revision) ||
    data.revision < 0 ||
    !Array.isArray(data.books) ||
    !data.books.length ||
    data.books.length > 50
  )
    fail('工作区文件格式无效。')
  const ids = new Set<string>()
  for (const item of data.books) {
    const book = checkBook(item)
    if (ids.has(book.id)) fail('工作区中含有重复的组合。')
    ids.add(book.id)
  }
  if (!ids.has(data.active)) fail('找不到当前组合。')
  return data as Workspace
}
function persist(next: Workspace) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next))
  } catch {
    fail('浏览器未能保存数据。请检查存储权限和可用空间，并导出备份。')
  }
}
function initial(): { state: Workspace | null; error: string } {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw !== null) return { state: parse(raw), error: '' }
    const fresh = newWorkspace()
    persist(fresh)
    return { state: fresh, error: '' }
  } catch (e) {
    return { state: null, error: e instanceof Error ? e.message : '浏览器存储不可用。' }
  }
}
export type Change = (update: (current: Workspace) => Workspace, expected?: number) => Promise<void>
export type SaveBook = (edit: (current: Book) => Book, expected?: number) => Promise<void>
export function useWorkspace() {
  const [result, setResult] = useState(initial)
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === storageKey || event.key === null))
        setResult(initial())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const change: Change = useCallback(async (update, expected) => {
    function commit() {
      const raw = localStorage.getItem(storageKey)
      if (!raw) fail('工作区已被清除，请刷新后重试。')
      const current = parse(raw)
      if (expected !== undefined && expected !== current.revision) {
        setResult({ state: current, error: '' })
        fail('组合已在其他窗口更新。请关闭此窗口，核对最新数据后重试。')
      }
      const updated = update(current)
      const next = { ...updated, revision: current.revision + 1 }
      if (next.books.length > 50) fail('每个工作区最多可保存 50 个组合。')
      for (const book of next.books) if (!current.books.includes(book)) checkBook(book)
      persist(next)
      setResult({ state: next, error: '' })
    }
    if (navigator.locks) await navigator.locks.request(storageKey, commit)
    else commit()
  }, [])
  return { ...result, change }
}
