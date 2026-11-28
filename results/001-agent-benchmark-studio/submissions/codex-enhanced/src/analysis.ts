import { formatLocalDate, type BenchmarkRecord } from './data/model.ts'

export type Period = 'all' | 'week' | 'month'
export type Granularity = 'day' | 'week'
export const PERIODS: Record<Period, string> = { all: '全部时间', week: '最近 7 天', month: '最近 30 天' }
const DAY = 86_400_000

export function inPeriod(records: BenchmarkRecord[], period: Period, today = new Date()) {
  if (period === 'all') return records
  const start = new Date(today)
  start.setDate(start.getDate() - (period === 'week' ? 6 : 29))
  const first = formatLocalDate(start)
  const last = formatLocalDate(today)
  return records.filter(record => record.date >= first && record.date <= last)
}

export type ScoreBucket = { day: number; date: string; scores: Map<string, number> }

export function scoreSeries(records: BenchmarkRecord[], granularity: Granularity): ScoreBucket[] {
  const buckets = new Map<number, Map<string, { total: number; count: number }>>()
  for (const record of records) {
    const date = new Date(record.date + 'T00:00:00Z')
    let day = date.valueOf() / DAY
    if (granularity === 'week') day -= (date.getUTCDay() + 6) % 7
    const agents = buckets.get(day) ?? new Map<string, { total: number; count: number }>()
    const value = agents.get(record.agent) ?? { total: 0, count: 0 }
    value.total += record.score
    value.count++
    agents.set(record.agent, value)
    buckets.set(day, agents)
  }
  return Array.from(buckets, ([day, agents]) => ({
    day,
    date: new Date(day * DAY).toISOString().slice(0, 10),
    scores: new Map(Array.from(agents, ([agent, v]) => [agent, v.total / v.count])),
  })).sort((a, b) => a.day - b.day)
}
