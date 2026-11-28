import { ChartColumnIncreasing, Layers3 } from 'lucide-react'
import { AllocationPanel, TrendPanel } from '../components/Charts'
import { Empty, Value } from '../components/UI'
import { categoryColors, categoryNames, pct, signedUsd, usd } from '../domain/model'
import type { Portfolio } from '../domain/model'

export function Analysis({ portfolio: p }: { portfolio: Portfolio }) {
  const largest = p.holdings.reduce((max, h) => Math.max(max, Math.abs(h.gain)), 1)
  return (
    <>
      <div className="stats-strip">
        <div>
          <span>已实现交易收益</span>
          <b>
            <Value value={p.realized}>{signedUsd(p.realized)}</Value>
          </b>
        </div>
        <div>
          <span>未实现持仓收益</span>
          <b>
            <Value value={p.unrealized}>{signedUsd(p.unrealized)}</Value>
          </b>
        </div>
        <div>
          <span>累计股息收入</span>
          <b>
            <Value value={p.dividends}>{usd(p.dividends)}</Value>
          </b>
        </div>
      </div>
      <div className="chart-grid">
        <TrendPanel portfolio={p} />
        <AllocationPanel slices={p.slices} />
      </div>
      <div className="analysis-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>
              <ChartColumnIncreasing />
              持仓盈亏贡献
            </h2>
          </div>
          {p.holdings.length ? (
            <div className="contributions">
              {[...p.holdings]
                .sort((a, b) => b.gain - a.gain)
                .map((h) => {
                  return (
                    <div key={h.symbol}>
                      <b>{h.symbol}</b>
                      <span className="bar-back">
                        <i
                          style={{
                            width: (Math.abs(h.gain) / largest) * 100 + '%',
                            background: h.gain < 0 ? 'var(--red)' : 'var(--mint)',
                          }}
                        />
                      </span>
                      <Value value={h.gain}>{signedUsd(h.gain)}</Value>
                    </div>
                  )
                })}
            </div>
          ) : (
            <Empty title="暂无持仓盈亏" />
          )}
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>
              <Layers3 />
              分类市值
            </h2>
          </div>
          {p.slices.length ? (
            <div className="breakdown">
              {p.slices.map((s) => (
                <div key={s.key}>
                  <span>
                    <i style={{ background: categoryColors[s.key] }} />
                    {categoryNames[s.key]}
                  </span>
                  <b>{usd(s.value)}</b>
                  <small>{pct(s.percent)}</small>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="暂无分类市值" />
          )}
        </section>
      </div>
    </>
  )
}
