export const taskTypes = ['Bug 修复', '前端开发', '后端开发', '安全审查', '架构设计'] as const
export const statuses = ['通过', '未通过', '待验收'] as const
export const knownAgents = ['Codex', 'Antigravity', 'Claude Code'] as const
export type TaskType = (typeof taskTypes)[number]
export type Status = (typeof statuses)[number]
export type Source = 'sample' | 'measured'
export type SourceFilter = Source | 'all'
export type Period = 'week' | 'month'
export interface TaskRecord {
  id: string
  title: string
  agent: string
  model: string
  type: TaskType
  date: string
  duration: number
  interventions: number
  status: Status
  score: number | null
  source: Source
  notes: string
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function isRecord(input: unknown): input is TaskRecord {
  if (!input || typeof input !== 'object') return false
  const r = input as TaskRecord
  return (
    [r.id, r.title, r.agent, r.model].every((s) => typeof s === 'string' && s.trim().length > 0) &&
    typeof r.notes === 'string' &&
    validDate(r.date) &&
    taskTypes.includes(r.type) &&
    statuses.includes(r.status) &&
    ['sample', 'measured'].includes(r.source) &&
    Number.isFinite(r.duration) &&
    r.duration > 0 &&
    Number.isSafeInteger(r.interventions) &&
    r.interventions >= 0 &&
    (r.score === null || (Number.isInteger(r.score) && r.score >= 0 && r.score <= 100))
  )
}

export function localDate(date = new Date()) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

export function distinctAgents(records: TaskRecord[]) {
  const names = new Set(records.map((r) => r.agent))
  const known = knownAgents.filter((n) => names.delete(n))
  return [...known, ...[...names].sort((a, b) => a.localeCompare(b, 'zh-CN'))]
}

export function canonicalAgent(value: string, names: readonly string[]) {
  const name = value.trim()
  return [...knownAgents, ...names].find((n) => n.toLowerCase() === name.toLowerCase()) ?? name
}

const numberFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 })
export function formatNumber(value: number | null) {
  return value === null ? '—' : numberFormat.format(value)
}

export function summarize(records: TaskRecord[]) {
  const count = records.length
  let passed = 0,
    decided = 0,
    minutes = 0,
    interventions = 0,
    scoreSum = 0,
    scored = 0
  for (const r of records) {
    if (r.status === '通过') passed++
    if (r.status !== '待验收') decided++
    minutes += r.duration
    interventions += r.interventions
    if (r.score !== null) {
      scoreSum += r.score
      scored++
    }
  }
  return {
    count,
    passed,
    decided,
    minutes,
    interventions,
    scored,
    rate: decided ? (passed * 100) / decided : null,
    avgMinutes: count ? minutes / count : null,
    avgInterventions: count ? interventions / count : null,
    avgScore: scored ? scoreSum / scored : null,
  }
}

export function agentResults(records: TaskRecord[]) {
  return distinctAgents(records)
    .map((agent) => ({
      agent,
      ...summarize(records.filter((row) => row.agent === agent)),
    }))
    .sort((a, b) => (b.avgScore ?? -1) - (a.avgScore ?? -1) || b.count - a.count)
}

function periodStart(date: string, period: Period) {
  const d = new Date(date + 'T00:00:00Z')
  if (period === 'month') d.setUTCDate(1)
  else d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d
}

export interface TrendBucket {
  key: string
  label: string
  values: Map<string, { average: number; count: number }>
}

// Walk calendar periods backwards from the latest visible record. An empty period is a gap.
export function trendBuckets(records: TaskRecord[], period: Period): TrendBucket[] {
  if (!records.length) return []
  const dates = records.map((r) => r.date).sort()
  const first = periodStart(dates[0], period)
  const cursor = periodStart(dates[dates.length - 1], period)
  const buckets: TrendBucket[] = []
  for (let i = 0; i < 8 && cursor >= first; i++) {
    const key = cursor.toISOString().slice(0, 10)
    const label = period === 'week' ? key.slice(5).replace('-', '.') : key.slice(0, 7).replace('-', '.')
    buckets.unshift({ key, label, values: new Map() })
    if (period === 'week') cursor.setUTCDate(cursor.getUTCDate() - 7)
    else cursor.setUTCMonth(cursor.getUTCMonth() - 1)
  }
  const byKey = new Map(buckets.map((b) => [b.key, b]))
  const sums = new Map<TrendBucket, Map<string, { sum: number; count: number }>>()
  for (const r of records) {
    if (r.score === null) continue
    const b = byKey.get(periodStart(r.date, period).toISOString().slice(0, 10))
    if (!b) continue
    const s = sums.get(b) ?? new Map<string, { sum: number; count: number }>()
    const v = s.get(r.agent) ?? { sum: 0, count: 0 }
    v.sum += r.score
    v.count++
    s.set(r.agent, v)
    sums.set(b, s)
  }
  for (const [bucket, agents] of sums)
    for (const [agent, v] of agents) bucket.values.set(agent, { average: v.sum / v.count, count: v.count })
  return buckets
}

export type SortKey =
  | 'date-desc'
  | 'date-asc'
  | 'score-desc'
  | 'score-asc'
  | 'duration-asc'
  | 'duration-desc'
  | 'interventions-asc'
  | 'interventions-desc'
export interface Filters {
  query: string
  agent: string
  type: string
  status: string
  sort: SortKey
}
export const initialFilters: Filters = { query: '', agent: '', type: '', status: '', sort: 'date-desc' }

export function filterRecords(records: TaskRecord[], f: Filters) {
  const words = f.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  const result = records.filter((r) => {
    if (
      (f.agent && f.agent !== r.agent) ||
      (f.type && f.type !== r.type) ||
      (f.status && f.status !== r.status)
    )
      return false
    const searchable = [r.title, r.agent, r.model, r.type, r.notes, r.date].join(' ').toLocaleLowerCase()
    return words.every((word) => searchable.includes(word))
  })
  const [key, direction] = f.sort.split('-')
  return result.sort((a, b) => {
    let diff = 0
    if (key === 'date') diff = a.date.localeCompare(b.date)
    if (key === 'score') {
      if (a.score === null && b.score !== null) return 1
      if (b.score === null && a.score !== null) return -1
      diff = (a.score ?? 0) - (b.score ?? 0)
    }
    if (key === 'duration') diff = a.duration - b.duration
    if (key === 'interventions') diff = a.interventions - b.interventions
    return (direction === 'asc' ? diff : -diff) || b.date.localeCompare(a.date) || a.id.localeCompare(b.id)
  })
}
