import assert from 'node:assert/strict';
import test from 'node:test';
import type { TestContext } from 'node:test';
import {
  STATUSES, STORAGE_KEY, TASK_TYPES, addRecord, createSeedRecords, deleteRecord, formatLocalDate,
  isBenchmarkRecord, loadRecords, summarize, updateRecord,
} from '../src/data/index.ts';
import type { BenchmarkRecord } from '../src/data/index.ts';

const example: BenchmarkRecord = {
  id: 'local-1', title: '核对配置迁移', agent: '本地 Agent', model: '本地模型', type: '后端开发',
  duration: 12.5, interventions: 1, status: '通过', score: 87.5, date: '2024-02-29',
  notes: '旧配置可正常载入。', isSample: false,
};

class MemoryStorage {
  values = new Map<string, string>();
  blockReads = false;
  blockWrites = false;
  getItem(key: string) {
    if (this.blockReads) throw new DOMException('Blocked', 'SecurityError');
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.blockWrites) throw new DOMException('Full', 'QuotaExceededError');
    this.values.set(key, value);
  }
}

function useBrowser(t: TestContext, locks?: unknown) {
  const storage = new MemoryStorage();
  for (const [key, value] of Object.entries({ localStorage: storage, navigator: { locks } })) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  return storage;
}

test('模拟记录的日期、类型覆盖、来源和编号一致', () => {
  const reference = new Date(2026, 2, 14, 23, 59);
  const rows = createSeedRecords(reference);
  assert.equal(rows.length, 24);
  assert.ok(rows.every(row => row.isSample && isBenchmarkRecord(row) && row.notes.length > 0));
  assert.equal(new Set(rows.map(row => row.id)).size, 24);
  assert.equal(new Set(rows.map(row => row.date)).size, 8);
  assert.deepEqual(new Set(rows.map(row => row.status)), new Set(STATUSES));
  for (const name of ['Codex', 'Claude Code', 'Antigravity']) {
    const group = rows.filter(row => row.agent === name);
    assert.equal(group.length, 8);
    assert.deepEqual(new Set(group.map(row => row.type)), new Set(TASK_TYPES));
    assert.equal(new Set(group.map(row => row.date)).size, 8);
  }
  assert.equal(rows[0].date, '2026-02-17');
  assert.equal(rows.at(-1)?.date, formatLocalDate(reference));
  assert.equal(reference.getHours(), 23);
});

test('汇总直接根据给出的记录计算，待验收只从通过率分母排除', () => {
  const records: BenchmarkRecord[] = [
    { ...example, duration: 0, interventions: 0, score: 0 },
    { ...example, status: '未通过', duration: 30, interventions: 3, score: 60 },
    { ...example, agent: '另一 Agent', status: '待验收', duration: 30, interventions: 0, score: 90 },
  ];
  assert.deepEqual(summarize(records), {
    count: 3, agentCount: 2, passed: 1, reviewed: 2, passRate: 50,
    avgDuration: 20, avgInterventions: 1, avgScore: 50,
  });
  assert.deepEqual(summarize([]), {
    count: 0, agentCount: 0, passed: 0, reviewed: 0, passRate: null,
    avgDuration: null, avgInterventions: null, avgScore: null,
  });
  assert.equal(summarize([records[2]]).passRate, null);
  assert.equal(summarize([records[1]]).passRate, 0);
  assert.equal(summarize([records[0]]).avgDuration, 0);
  const hugeDuration = { ...example, duration: Number.MAX_VALUE };
  assert.equal(summarize([hugeDuration, hugeDuration]).avgDuration, Number.MAX_VALUE);
});

test('校验保留零值、小数和闰日，同时拒绝不合法记录', () => {
  assert.ok(isBenchmarkRecord(example));
  assert.ok(isBenchmarkRecord({ ...example, duration: 0, interventions: 0, score: 0, notes: '' }));
  for (const patch of [
    { date: '2023-02-29' }, { date: '2026-11-31' }, { date: '2026-2-03' }, { title: ' ' },
    { model: '' }, { id: '' }, { agent: null }, { score: -1 }, { score: 101 }, { duration: Infinity },
    { interventions: 1.2 }, { interventions: -1 }, { duration: -1 }, { isSample: 'true' },
    { notes: null }, { type: '其他' }, { status: '已评估' },
  ]) assert.equal(isBenchmarkRecord({ ...example, ...patch }), false);
});

test('首次模拟数据按日历固定，跨月刷新仍能读出相同记录', t => {
  const storage = useBrowser(t);
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 2, 14, 8) });
  const initial = loadRecords();
  assert.equal(initial.error, null);
  assert.equal(initial.records.length, 24);
  assert.equal(initial.records.at(-1)?.date, '2026-03-14');
  const stored = new Map(storage.values);
  t.mock.timers.tick(90 * 24 * 60 * 60 * 1000);
  assert.deepEqual(loadRecords(), initial);
  assert.deepEqual(storage.values, stored);
});

