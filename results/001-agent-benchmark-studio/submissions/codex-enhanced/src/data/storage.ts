import { isBenchmarkRecord } from './model.ts';
import type { BenchmarkRecord } from './model.ts';
import { createSeedRecords } from './seed.ts';

export const STORAGE_KEY = 'agent-benchmark-studio.records.v1';
// A first visit can create this snapshot synchronously without racing a saved edit in another tab.
const INITIAL_RECORDS_KEY = STORAGE_KEY + '.initial';
const invalidDataMessage = '本地评测数据的格式或版本无法读取，原始数据已保留。';

interface Snapshot {
  version: 1;
  workspace: string;
  revision: number;
  records: BenchmarkRecord[];
}

function decode(raw: string): Snapshot {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error(invalidDataMessage);
  }
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1
    || !('records' in value) || !Array.isArray(value.records) || !value.records.every(isBenchmarkRecord)) {
    throw new Error(invalidDataMessage);
  }
  const records: BenchmarkRecord[] = value.records;
  if (new Set(records.map(record => record.id)).size !== records.length) throw new Error(invalidDataMessage);
  const workspace = 'workspace' in value ? value.workspace : 'legacy';
  const revision = 'revision' in value ? value.revision : 0;
  if (typeof workspace !== 'string' || !workspace || typeof revision !== 'number'
    || !Number.isSafeInteger(revision) || revision < 0) throw new Error(invalidDataMessage);
  return { version: 1, workspace, revision, records };
}

function readRaw(key: string): string | null {
  try {
    return globalThis.localStorage.getItem(key);
  } catch {
    throw new Error('无法读取本地评测记录，请检查浏览器的存储权限。');
  }
}

function readSnapshot(): Snapshot | null {
  const raw = readRaw(STORAGE_KEY) ?? readRaw(INITIAL_RECORDS_KEY);
  return raw === null ? null : decode(raw);
}

function newSnapshot(): Snapshot {
  const workspace = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random();
  return { version: 1, workspace, revision: 0, records: createSeedRecords() };
}

function persist(key: string, raw: string): void {
  try {
    globalThis.localStorage.setItem(key, raw);
  } catch {
    throw new Error('写入本地存储失败，请检查浏览器的存储权限和剩余空间后重试。');
  }
}

export function loadRecords(): { records: BenchmarkRecord[]; error: string | null } {
  let records: BenchmarkRecord[] = [];
  try {
    const existing = readSnapshot();
    if (existing) return { records: existing.records, error: null };
    const initial = newSnapshot();
    records = initial.records;
    persist(INITIAL_RECORDS_KEY, JSON.stringify(initial));
    return { records: readSnapshot()?.records ?? records, error: null };
  } catch (error) {
    return { records, error: error instanceof Error ? error.message : '读取本地评测记录时出错。' };
  }
}

type Mutation = (current: BenchmarkRecord[]) => BenchmarkRecord[];

function nextSnapshot(current: Snapshot, change: Mutation): Snapshot {
  if (current.revision === Number.MAX_SAFE_INTEGER) throw new Error('本地记录版本超出范围，原始数据已保留。');
  return { ...current, revision: current.revision + 1, records: change(current.records) };
}

const transactionStore = 'snapshots';

function openTransactionStore(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const file = globalThis.location?.protocol === 'file:' ? globalThis.location.pathname : '';
    const request = factory.open('agent-benchmark-studio.transactions.v1' + file, 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(transactionStore);
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error('本地存储正在另一页面升级，请关闭旧页面后重试。'));
    };
  });
}

