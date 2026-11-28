import { useId, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, MoveUpRight } from 'lucide-react'
import type { Currency, HistoryPoint, Portfolio, Snapshot } from '../core/ledger'
import { allocations, axisMoney, chartHistory, dateText, money, pct } from '../core/presentation'

const periods = [
  { id: 1, label: '1月' },
  { id: 3, label: '3月' },
  { id: 6, label: '6月' },
  { id: 0, label: '全部' },
]

function yTicks(values: number[]) {
  const low = Math.min(...values),
    high = Math.max(...values)
  const spread = high - low || Math.max(1, Math.abs(high) * 0.04)
  const rough = spread / 3.5
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max(0.01, ([1, 2, 2.5, 5, 10].find((x) => x * magnitude >= rough) || 10) * magnitude)
  let bottom = Math.floor(low / step) * step
  let top = Math.ceil(high / step) * step
  if (top === bottom) {
    bottom -= step
    top += step
  }
  if (bottom < 0 && low >= 0) bottom = 0
  return Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => top - step * i)
}

function xTicks(points: HistoryPoint[]) {
  if (points.length <= 1) return points.map((p) => ({ x: 0.5, label: p.date.slice(5).replace('-', '/') }))
  const days = (Date.parse(points.at(-1)!.date) - Date.parse(points[0].date)) / 86400000
  if (days >= 105 && days < 731) {
    const months: { x: number; label: string }[] = []
    let prev = points[0].date.slice(0, 7)
    points.forEach((p, i) => {
      const month = p.date.slice(0, 7)
      if (prev !== month) months.push({ x: i / (points.length - 1), label: Number(month.slice(5)) + '月' })
      prev = month
    })
    const skip = Math.max(1, Math.ceil(months.length / 7))
    return months.filter((_, i) => i % skip === 0)
  }
  const count = Math.min(5, points.length)
  return Array.from({ length: count }, (_, i) => {
    const index = Math.round((i * (points.length - 1)) / (count - 1))
    const date = points[index].date
    return {
      x: index / (points.length - 1),
      label: days >= 730 ? date.slice(0, 7) : date.slice(5).replace('-', '/'),
    }
  })
}

