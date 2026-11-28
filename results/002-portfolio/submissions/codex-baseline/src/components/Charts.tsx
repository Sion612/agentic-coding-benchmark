import { useId, useMemo, useState } from 'react'
import { ChartPie, TrendingUp } from 'lucide-react'
import { categoryColors, categoryNames, dayMs, dayNumber, longDate, pct, usd } from '../domain/model'
import type { Point, Portfolio, Slice } from '../domain/model'
import { inPeriod, periods } from '../domain/ledger'
import type { Period } from '../domain/ledger'
import { Empty } from './UI'

export function Sparkline({
  values,
  negative = false,
  fill = false,
}: {
  values: number[]
  negative?: boolean
  fill?: boolean
}) {
  const id = useId().replace(/:/g, '')
  if (values.length < 2) return <span className="spark-empty">—</span>
  const low = Math.min(...values),
    high = Math.max(...values)
  const line = values
    .map(
      (v, i) =>
        (i ? 'L' : 'M') +
        (1 + (96 * i) / (values.length - 1)).toFixed(1) +
        ' ' +
        (high === low ? 15 : 26 - (22 * (v - low)) / (high - low)).toFixed(1),
    )
    .join(' ')
  const color = negative ? 'var(--red)' : 'var(--mint)'
  return (
    <svg className="spark" viewBox="0 0 99 30" preserveAspectRatio="none" aria-hidden="true">
      {fill && (
        <>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor={color} stopOpacity=".18" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={line + ' L97 30 L1 30Z'} fill={'url(#' + id + ')'} />
        </>
      )}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.7"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}
function tickStep(span: number) {
  const rough = span / 4
  const scale = 10 ** Math.floor(Math.log10(rough))
  const n = rough / scale
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * scale
}
function tickMoney(n: number) {
  if (Math.abs(n) >= 1e6) return (n / 1e6).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'M'
  return n.toLocaleString('en-US', { maximumFractionDigits: Math.abs(n) < 5 ? 2 : 0 })
}
function graphData(points: Point[]) {
  let lo = Infinity,
    hi = -Infinity
  for (const p of points) {
    lo = Math.min(lo, p.total, p.net)
    hi = Math.max(hi, p.total, p.net)
  }
  const pad = Math.max((hi - lo) * 0.06, hi > lo ? 0.01 : Math.abs(hi) * 0.01, 0.01)
  const step = Math.max(0.01, tickStep(hi - lo + pad * 2))
  const bottom = Math.floor((lo - pad) / step) * step,
    top = Math.ceil((hi + pad) / step) * step
  const start = dayNumber(points[0].date),
    end = dayNumber(points.at(-1)!.date)
  const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => top - i * step)
  const xs = points.map((p) => (end === start ? 50 : ((dayNumber(p.date) - start) / (end - start)) * 100))
  const y = (n: number) => 3 + ((top - n) / (top - bottom)) * 94
  const line = points
    .map((v, i) => (i ? 'L' : 'M') + (xs[i] * 10).toFixed(2) + ' ' + (y(v.total) * 2).toFixed(2))
    .join(' ')
  const net = points
    .map(
      (v, i) =>
        (i ? 'H' + (xs[i] * 10).toFixed(2) + ' V' : 'M' + (xs[i] * 10).toFixed(2) + ' ') +
        (y(v.net) * 2).toFixed(2),
    )
    .join(' ')
  const span = end - start
  const marks: number[] = []
  if (span >= 120) {
    const month = new Date(start * dayMs)
    if (month.getUTCDate() > 1) month.setUTCMonth(month.getUTCMonth() + 1, 1)
    const stride = Math.max(1, Math.ceil(span / 186))
    while (month.getTime() / dayMs <= end) {
      marks.push(month.getTime() / dayMs)
      month.setUTCMonth(month.getUTCMonth() + stride)
    }
  } else {
    const intervals = Math.min(5, span)
    for (let i = 0; i <= intervals; i++)
      marks.push(start + (intervals ? Math.round((span * i) / intervals) : 0))
  }
  const labels = marks.map((day) => {
    const date = new Date(day * dayMs).toISOString().slice(0, 10)
    const text = span >= 120 ? date.slice(0, 7) : date.slice(5).replace('-', '/')
    const compact =
      span >= 366
        ? date.slice(2, 7).replace('-', '/')
        : span >= 120
          ? Number(date.slice(5, 7)) + '月'
          : Number(date.slice(5, 7)) + '/' + Number(date.slice(8, 10))
    return { x: span ? ((day - start) / span) * 100 : 50, text, compact }
  })
  return { ticks, xs, y, line, net, labels }
}
function HistoryPlot({ points }: { points: Point[] }) {
  const id = useId().replace(/:/g, '')
  const [hover, setHover] = useState<number | null>(null)
  const g = useMemo(() => graphData(points), [points])
  const n = points.length
  const xEnd = g.xs.at(-1)!
  const { line, net } = g
  const chosen = hover === null ? null : Math.max(0, Math.min(hover, n - 1))
  const current = chosen === null ? null : points[chosen]
  function showAt(clientX: number, rect: DOMRect) {
    const value = ((clientX - rect.left) / rect.width) * 100
    let lo = 0,
      hi = n - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (g.xs[mid] < value) lo = mid + 1
      else hi = mid
    }
    setHover(lo > 0 && Math.abs(g.xs[lo - 1] - value) < Math.abs(g.xs[lo] - value) ? lo - 1 : lo)
  }
  return (
    <div className="graph-shell">
      <div className="y-axis">
        {g.ticks.map((v, i) => (
          <span key={i} style={{ top: g.y(v) + '%' }}>
            {tickMoney(v)}
          </span>
        ))}
      </div>
      <div className="plot-column">
        <div
          className="plot"
          role="group"
          tabIndex={0}
          aria-label="总资产与净投入走势图。方向键查看日期。"
          onPointerMove={(e) => showAt(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerDown={(e) => showAt(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setHover(null)
              return
            }
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
            e.preventDefault()
            setHover(
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? n - 1
                  : Math.max(0, Math.min(n - 1, (chosen ?? n - 1) + (e.key === 'ArrowLeft' ? -1 : 1))),
            )
          }}
        >
          {g.ticks.map((v, i) => (
            <i className="gridline" key={i} style={{ top: g.y(v) + '%' }} />
          ))}
          <svg className="history-svg" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="#51dca0" stopOpacity=".25" />
                <stop offset=".7" stopColor="#49d39a" stopOpacity=".08" />
                <stop offset="1" stopColor="#49d39a" stopOpacity=".015" />
              </linearGradient>
            </defs>
            <path d={line + ' L' + xEnd * 10 + ' 200 L' + g.xs[0] * 10 + ' 200Z'} fill={'url(#' + id + ')'} />
            <path
              d={net}
              fill="none"
              stroke="#88969a"
              strokeWidth="1.3"
              strokeDasharray="5 5"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={line}
              fill="none"
              stroke="#6aebb4"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <i className="end-dot" style={{ left: xEnd + '%', top: g.y(points[n - 1].total) + '%' }} />
          {current && chosen !== null && (
            <>
              <i className="crosshair" style={{ left: g.xs[chosen] + '%' }} />
              <i className="hover-dot" style={{ left: g.xs[chosen] + '%', top: g.y(current.total) + '%' }} />
              <div
                className="plot-tip"
                style={{
                  left: 'clamp(0px, calc(' + g.xs[chosen] + '% ' + (g.xs[chosen] > 54 ? '- 186px' : '+ 10px') + '), calc(100% - 176px))',
                }}
                role="status"
              >
                <small>{longDate(current.date)}</small>
                <span>
                  组合总资产 <b>{usd(current.total)}</b>
                </span>
                <span>
                  净投入 <b>{usd(current.net)}</b>
                </span>
              </div>
            </>
          )}
        </div>
        <div className="x-axis">
          {g.labels.map((label) => (
            <span
              key={label.text + label.x}
              style={{
                left: label.x + '%',
                transform: label.x < 5 ? 'none' : label.x > 95 ? 'translateX(-100%)' : 'translateX(-50%)',
              }}
            >
              <span className="tick-full">{label.text}</span>
              <span className="tick-compact">{label.compact}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
export function TrendPanel({ portfolio }: { portfolio: Portfolio }) {
  const [period, setPeriod] = useState<Period>('6月')
  const points = useMemo(() => inPeriod(portfolio.points, period), [portfolio.points, period])
  return (
    <section className="panel trend-panel">
      <div className="panel-head">
        <h2>
          <TrendingUp />
          资产走势
        </h2>
        <div className="ranges" aria-label="图表周期">
          {periods.map((p) => (
            <button
              key={p}
              className={p === period ? 'selected' : ''}
              aria-pressed={p === period}
              onClick={() => setPeriod(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      {points.length ? (
        <>
          <div className="chart-legend">
            <span>
              <i />
              组合总资产
            </span>
            <span>
              <i className="dash" />
              净投入
            </span>
          </div>
          <HistoryPlot key={period} points={points} />
        </>
      ) : (
        <Empty title="还没有资产走势" text="记录第一笔入金后即可查看历史估值。" />
      )}
    </section>
  )
}
export function AllocationPanel({ slices }: { slices: Slice[] }) {
  const [choice, setChoice] = useState<Slice['key'] | null>(null)
  const selected = slices.find((s) => s.key === choice)
  const radius = 69,
    circumference = 2 * Math.PI * radius
  let offset = 0
  return (
    <section className="panel allocation-panel">
      <div className="panel-head">
        <h2>
          <ChartPie />
          资产配置
        </h2>
      </div>
      {slices.length ? (
        <>
          <div className="ring-wrap">
            <svg
              className="ring"
              viewBox="0 0 180 180"
              role="img"
              aria-label={slices.map((s) => categoryNames[s.key] + ' ' + pct(s.percent)).join('，')}
            >
              <circle cx="90" cy="90" r={radius} fill="none" stroke="#293336" strokeWidth="24" />
              {slices.map((s) => {
                const length = (circumference * s.percent) / 100
                const gap = slices.length > 1 ? Math.min(3.2, length * 0.19) : 0
                const start = -offset - gap / 2
                offset += length
                return (
                  <circle
                    key={s.key}
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={categoryColors[s.key]}
                    strokeWidth={selected?.key === s.key ? 28 : 24}
                    opacity={selected && selected.key !== s.key ? 0.47 : 1}
                    strokeDasharray={length - gap + ' ' + (circumference - length + gap)}
                    strokeDashoffset={start}
                    transform="rotate(-90 90 90)"
                    onClick={() => setChoice(choice === s.key ? null : s.key)}
                  />
                )
              })}
            </svg>
            <div className={'ring-label' + (selected ? ' selected' : '')}>
              <b>{selected ? pct(selected.percent) : slices.length}</b>
              <span>{selected ? categoryNames[selected.key] : '资产类别'}</span>
            </div>
          </div>
          <div className="allocation-legend">
            {slices.map((s) => (
              <button
                key={s.key}
                aria-pressed={choice === s.key}
                title={categoryNames[s.key] + ' · ' + usd(s.value)}
                onClick={() => setChoice(choice === s.key ? null : s.key)}
              >
                <i style={{ background: categoryColors[s.key] }} />
                <span>{categoryNames[s.key]}</span>
                <b>{pct(s.percent)}</b>
              </button>
            ))}
          </div>
        </>
      ) : (
        <Empty title="暂无可分配资产" text="入金或买入后将显示配置比例。" />
      )}
    </section>
  )
}