test('自定义 Agent 的增、改、删可重读，清空后刷新保持空集', async t => {
  useBrowser(t);
  const initial = loadRecords().records;
  const added = await addRecord(example);
  assert.equal(added.length, initial.length + 1);
  assert.deepEqual(loadRecords().records.at(-1), example);
  const changed = { ...example, score: 0, interventions: 0, notes: '交叉复核后修订。' };
  await updateRecord(example, changed);
  assert.deepEqual(loadRecords().records.at(-1), changed);
  await assert.rejects(addRecord(changed), /编号已存在/);
  await assert.rejects(updateRecord(changed, { ...changed, id: 'other' }), /更改编号/);
  await assert.rejects(updateRecord(changed, { ...changed, duration: -1 }), /无效字段/);
  await deleteRecord(changed);
  await assert.rejects(deleteRecord(changed), /已被删除/);
  for (const row of initial) await deleteRecord(row);
  assert.deepEqual(loadRecords(), { records: [], error: null });
  const firstAfterEmpty = await addRecord(changed);
  assert.deepEqual(firstAfterEmpty, [changed]);
});

test('已获同源锁后读取最新状态，并发独立操作能合并，过时修改与删除会报告冲突', async t => {
  const keys: string[] = [];
  let tail = Promise.resolve();
  useBrowser(t, {
    request(key: string, callback: () => BenchmarkRecord[]) {
      keys.push(key);
      const result = tail.then(callback);
      tail = result.then(() => undefined, () => undefined);
      return result;
    },
  });
  const initial = loadRecords().records;
  const first = { ...initial[0], notes: '已复核第一条记录' };
  const second = { ...initial[1], notes: '已复核第二条记录' };
  await Promise.all([updateRecord(initial[0], first), updateRecord(initial[1], second), addRecord(example)]);
  assert.deepEqual(loadRecords().records.slice(0, 2), [first, second]);
  assert.deepEqual(loadRecords().records.at(-1), example);
  const settled = await Promise.allSettled([
    updateRecord(first, { ...first, score: 81 }),
    updateRecord(first, { ...first, score: 91 }),
  ]);
  assert.deepEqual(settled.map(result => result.status), ['fulfilled', 'rejected']);
  assert.equal(loadRecords().records[0].score, 81);
  await assert.rejects(deleteRecord(first), /已在其他页面修改/);
  assert.equal(loadRecords().records.length, initial.length + 1);
  assert.deepEqual(keys, Array(6).fill(STORAGE_KEY));
});

test('文件来源拒绝 Web Locks 时按当前读回的数据保存', async t => {
  useBrowser(t, {
    request() { throw new DOMException('File origin', 'SecurityError'); },
  });
  await addRecord(example);
  assert.deepEqual(loadRecords().records.at(-1), example);
});

test('损坏、未知版本、无效字段与重复编号均不会被种子或新记录覆盖', async t => {
  const storage = useBrowser(t);
  loadRecords();
  for (const raw of [
    '{', JSON.stringify({ version: 2, records: [] }), JSON.stringify({ version: 1, records: null }),
    JSON.stringify({ version: 1, revision: -1, records: [] }),
    JSON.stringify({ version: 1, records: [example, example] }),
    JSON.stringify({ version: 1, records: [{ ...example, score: 123 }] }),
  ]) {
    storage.setItem(STORAGE_KEY, raw);
    assert.match(loadRecords().error ?? '', /格式或版本/);
    assert.deepEqual(loadRecords().records, []);
    await assert.rejects(addRecord(example), /格式或版本/);
    assert.equal(storage.getItem(STORAGE_KEY), raw);
  }
});

test('浏览器拒绝读取或写入时显示错误并保留原数据，空间释放后可重试', async t => {
  const storage = useBrowser(t);
  storage.blockReads = true;
  assert.match(loadRecords().error ?? '', /无法读取/);
  storage.blockReads = false;
  storage.blockWrites = true;
  const failedSeed = loadRecords();
  assert.equal(failedSeed.records.length, 24);
  assert.match(failedSeed.error ?? '', /写入本地存储失败/);
  await assert.rejects(addRecord(example), /写入本地存储失败/);
  assert.equal(storage.values.size, 0);
  storage.blockWrites = false;
  await addRecord(example);
  const existing = storage.getItem(STORAGE_KEY);
  storage.blockWrites = true;
  await assert.rejects(deleteRecord(example), /写入本地存储失败/);
  assert.equal(storage.getItem(STORAGE_KEY), existing);
  assert.deepEqual(loadRecords().records.at(-1), example);
});
