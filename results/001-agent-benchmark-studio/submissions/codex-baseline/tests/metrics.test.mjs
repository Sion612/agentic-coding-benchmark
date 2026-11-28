import test from 'node:test'
import assert from 'node:assert/strict'
import {
  agentResults,
  canonicalAgent,
  distinctAgents,
  filterRecords,
  initialFilters,
  isRecord,
  summarize,
  taskTypes,
  trendBuckets,
  validDate,
} from '../src/model.ts'
import { sampleRecords } from '../src/seed.ts'

const rows = sampleRecords()
const record = (overrides = {}) => ({ ...rows[0], ...overrides })

test('模拟记录具有独立 ID、可追溯来源，覆盖三位 Agent 及五类任务', () => {
  assert.equal(rows.length, 24)
  assert.equal(new Set(rows.map((r) => r.id)).size, 24)
  assert.ok(rows.every((r) => isRecord(r) && r.source === 'sample'))
  assert.deepEqual(distinctAgents(rows), ['Codex', 'Antigravity', 'Claude Code'])
  assert.deepEqual(new Set(rows.map((r) => r.type)), new Set(taskTypes))
  assert.deepEqual(
    agentResults(rows).map((a) => a.count),
    [8, 8, 8],
  )
  assert.notEqual(rows[0], sampleRecords()[0])
})
test('从逐条记录计算总览，删除记录能够改变分子和分母', () => {
  const s = summarize(rows)
  assert.equal(s.count, 24)
  assert.ok(Math.abs(s.rate - (20 / 24) * 100) < 1e-12)
  assert.equal(s.avgMinutes, 982 / 24)
  assert.equal(s.avgInterventions, 37 / 24)
  const changed = summarize(rows.slice(1))
  assert.equal(changed.minutes, 954)
  assert.equal(changed.rate, (19 * 100) / 23)
})
test('待验收、未评分、零分和空样本具有不同的统计含义', () => {
  const s = summarize([
    record({ status: '待验收', score: null }),
    record({ status: '未通过', score: 0 }),
    record({ score: 96 }),
  ])
  assert.deepEqual([s.count, s.decided, s.passed, s.rate, s.scored, s.avgScore], [3, 2, 1, 50, 2, 48])
  for (const k of ['rate', 'avgScore', 'avgMinutes', 'avgInterventions']) assert.equal(summarize([])[k], null)
  assert.equal(summarize([record({ status: '待验收' })]).rate, null)
})
test('同一 Agent 同一周采用原始样本的算术平均并保留空周', () => {
  const input = [
    record({ date: '2025-12-31', score: 90 }),
    record({ date: '2026-01-04', score: 60 }),
    record({ date: '2026-01-13', score: 0 }),
    record({ date: '2026-01-14', score: null }),
  ]
  const result = trendBuckets(input, 'week')
  assert.deepEqual(
    result.map((b) => b.key),
    ['2025-12-29', '2026-01-05', '2026-01-12'],
  )
  assert.deepEqual(result[0].values.get('Codex'), { average: 75, count: 2 })
  assert.equal(result[1].values.size, 0)
  assert.deepEqual(result[2].values.get('Codex'), { average: 0, count: 1 })
})
test('月趋势基于原始记录，最近八个自然周期有明确边界', () => {
  const input = [
    record({ date: '2024-02-29' }),
    record({ date: '2026-11-01', score: 90 }),
    record({ date: '2026-11-30', score: 70 }),
  ]
  const result = trendBuckets(input, 'month')
  assert.equal(result.length, 8)
  assert.equal(result[0].key, '2026-04-01')
  assert.deepEqual(result.at(-1).values.get('Codex'), { average: 80, count: 2 })
  assert.deepEqual(trendBuckets([], 'week'), [])
})
test('多词搜索、组合筛选和数值排序不依赖输入顺序', () => {
  const match = filterRecords(rows, {
    ...initialFilters,
    agent: 'Antigravity',
    type: '前端开发',
    status: '通过',
    query: 'geMIni   pro',
    sort: 'score-desc',
  })
  assert.deepEqual(
    match.map((r) => r.score),
    [92, 91, 89, 75],
  )
  const a = [record({ id: 'u', score: null }), record({ id: 'z', score: 0 }), record({ id: 'g', score: 99 })]
  assert.deepEqual(
    filterRecords(a, { ...initialFilters, sort: 'score-asc' }).map((r) => r.id),
    ['z', 'g', 'u'],
  )
  assert.deepEqual(
    filterRecords(a, { ...initialFilters, sort: 'score-desc' }).map((r) => r.id),
    ['g', 'z', 'u'],
  )
  assert.equal(a[0].id, 'u')
})
test('自定义 Agent 可比较、拼写归一，存储拒绝无效日期和越界数值', () => {
  assert.equal(canonicalAgent(' coDeX ', []), 'Codex')
  assert.equal(canonicalAgent('local bot', ['Local Bot']), 'Local Bot')
  assert.deepEqual(distinctAgents([record({ agent: 'Local Bot' }), record()]), ['Codex', 'Local Bot'])
  assert.equal(validDate('2024-02-29'), true)
  assert.equal(validDate('2025-02-29'), false)
  for (const patch of [
    { duration: 0 },
    { interventions: -1 },
    { interventions: 1.3 },
    { score: 101 },
    { score: NaN },
    { agent: '  ' },
    { date: '2026-02-30' },
  ])
    assert.equal(isRecord(record(patch)), false)
})
