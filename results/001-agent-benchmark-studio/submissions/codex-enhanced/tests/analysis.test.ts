import assert from 'node:assert/strict'
import test from 'node:test'
import { inPeriod, scoreSeries } from '../src/analysis.ts'
import { createSeedRecords } from '../src/data/seed.ts'

const today = new Date(2026, 0, 5, 14)
const [example] = createSeedRecords(today)
const record = (date: string, agent = 'Codex', score = 80) => ({ ...example, date, agent, score })

test('最近 7 / 30 天按本地日历首尾包含，跨年且排除未来记录', () => {
  const rows = ['2025-12-06', '2025-12-07', '2025-12-29', '2025-12-30', '2026-01-05', '2026-01-06'].map(date => record(date))
  assert.deepEqual(inPeriod(rows, 'week', today), rows.slice(3, 5))
  assert.deepEqual(inPeriod(rows, 'month', today), rows.slice(1, 5))
  assert.deepEqual(inPeriod(rows, 'all', today), rows)
})

test('同日同 Agent 取均分，真实的零分与没有记录分别处理', () => {
  const rows = [record('2026-01-05', 'Codex', 100), record('2026-01-01', 'Antigravity', 0), record('2026-01-05', 'Codex', 60)]
  const groups = scoreSeries(rows, 'day')
  assert.deepEqual(groups.map(group => group.date), ['2026-01-01', '2026-01-05'])
  assert.deepEqual([...groups[0].scores], [['Antigravity', 0]])
  assert.deepEqual([...groups[1].scores], [['Codex', 80]])
  assert.deepEqual(scoreSeries([], 'day'), [])
})

test('跨年周按周一归组，每条记录在周均分中的权重相同', () => {
  const rows = [record('2026-01-04', 'Codex', 90), record('2026-01-04', 'Codex', 60),
    record('2025-12-29', 'Codex', 0), record('2026-01-05', 'Codex', 88)]
  const groups = scoreSeries(rows, 'week')
  assert.deepEqual(groups.map(group => [group.date, group.scores.get('Codex')]), [['2025-12-29', 50], ['2026-01-05', 88]])
})