function NetChart({ points, currency }: { points: HistoryPoint[]; currency: Currency }) {
  const id = useId()
  const [active, setActive] = useState<number | null>(null)
  const ticks = useMemo(() => yTicks(points.map((p) => p.value)), [points])
  const gridDates = useMemo(() => xTicks(points), [points])
  const high = ticks[0],
    low = ticks.at(-1)!
  const x = (i: number) => (points.length > 1 ? i / (points.length - 1) : 0.5)
  const y = (value: number) => 0.045 + (0.91 * (high - value)) / (high - low)
  const coordinates = points
    .map((p, i) => (1000 * x(i)).toFixed(2) + ',' + (160 * y(p.value)).toFixed(2))
    .join(' ')
  const idx = active === null ? points.length - 1 : Math.min(active, points.length - 1)
  const selected = points[idx]
  return (
    <div className="net-chart">
      <div className="y-axis" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} style={{ top: y(t) * 100 + '%' }}>
            {axisMoney(t, currency, ticks[0] - ticks[1])}
          </span>
        ))}
      </div>
      <div
        className="net-plot"
        role="slider"
        tabIndex={0}
        aria-label="历史净值，使用左右方向键查看"
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={idx + 1}
        aria-valuetext={dateText(selected.date) + '，' + money(selected.value, currency)}
        onFocus={() => setActive(points.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
          e.preventDefault()
          setActive(
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? points.length - 1
                : Math.max(0, Math.min(points.length - 1, idx + (e.key === 'ArrowLeft' ? -1 : 1))),
          )
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          setActive(
            Math.max(
              0,
              Math.min(
                points.length - 1,
                Math.round(((e.clientX - rect.left) / rect.width) * (points.length - 1)),
              ),
            ),
          )
        }}
        onPointerLeave={() => setActive(null)}
      >
        {ticks.map((t) => (
          <i key={t} className="plot-grid" style={{ top: y(t) * 100 + '%' }} />
        ))}
        <svg className="plot-svg" viewBox="0 0 1000 160" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#b6ed64" stopOpacity=".27" />
              <stop offset="100%" stopColor="#b6ed64" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <polygon
            points={1000 * x(0) + ',160 ' + coordinates + ' ' + 1000 * x(points.length - 1) + ',160'}
            fill={'url(#' + id + ')'}
          />
          <polyline
            points={coordinates}
            fill="none"
            stroke="#bef16e"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {active !== null && <i className="plot-crosshair" style={{ left: 100 * x(idx) + '%' }} />}
        <i className="plot-dot" style={{ left: 100 * x(idx) + '%', top: y(selected.value) * 100 + '%' }} />
        {active !== null && (
          <div className={'plot-tip' + (x(idx) > 0.6 ? ' to-left' : '')} style={{ left: 100 * x(idx) + '%' }}>
            <span>{selected.date}</span>
            <strong>{money(selected.value, currency)}</strong>
          </div>
        )}
        <div className="x-axis" aria-hidden="true">
          {gridDates.map((t) => (
            <span
              key={t.x}
              style={{
                left: t.x * 100 + '%',
                transform: t.x < 0.035 ? 'none' : t.x > 0.94 ? 'translateX(-100%)' : undefined,
              }}
            >
              {t.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export function PerformanceCard({ portfolio, summary }: { portfolio: Portfolio; summary: Snapshot }) {
  const [period, setPeriod] = useState(6)
  const points = useMemo(
    () => chartHistory(portfolio, summary.date, period),
    [portfolio, summary.date, period],
  )
  const start = points[0]?.value || 0
  const change = start ? (summary.netValue - start) / start : null
  const ChangeIcon = change !== null && change < 0 ? ArrowDownRight : ArrowUpRight
  return (
    <section className="performance-card" aria-labelledby="performance-title">
      <div className="performance-top">
        <div>
          <div className="hero-label">
            <span id="performance-title">组合总净值</span>
            <span className="unit-pill">{portfolio.currency}</span>
          </div>
          <div className="net-number">{money(summary.netValue, portfolio.currency)}</div>
        </div>
        <div className="period-tabs" role="group" aria-label="净值图表区间">
          {periods.map((p) => (
            <button type="button" key={p.id} aria-pressed={p.id === period} onClick={() => setPeriod(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="change-line" title="区间末日净值相对首日净值的变化，包含入金和出金。">
        <span className={'change-chip' + (change !== null && change < 0 ? ' down' : '')}>
          {change !== null && <ChangeIcon size={13} strokeWidth={2.5} />}{' '}
          {change === null ? '—' : pct(change, true)}
        </span>
        <span>区间净值变动</span>
      </div>
      {points.length ? (
        <NetChart key={period + '-' + portfolio.name} points={points} currency={portfolio.currency} />
      ) : (
        <div className="empty-chart">记录第一笔入金后，即可查看净值走势。</div>
      )}
    </section>
  )
}

export function AllocationCard({ summary, onMore }: { summary: Snapshot; onMore?: () => void }) {
  const parts = useMemo(() => allocations(summary), [summary])
  const [pinned, setPinned] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const selected = parts.find((part) => part.key === (hovered || pinned))
  let offset = 0
  return (
    <section className="panel allocation-card">
      <div className="card-heading">
        <h2>资产配置</h2>
        {onMore && (
          <button className="icon-button subtle" type="button" aria-label="查看资产配置分析" onClick={onMore}>
            <MoveUpRight size={16} />
          </button>
        )}
      </div>
      <div className="allocation-body">
        <div className="donut">
          <svg viewBox="0 0 160 160" role="img" aria-label={'资产配置，共' + parts.length + '类'}>
            <circle cx="80" cy="80" r="66" fill="none" stroke="#eff1ed" strokeWidth="22" />
            {parts.map((part) => {
              const start = offset,
                percent = part.weight * 100
              offset += percent
              const gap = parts.length > 1 ? Math.min(0.7, percent * 0.15) : 0
              return (
                <circle
                  key={part.key}
                  cx="80"
                  cy="80"
                  r="66"
                  fill="none"
                  stroke={part.color}
                  pathLength="100"
                  strokeWidth={selected?.key === part.key ? 25 : 23}
                  transform="rotate(-90 80 80)"
                  strokeDasharray={percent - gap + ' ' + (100 - percent + gap)}
                  strokeDashoffset={-start - gap / 2}
                  style={{ opacity: selected && selected.key !== part.key ? 0.46 : 1 }}
                  onPointerEnter={() => setHovered(part.key)}
                  onPointerLeave={() => setHovered(null)}
                />
              )
            })}
          </svg>
          <div className={'donut-center' + (selected ? ' selected' : '')}>
            <strong>{selected ? pct(selected.weight, false, 1) : parts.length}</strong>
            <span>{selected?.label || '资产类别'}</span>
          </div>
        </div>
        <div className="allocation-legend">
          {parts.length ? (
            parts.map((part) => (
              <button
                key={part.key}
                type="button"
                aria-pressed={pinned === part.key}
                onClick={() => setPinned(pinned === part.key ? null : part.key)}
                onPointerEnter={() => setHovered(part.key)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(part.key)}
                onBlur={() => setHovered(null)}
              >
                <i className="legend-dot" style={{ background: part.color }} />
                <span>{part.label}</span>
                <strong>{pct(part.weight, false, 1)}</strong>
              </button>
            ))
          ) : (
            <p className="muted">暂无可配置资产</p>
          )}
        </div>
      </div>
    </section>
  )
}