// Web Locks serialize script callbacks. A different renderer may still have a stale
// localStorage cache when the lock arrives. IndexedDB gives each writer the last
// committed snapshot within the same read/write transaction.
function commit(db: IDBDatabase, change: Mutation): Promise<BenchmarkRecord[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(transactionStore, 'readwrite');
    const store = tx.objectStore(transactionStore);
    const read = store.get(STORAGE_KEY);
    let failure: unknown;
    let next: Snapshot;
    let mirror: string | undefined;
    let previous: string | null = null;

    function abort(error: unknown) {
      failure = error;
      tx.abort();
    }

    read.onsuccess = () => {
      try {
        const local = readSnapshot();
        const last = read.result === undefined ? null : decode(read.result);
        // A fresh local workspace has its own ID, including after the display store is cleared.
        const useCommitted = last && (!local || (last.workspace === local.workspace && last.revision >= local.revision));
        const current = useCommitted ? last : local ?? newSnapshot();
        next = nextSnapshot(current, change);
        const raw = JSON.stringify(next);
        const write = store.put(raw, STORAGE_KEY);
        write.onsuccess = () => {
          try {
            previous = readRaw(STORAGE_KEY);
            persist(STORAGE_KEY, raw);
            mirror = raw;
          } catch (error) {
            abort(error);
          }
        };
      } catch (error) {
        abort(error);
      }
    };

    tx.oncomplete = () => resolve(next.records);
    tx.onabort = () => {
      try {
        // The display snapshot was written only after the DB write was accepted.
        // If the final commit failed, restore its former value before releasing the lock.
        if (mirror !== undefined && readRaw(STORAGE_KEY) === mirror) {
          if (previous === null) globalThis.localStorage.removeItem(STORAGE_KEY);
          else persist(STORAGE_KEY, previous);
        }
      } catch {
        reject(new Error('本地事务中断且显示缓存未能还原，请检查存储权限后重新打开工作台。'));
        return;
      }
      reject(failure ?? new Error('本地事务未能保存，请检查剩余空间后重试。'));
    };
  });
}

async function applyMutation(change: Mutation): Promise<BenchmarkRecord[]> {
  let db: IDBDatabase | undefined;
  try {
    if (globalThis.indexedDB) db = await openTransactionStore(globalThis.indexedDB);
  } catch (error) {
    if (!(error instanceof DOMException && ['SecurityError', 'NotSupportedError'].includes(error.name))) {
      throw new Error('暂时无法打开本地事务存储，请检查浏览器权限并重试。');
    }
  }
  if (db) {
    try {
      return await commit(db, change);
    } finally {
      db.close();
    }
  }
  const current = readSnapshot() ?? newSnapshot();
  const next = nextSnapshot(current, change);
  persist(STORAGE_KEY, JSON.stringify(next));
  return next.records;
}

async function mutate(change: Mutation): Promise<BenchmarkRecord[]> {
  let locks: LockManager | undefined;
  try {
    locks = globalThis.navigator?.locks;
  } catch {
    // Some file origins expose the API but deny access to its getter.
  }
  if (!locks) return applyMutation(change);
  let entered = false;
  try {
    return await locks.request(STORAGE_KEY, () => {
      entered = true;
      return applyMutation(change);
    });
  } catch (error) {
    if (entered) throw error;
    if (error instanceof DOMException && ['SecurityError', 'NotSupportedError'].includes(error.name)) return applyMutation(change);
    throw new Error('暂时无法锁定本地评测记录，请重试。');
  }
}

function checkRecord(record: BenchmarkRecord): void {
  if (!isBenchmarkRecord(record)) throw new Error('评测记录有无效字段，请检查文本、日期、耗时、干预次数和质量评分。');
}

function locateUnchanged(records: BenchmarkRecord[], expected: BenchmarkRecord): number {
  checkRecord(expected);
  const index = records.findIndex(record => record.id === expected.id);
  if (index === -1) throw new Error('这条记录已被删除，请关闭详情并重新选择记录。');
  const fields = Object.keys(expected) as (keyof BenchmarkRecord)[];
  if (fields.some(field => records[index][field] !== expected[field])) {
    throw new Error('这条记录已在其他页面修改，请重新打开最新记录再操作。');
  }
  return index;
}

export function addRecord(record: BenchmarkRecord): Promise<BenchmarkRecord[]> {
  return mutate(records => {
    checkRecord(record);
    if (records.some(item => item.id === record.id)) throw new Error('记录编号已存在，请重新添加。');
    return [...records, record];
  });
}

export function updateRecord(expected: BenchmarkRecord, next: BenchmarkRecord): Promise<BenchmarkRecord[]> {
  return mutate(records => {
    const index = locateUnchanged(records, expected);
    checkRecord(next);
    if (next.id !== expected.id) throw new Error('编辑记录时不能更改编号。');
    records[index] = next;
    return records;
  });
}

export function deleteRecord(expected: BenchmarkRecord): Promise<BenchmarkRecord[]> {
  return mutate(records => {
    const index = locateUnchanged(records, expected);
    records.splice(index, 1);
    return records;
  });
}
