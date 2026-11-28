import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Activity, ChevronDown } from 'lucide-react'
import type { BenchmarkRecord } from '../data'
import { scoreSeries, type Granularity, type ScoreBucket } from '../analysis'
import { agentColor, DEFAULT_AGENTS, formatNumber } from './ui'

const LEFT = 33
const RIGHT = 20
const TOP = 12
const BOTTOM = 26

function usePlotSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 600, height: 190 })
  useEffect(() => {
    if (!ref.current) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > LEFT + RIGHT && height > TOP + BOTTOM) setSize({ width, height })
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return { ref, ...size }
}

export function TrendChart({ records }: { records: BenchmarkRecord[] }) {
  const [granularity, setGranularity] = useState<Granularity>('day')
  const [hidden, setHidden] = useState<string[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const pointerFocus = useRef(false)
  const { ref, width, height } = usePlotSize()
  const helpId = useId()
  const buckets = useMemo(() => scoreSeries(records, granularity), [records, granularity])
  const agents = useMemo(() => {
    const names = new Set(records.map(record => record.agent))
    return [...DEFAULT_AGENTS.filter(name => names.delete(name)), ...Array.from(names).sort()]
  }, [records])
  const visible = agents.filter(agent => !hidden.includes(agent))
  const firstDay = buckets[0]?.day ?? 0
  const lastDay = buckets.at(-1)?.day ?? firstDay
  const plotWidth = width - LEFT - RIGHT
  const plotHeight = height - TOP - BOTTOM
  const x = (day: number) => firstDay === lastDay ? LEFT + plotWidth / 2 : LEFT + (day - firstDay) / (lastDay - firstDay) * plotWidth
  let low = 100
  let high = 0
  for (const bucket of buckets) for (const value of bucket.scores.values()) {
    low = Math.min(low, value)
    high = Math.max(high, value)
  }
  const axisTop = Math.min(100, Math.max(20, Math.ceil((high + 1) / 10) * 10))
  const axisBottom = Math.max(0, Math.min(axisTop - 20, Math.floor((low - 3) / 10) * 10))
  const step = axisTop - axisBottom > 60 ? 20 : axisTop - axisBottom > 30 ? 10 : 5
  const ticks: number[] = []
  for (let score = axisTop; score >= axisBottom; score -= step) ticks.push(score)
  const y = (score: number) => TOP + (axisTop - score) / (axisTop - axisBottom) * plotHeight
  const labels: ScoreBucket[] = []
  for (const bucket of buckets) {
    const previous = labels.at(-1)
    if (!previous || bucket.day === lastDay || (x(bucket.day) - x(previous.day) >= 57 && x(lastDay) - x(bucket.day) >= 57)) labels.push(bucket)
  }
  const active = selected !== null ? buckets[selected] : undefined
  const spansYears = buckets[0]?.date.slice(0, 4) !== buckets.at(-1)?.date.slice(0, 4)
  const tooltipLeft = active ? Math.min(Math.max(x(active.day) + 12, 4), Math.max(4, width - 166)) : 0
  const inspectDay = (clientX: number) => {
    if (!ref.current || buckets.length === 0) return
    const local = clientX - ref.current.getBoundingClientRect().left
    let nearest = 0
    for (let i = 1; i < buckets.length; i++) if (Math.abs(x(buckets[i].day) - local) < Math.abs(x(buckets[nearest].day) - local)) nearest = i
    setSelected(nearest)
  }

  return <section className="trend-panel" aria-labelledby="trend-title">
    <div className="trend-heading">
      <div className="trend-title-group"><h2 id="trend-title">质量评分趋势</h2>
        <p>{granularity === 'day' ? '按评测日期' : '按周一归组'} · 平均质量分</p>
      </div>
      <label className="plot-select"><select aria-label="趋势聚合方式" value={granularity} onChange={event => {
        setGranularity(event.target.value as Granularity); setSelected(null)
      }}><option value="day">按日期</option><option value="week">按周</option></select><ChevronDown size={13} aria-hidden="true" /></label>
    </div>
    <div className="chart-legend" aria-label="趋势图例">
      {agents.map(agent => <button type="button" key={agent} aria-pressed={!hidden.includes(agent)} title={'显示或隐藏 ' + agent}
        onClick={() => { setHidden(previous => previous.includes(agent) ? previous.filter(name => name !== agent) : [...previous, agent]); setSelected(null) }}>
        <span className="legend-dot" style={{ background: agentColor(agent) }} /><span className="legend-name">{agent}</span>
      </button>)}
    </div>
    <p className="sr-only" id={helpId}>评分范围为 0 至 100 分。聚焦图表后用左右方向键查看各日期的实际均分。</p>
    <div className="plot-area" ref={ref} tabIndex={buckets.length && visible.length ? 0 : undefined} role="group" aria-label="质量趋势数据" aria-describedby={helpId}
      onPointerMove={event => { if (event.pointerType !== 'touch') inspectDay(event.clientX) }}
      onPointerDown={event => { pointerFocus.current = true; inspectDay(event.clientX) }}
      onPointerUp={event => { if (event.pointerType === 'touch') inspectDay(event.clientX) }}
      onPointerLeave={event => { if (event.pointerType !== 'touch') setSelected(null) }}
      onPointerCancel={() => { pointerFocus.current = false; setSelected(null) }}
      onFocus={() => { if (!pointerFocus.current) setSelected(buckets.length - 1) }}
      onBlur={() => { pointerFocus.current = false; setSelected(null) }}
      onKeyDown={event => {
        if (event.key === 'Escape') { setSelected(null); return }
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || !buckets.length) return
        event.preventDefault()
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? buckets.length - 1 : (selected ?? 0) + (event.key === 'ArrowLeft' ? -1 : 1)
        setSelected(Math.min(buckets.length - 1, Math.max(0, next)))
      }}>
      {buckets.length && visible.length ? <>
        <svg className="trend-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="各 Agent 的平均质量评分折线图">
          {ticks.map(tick => <g key={tick}><line className="chart-grid" x1={LEFT} x2={width - RIGHT} y1={y(tick)} y2={y(tick)} />
            <text x={LEFT - 10} y={y(tick)} dominantBaseline="middle" textAnchor="end">{tick}</text></g>)}
          {labels.map(bucket => <g key={bucket.day}><line className="chart-vgrid" x1={x(bucket.day)} x2={x(bucket.day)} y1={TOP} y2={height - BOTTOM} />
            <text x={x(bucket.day)} y={height - 5} textAnchor={spansYears && bucket.day === lastDay ? 'end' : 'middle'}>{bucket.date.slice(spansYears ? 2 : 5).replaceAll('-', '/')}</text></g>)}
          {visible.map(agent => {
            const points = buckets.flatMap(bucket => {
              const score = bucket.scores.get(agent)
              return score === undefined ? [] : [{ x: x(bucket.day), y: y(score), day: bucket.day }]
            })
            return <g key={agent} stroke={agentColor(agent)}><polyline points={points.map(p => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ')}
              fill="none" strokeWidth="2.35" strokeLinejoin="round" strokeLinecap="round" />
              {points.filter(p => points.length <= 24 || p.day === active?.day).map(p => <circle key={p.day} cx={p.x} cy={p.y} r={active?.day === p.day ? 4.8 : 3.2}
                strokeWidth="1.2" stroke="#242823" fill={agentColor(agent)} />)}</g>
          })}
          {active && <line x1={x(active.day)} x2={x(active.day)} y1={TOP} y2={height - BOTTOM} className="chart-cursor" />}
        </svg>
        {active && <div className="chart-tooltip" style={{ left: tooltipLeft }} role="status">
          <strong>{active.date}{granularity === 'week' ? ' 起的一周' : ''}</strong>
          {visible.map(agent => <div key={agent}><span className="color-dot" style={{ background: agentColor(agent) }} />{agent}<b>{formatNumber(active.scores.get(agent) ?? null)}</b></div>)}
        </div>}
      </> : <div className="chart-empty"><Activity size={25} /><span>{buckets.length ? '点选图例显示评分曲线' : '当前时段暂无评测记录'}</span></div>}
    </div>
  </section>
}
