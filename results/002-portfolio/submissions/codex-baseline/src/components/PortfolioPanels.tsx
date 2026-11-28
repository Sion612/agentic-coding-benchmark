import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Coins,
  Layers3,
  Search,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Holding, Portfolio } from '../domain/model'
import { addDays, categoryNames, pct, qty, quoteUsd, signedUsd, today, usd } from '../domain/model'
import { aliases } from '../domain/demo'
import { AssetMark, Empty, Value } from './UI'
import { Sparkline } from './Charts'

export function Metrics({ portfolio: p }: { portfolio: Portfolio }) {
  const cashRatio = p.total ? (p.cash / p.total) * 100 : 0
  const Arrow = p.gain < 0 ? ArrowDownRight : ArrowUpRight
  return (
    <div className="metrics">
      <section className="metric total-metric">
        <img className="terrain" src="./assets/terrain.webp" alt="" draggable="false" />
        <div className="metric-label">
          <Wallet size={16} />
          组合总资产
        </div>
        <strong className="metric-value">{usd(p.total)}</strong>
        <div className="metric-foot">
          <span className={'return-tag' + (p.gain < 0 ? ' loss' : '')}>
            {p.gainPct !== null && p.gain !== 0 && <Arrow size={14} />} {pct(p.gainPct, true)}
          </span>
          <span>较净投入</span>
        </div>
      </section>
      <section className="metric">
        <div className="metric-label">
          <span className="metric-icon">
            <TrendingUp size={16} />
          </span>
          累计收益
        </div>
        <strong className={'metric-value ' + (p.gain < 0 ? 'negative' : 'positive')}>
          {signedUsd(p.gain)}
        </strong>
        <div className="metric-foot">
          <span>
            净投入 <b>{usd(p.net)}</b>
          </span>
          <span className="metric-spark">
            <Sparkline values={p.points.slice(-48).map((x) => x.total - x.net)} negative={p.gain < 0} fill />
          </span>
        </div>
      </section>
      <section className="metric">
        <div className="metric-label">
          <span className="metric-icon muted">
            <Coins size={16} />
          </span>
          可用现金
        </div>
        <strong className="metric-value">{usd(p.cash)}</strong>
        <div className="metric-foot">
          <span>
            占总资产 <b>{pct(cashRatio)}</b>
          </span>
          <span className="cash-track">
            <i style={{ width: cashRatio + '%' }} />
          </span>
        </div>
      </section>
    </div>
  )
}
export function HoldingTable({ rows, details }: { rows: Holding[]; details: (symbol: string) => void }) {
  const cutoff = addDays(today(), -30)
  return (
    <div className="table-scroll">
      <table className="hold-table">
        <thead>
          <tr>
            <th>资产</th>
            <th className="col-price">最新价</th>
            <th className="col-qty">持仓数量</th>
            <th>持仓市值</th>
            <th>持仓盈亏</th>
            <th className="col-spark">近30日</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((h) => {
            const prices = h.history.filter((p) => p.date >= cutoff).map((p) => p.price)
            return (
              <tr key={h.symbol} onClick={() => details(h.symbol)}>
                <td>
                  <button
                    className="asset-cell"
                    onClick={(e) => {
                      e.stopPropagation()
                      details(h.symbol)
                    }}
                    aria-label={'查看 ' + h.symbol + ' 持仓详情'}
                  >
                    <AssetMark symbol={h.symbol} />
                    <span className="asset-text">
                      <strong>{h.name}</strong>
                      <small>
                        {h.symbol}
                        <span className="dot-divider">·</span>
                        {aliases[h.symbol] ?? categoryNames[h.category]}
                      </small>
                    </span>
                  </button>
                </td>
                <td className="col-price">{quoteUsd(h.price)}</td>
                <td className="col-qty">{qty(h.units)}</td>
                <td>{usd(h.value)}</td>
                <td>
                  <div className="two-values">
                    <Value value={h.gain}>{signedUsd(h.gain)}</Value>
                    <small>
                      <Value value={h.gain}>{pct(h.gainPct, true)}</Value>
                    </small>
                  </div>
                </td>
                <td className="col-spark">
                  <div className="table-spark">
                    <Sparkline values={prices} negative={(h.monthPct ?? 0) < 0} fill />
                    <Value value={h.monthPct ?? 0}>{pct(h.monthPct, true)}</Value>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
export function TopHoldings({
  portfolio,
  details,
  all,
  add,
}: {
  portfolio: Portfolio
  details: (s: string) => void
  all: () => void
  add: () => void
}) {
  return (
    <section className="panel table-panel">
      <div className="panel-head">
        <h2>
          <Layers3 />
          主要持仓
        </h2>
        <button className="text-button" onClick={all}>
          查看全部 <ArrowRight size={15} />
        </button>
      </div>
      {portfolio.holdings.length ? (
        <HoldingTable rows={portfolio.holdings.slice(0, 4)} details={details} />
      ) : (
        <Empty title="还没有持仓" text="录入买入交易后，可以在这里查看持仓和成本。">
          <button className="button small" onClick={add}>
            记录交易
          </button>
        </Empty>
      )}
    </section>
  )
}
export function HoldingsView({
  portfolio,
  details,
  add,
}: {
  portfolio: Portfolio
  details: (s: string) => void
  add: () => void
}) {
  const [search, setSearch] = useState(''),
    [category, setCategory] = useState('all'),
    [sort, setSort] = useState('value')
  const categories = [...new Set(portfolio.holdings.map((h) => h.category))]
  const rows = useMemo(
    () =>
      portfolio.holdings
        .filter(
          (h) =>
            (category === 'all' || h.category === category) &&
            (h.symbol + ' ' + h.name + ' ' + (aliases[h.symbol] ?? ''))
              .toLowerCase()
              .includes(search.trim().toLowerCase()),
        )
        .sort((a, b) =>
          sort === 'name'
            ? a.symbol.localeCompare(b.symbol)
            : sort === 'gain'
              ? b.gain - a.gain
              : b.value - a.value,
        ),
    [portfolio.holdings, search, category, sort],
  )
  return (
    <>
      <div className="stats-strip">
        <div>
          <span>证券及数字资产市值</span>
          <b>{usd(portfolio.total - portfolio.cash)}</b>
        </div>
        <div>
          <span>未实现收益</span>
          <b>
            <Value value={portfolio.unrealized}>{signedUsd(portfolio.unrealized)}</Value>
          </b>
        </div>
        <div>
          <span>持仓资产</span>
          <b>
            {portfolio.holdings.length}
            <small> 项</small>
          </b>
        </div>
      </div>
      <section className="panel table-panel">
        <div className="panel-head">
          <h2>
            <Layers3 />
            持仓明细
          </h2>
          <select
            className="small-select"
            aria-label="持仓排序"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="value">按市值排序</option>
            <option value="gain">按盈亏排序</option>
            <option value="name">按代码排序</option>
          </select>
        </div>
        <div className="filters">
          <label className="search-box">
            <Search size={16} />
            <input
              aria-label="搜索持仓"
              placeholder="搜索名称或代码"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select aria-label="资产类别筛选" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">全部类别</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryNames[c]}
              </option>
            ))}
          </select>
        </div>
        {rows.length ? (
          <HoldingTable rows={rows} details={details} />
        ) : (
          <Empty
            title={portfolio.holdings.length ? '没有匹配的持仓' : '还没有持仓'}
            text={portfolio.holdings.length ? '试试其他关键词或资产类别。' : '先记录入金，再添加买入交易。'}
          >
            {!portfolio.holdings.length && (
              <button className="button small" onClick={add}>
                记录交易
              </button>
            )}
          </Empty>
        )}
      </section>
    </>
  )
}
