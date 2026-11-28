import { useEffect, useMemo, useRef, useState } from 'react'
import { distinctAgents, formatNumber, trendBuckets, type Period, type TaskRecord } from './model.ts'
import { agentColor, Empty, Select } from './ui.tsx'

export function Trend({ records }: { records: TaskRecord[] }) {
  const [period, setPeriod] = useState<Period>('week')
  const [hidden, setHidden] = useState<string[]>([])
  const [active, setActive] = useState<number | null>(null)
  const [width, setWidth] = useState(640)
  const plot = useRef<HTMLDivElement>(null)
  const buckets = useMemo(() => trendBuckets(records, period), [records, period])
  const agents = useMemo(
    () => distinctAgents(records).filter((a) => buckets.some((b) => b.values.has(a))),
    [records, buckets],
  )
  const visible = agents.filter((a) => !hidden.includes(a))
  const samples = buckets.flatMap((b) =>
    visible.flatMap((a) => (b.values.has(a) ? [b.values.get(a)!.average] : [])),
  )
  const hasPlot = samples.length > 0
  useEffect(() => {
    const el = plot.current
    if (!el) return
    const resize = () => setWidth(Math.max(180, el.clientWidth))
    const observer = new ResizeObserver(resize)
    resize()
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasPlot])
  const min = samples.reduce((low, n) => Math.min(low, n), 100)
  const step = min >= 75 ? 5 : min >= 50 ? 10 : 20
  const floor = Math.max(0, Math.min(100 - 2 * step, Math.floor(min / step) * step))
  const ticks: number[] = []
  for (let n = 100; n >= floor; n -= step) ticks.push(n)
  const height = width < 415 ? 180 : 200
  const left = 32,
    right = 19,
    top = 10,
    bottom = height - 30
  const span = width - left - right
  const x = (i: number) => left + (buckets.length === 1 ? span / 2 : (i * span) / (buckets.length - 1))
  const y = (score: number) => top + ((100 - score) * (bottom - top)) / (100 - floor)
  const selected = active === null ? undefined : buckets[active]
  function toggle(agent: string) {
    setActive(null)
    setHidden((old) => (old.includes(agent) ? old.filter((a) => a !== agent) : [...old, agent]))
  }
  return (
    <section className="trend-panel" aria-labelledby="trend-title">
      <div className="panel-heading">
        <div>
          <h2 id="trend-title">质量评分趋势</h2>
          <p>
            {buckets.length ? '近 ' + buckets.length + (period === 'week' ? ' 周' : ' 个月') + ' · ' : ''}
            平均质量分 · 满分 100
          </p>
        </div>
        <Select
          label="趋势时间粒度"
          value={period}
          dark
          onChange={(s) => {
            setPeriod(s as Period)
            setActive(null)
          }}
        >
          <option value="week">按周</option>
          <option value="month">按月</option>
        </Select>
      </div>
      {hasPlot ? (
        <div className="plot" ref={plot} onPointerLeave={() => setActive(null)}>
          <svg
            width="100%"
            height={height}
            viewBox={'0 0 ' + width + ' ' + height}
            role="group"
            aria-label="各 Agent 平均质量评分趋势"
          >
            {ticks.map((n) => (
              <g key={n}>
                <line x1={left} x2={width - right} y1={y(n)} y2={y(n)} className="grid-line" />
                <text x={left - 9} y={y(n) + 4} textAnchor="end" className="tick">
                  {n}
                </text>
              </g>
            ))}
            {buckets.map(
              (b, i) =>
                (width > 410 ||
                  i === 0 ||
                  i === buckets.length - 1 ||
                  (i % 2 === 0 && i !== buckets.length - 2)) && (
                  <text key={b.key} x={x(i)} y={height - 8} textAnchor="middle" className="tick">
                    {b.label}
                  </text>
                ),
            )}
            {selected && (
              <line x1={x(active!)} x2={x(active!)} y1={top} y2={bottom} className="cursor-line" />
            )}
            {visible.map((a) => {
              let path = '',
                newSegment = true
              const points = buckets.map((b, i) => {
                const v = b.values.get(a)
                if (!v) {
                  newSegment = true
                  return null
                }
                path += (newSegment ? 'M' : 'L') + x(i) + ' ' + y(v.average) + ' '
                newSegment = false
                return <circle key={b.key} cx={x(i)} cy={y(v.average)} r={active === i ? 4.8 : 3.35} />
              })
              return (
                <g key={a} data-series={a} fill={agentColor(a)}>
                  <path
                    d={path}
                    stroke={agentColor(a)}
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {points}
                </g>
              )
            })}
            {buckets.map((b, i) => {
              const start = i === 0 ? left - 8 : (x(i - 1) + x(i)) / 2
              const end = i === buckets.length - 1 ? width - right + 8 : (x(i) + x(i + 1)) / 2
              const desc = visible
                .map((a) => a + ' ' + formatNumber(b.values.get(a)?.average ?? null))
                .join('，')
              return (
                <rect
                  key={b.key}
                  className="hit-area"
                  x={start}
                  y="0"
                  width={end - start}
                  height={height}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={b.key + '，' + desc}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setActive(null)
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setActive(i)
                    }
                  }}
                />
              )
            })}
          </svg>
          {selected && (
            <div
              className="chart-tooltip"
              role="status"
              style={{ left: Math.max(0, Math.min(width - 176, x(active!) - 80)) }}
            >
              <strong>
                {selected.key}
                {period === 'week' ? ' 起的一周' : ' 起的一月'}
              </strong>
              {visible.map((a) => (
                <span key={a}>
                  <i style={{ background: agentColor(a) }} />
                  {a}
                  <b>{formatNumber(selected.values.get(a)?.average ?? null)}</b>
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <Empty title={agents.length ? '选择下方 Agent 查看趋势' : '暂无已评分记录'} />
      )}
      <div className="legend" aria-label="图例">
        {agents.map((a) => (
          <button type="button" key={a} onClick={() => toggle(a)} aria-pressed={!hidden.includes(a)}>
            <span className="legend-marker" style={{ color: agentColor(a) }} />
            {a}
          </button>
        ))}
      </div>
    </section>
  )
}
