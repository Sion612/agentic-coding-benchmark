import { useEffect, useRef, useState } from 'react'
import { isRecord, type TaskRecord } from './model.ts'
import { sampleRecords } from './seed.ts'

const databaseName = 'agent-benchmark-studio'
const storeName = 'workspaces'
const workspaceKey = 'primary'
const unreadable = '无法读取本地记录。请检查浏览器的存储权限或数据格式后刷新，原有内容已保留。'
const unwritable = '浏览器未能写入本地存储。请检查可用空间或存储权限，再重试保存。'
const conflict = '这条记录已在其他页面变更，请关闭窗口并重新打开最新记录。'
type Snapshot = { records: TaskRecord[]; issue: string; loading: boolean }
let connection: Promise<IDBDatabase> | undefined

function openDatabase() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1)
      let blocked = false
      request.onupgradeneeded = () => request.result.createObjectStore(storeName)
      request.onerror = () => reject(new Error(unreadable))
      request.onblocked = () => {
        blocked = true
        reject(new Error('本地数据库正被另一个版本占用，请关闭旧页面并刷新。'))
      }
      request.onsuccess = () => {
        const db = request.result
        if (blocked) {
          db.close()
          return
        }
        db.onversionchange = () => {
          db.close()
          connection = undefined
        }
        resolve(db)
      }
    }).catch((error) => {
      connection = undefined
      throw error
    })
  }
  return connection
}

function decode(data: unknown): TaskRecord[] {
  if (data === undefined) return sampleRecords()
  const document = data as { version?: unknown; records?: unknown } | null
  if (
    document?.version !== 1 ||
    !Array.isArray(document.records) ||
    !document.records.every(isRecord) ||
    new Set(document.records.map((r) => r.id)).size !== document.records.length
  )
    throw new Error(unreadable)
  return document.records
}

// Read, validate and write in ONE IndexedDB transaction, including first-use initialization.
// IndexedDB serializes transactions across tabs before the read happens.
async function transaction(mutate?: (latest: TaskRecord[]) => TaskRecord[]) {
  const db = await openDatabase()
  return new Promise<TaskRecord[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite')
    const store = tx.objectStore(storeName)
    const read = store.get(workspaceKey)
    let result: TaskRecord[] = []
    let failure = unreadable
    read.onsuccess = () => {
      try {
        const latest = decode(read.result)
        result = mutate ? mutate(latest) : latest
        if (mutate || read.result === undefined) {
          failure = unwritable
          store.put({ version: 1, records: result }, workspaceKey)
        }
      } catch (error) {
        if (error instanceof Error && !(error instanceof DOMException)) failure = error.message
        tx.abort()
      }
    }
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(new Error(failure))
  })
}

export function useRecordStore() {
  const [snapshot, setSnapshot] = useState<Snapshot>({ records: [], issue: '', loading: true })
  const channel = useRef<BroadcastChannel | null>(null)
  useEffect(() => {
    let active = true
    const refresh = () => {
      transaction()
        .then((records) => {
          if (active) setSnapshot({ records, issue: '', loading: false })
        })
        .catch((error) => {
          if (active)
            setSnapshot((old) => ({
              ...old,
              issue: error instanceof Error ? error.message : unreadable,
              loading: false,
            }))
        })
    }
    const onVisible = () => {
      if (!document.hidden) refresh()
    }
    if (typeof BroadcastChannel === 'function') {
      try {
        channel.current = new BroadcastChannel(databaseName)
        channel.current.onmessage = refresh
      } catch {
        /* Visibility refresh also works with a restricted local-file origin. */
      }
    }
    refresh()
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      channel.current?.close()
      channel.current = null
    }
  }, [])

  async function change(previous: TaskRecord | null, next: TaskRecord | null) {
    try {
      const records = await transaction((latest) => {
        const id = (previous ?? next)!.id
        const stored = latest.find((r) => r.id === id)
        if (JSON.stringify(stored ?? null) !== JSON.stringify(previous)) {
          setSnapshot({ records: latest, issue: '', loading: false })
          throw new Error(conflict)
        }
        if (next && !isRecord(next)) throw new Error('记录格式有误，请检查所有必填字段。')
        if (!next) return latest.filter((r) => r.id !== id)
        if (!previous) return [...latest, next]
        return latest.map((r) => (r.id === id ? next : r))
      })
      setSnapshot({ records, issue: '', loading: false })
    } catch (error) {
      const message = error instanceof Error ? error.message : unwritable
      if (message === unreadable || message === unwritable) setSnapshot((old) => ({ ...old, issue: message }))
      throw new Error(message)
    }
    channel.current?.postMessage('updated')
  }
  return { ...snapshot, change }
}
