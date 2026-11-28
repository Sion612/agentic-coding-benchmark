import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesColumnIncreasing,
  ChevronDown,
  Coins,
  Search,
  TrendingUp,
} from 'lucide-react'
import type { AssetClass, Currency, Portfolio, Position, Snapshot } from '../core/ledger'
import {
  allocations,
  categories,
  chartHistory,
  dateText,
  money,
  pct,
  price,
  quantity,
  shortDate,
  sortedPositions,
  tone,
  txLabels,
} from '../core/presentation'
import type { SortKey } from '../core/presentation'
import { AllocationCard, PerformanceCard } from './Charts'
import { Modal } from './Editors'
import { AssetIcon, Empty, Sparkline } from './Primitives'

type PortfolioProps = { portfolio: Portfolio; summary: Snapshot }
type AssetActions = { onOpen: (symbol: string) => void; onTrade: () => void }

function Metrics({ portfolio, summary }: PortfolioProps) {
  const points = useMemo(() => chartHistory(portfolio, summary.date, 3), [portfolio, summary.date])
  const items = [
    {
      label: '累计收益',
      value: summary.totalGain,
      data: points.map((p) => p.gain),
      icon: TrendingUp,
      color: '#73a63e',
      accent: 'lime',
      signed: true,
      note: '组合总净值减去累计净投入',
    },
    {
      label: '当日盈亏',
      value: summary.dailyGain,
      data: points.slice(-30).map((p) => p.dailyGain),
      icon: ChartNoAxesColumnIncreasing,
      color: '#9985d6',
      accent: 'purple',
      signed: true,
      note: '相对上一自然日的净值变化，已扣除当天净入金',
    },
    {
      label: '可用现金',
      value: summary.cash,
      data: points.map((p) => p.cash),
      icon: Coins,
      color: '#c69c49',
      accent: 'amber',
      signed: false,
      note: '组合中可用于买入或出金的现金',
    },
  ]
  return (
    <div className="metrics-row">
      {items.map((item) => (
        <div className="panel metric" key={item.label} title={item.note}>
          <span className={'metric-icon ' + item.accent}>
            <item.icon size={21} strokeWidth={1.7} />
          </span>
          <div className="metric-copy">
            <span>{item.label}</span>
            <strong>{money(item.value, portfolio.currency, item.signed)}</strong>
          </div>
          <Sparkline values={item.data} color={item.color} label={item.label + '历史走势'} />
        </div>
      ))}
    </div>
  )
}

function PositionsTable({
  positions,
  currency,
  onOpen,
  detailed = false,
}: {
  positions: Position[]
  currency: Currency
  onOpen: (symbol: string) => void
  detailed?: boolean
}) {
  return (
    <div className="table-scroll">
      <table className={'data-table positions-table' + (detailed ? ' detailed' : '')}>
        <thead>
          <tr>
            <th scope="col">资产</th>
            {detailed && (
              <th scope="col" className="quantity-col">
                持有数量
              </th>
            )}
            <th scope="col" className="price-col">
              最新价
            </th>
            <th scope="col">持仓市值</th>
            <th scope="col" className="gain-col">
              浮动盈亏
            </th>
            <th scope="col" className="weight-col">
              权重
            </th>
          </tr>
        </thead>
        <tbody>
          {positions.map((pos) => (
            <tr key={pos.symbol} onClick={() => onOpen(pos.symbol)}>
              <td>
                <button
                  type="button"
                  className="asset-link"
                  aria-label={'查看 ' + pos.symbol + ' 持仓详情'}
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpen(pos.symbol)
                  }}
                >
                  <AssetIcon symbol={pos.symbol} category={pos.category} />
                  <span>
                    <strong>{pos.symbol}</strong>
                    <small>{pos.name}</small>
                  </span>
                </button>
              </td>
              {detailed && <td className="quantity-col">{quantity(pos.quantity)}</td>}
              <td className="price-col">
                {price(pos.price, currency)}
                {detailed && <small>{shortDate(pos.priceDate)}</small>}
              </td>
              <td className="market-col">{money(pos.marketValue, currency)}</td>
              <td className={'gain-col ' + tone(pos.gain)}>
                {money(pos.gain, currency, true)}
                <small>{pct(pos.gainPercent, true)}</small>
              </td>
              <td className="weight-col">
                <span className="weight-cell">
                  <span className="weight-track">
                    <i style={{ width: Math.max(3, Math.min(100, pos.weight * 100)) + '%' }} />
                  </span>
                  {pct(pos.weight, false, 1)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Overview({
  portfolio,
  summary,
  onOpen,
  onTrade,
  onHoldings,
  onAnalysis,
}: PortfolioProps & AssetActions & { onHoldings: () => void; onAnalysis: () => void }) {
  return (
    <div className="page-stack">
      <div className="visual-row">
        <PerformanceCard portfolio={portfolio} summary={summary} />
        <AllocationCard summary={summary} onMore={onAnalysis} />
      </div>
      <Metrics portfolio={portfolio} summary={summary} />
      <section className="panel table-panel">
        <div className="card-heading">
          <h2>主要持仓</h2>
          <button type="button" className="text-action" onClick={onHoldings}>
            查看全部 <ArrowRight size={15} />
          </button>
        </div>
        {summary.positions.length ? (
          <PositionsTable
            positions={summary.positions.slice(0, 5)}
            onOpen={onOpen}
            currency={portfolio.currency}
          />
        ) : (
          <Empty
            title="当前没有持仓"
            action={
              <button className="btn small" onClick={onTrade}>
                记录交易
              </button>
            }
          >
            先记录入金，再录入买入交易。
          </Empty>
        )}
      </section>
    </div>
  )
}

export function HoldingsPage({ portfolio, summary, onOpen, onTrade }: PortfolioProps & AssetActions) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState<SortKey>('market')
  const positions = useMemo(
    () =>
      sortedPositions(
        summary.positions.filter(
          (p) =>
            (filter === 'all' || p.category === filter) &&
            (p.symbol + ' ' + p.name).toLowerCase().includes(query.trim().toLowerCase()),
        ),
        sort,
      ),
    [summary, query, filter, sort],
  )
  const value = summary.netValue - summary.cash
  const cost = summary.positions.reduce((sum, p) => sum + p.costBasis, 0)
  const reset = () => {
    setQuery('')
    setFilter('all')
  }
  return (
    <div className="page-stack">
      <div className="panel number-strip">
        <div>
          <span>持仓总市值</span>
          <strong>{money(value, portfolio.currency)}</strong>
        </div>
        <div>
          <span>持仓成本</span>
          <strong>{money(cost, portfolio.currency)}</strong>
        </div>
        <div>
          <span>浮动盈亏</span>
          <strong className={tone(summary.unrealizedGain)}>
            {money(summary.unrealizedGain, portfolio.currency, true)}
          </strong>
        </div>
      </div>
      <section className="panel table-panel">
        <div className="card-heading">
          <h2>
            持仓列表 <span className="text-count">{positions.length}</span>
          </h2>
        </div>
        <div className="filter-row">
          <label className="search-box">
            <Search size={16} />
            <input
              aria-label="搜索持仓"
              placeholder="搜索资产名称或代码"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="select-wrap">
            <select aria-label="资产类别筛选" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">全部类别</option>
              {(Object.keys(categories) as (AssetClass | 'cash')[])
                .filter((k) => k !== 'cash')
                .map((k) => (
                  <option key={k} value={k}>
                    {categories[k].label}
                  </option>
                ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <label className="select-wrap">
            <select aria-label="持仓排序" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="market">按市值排序</option>
              <option value="gain">按收益率排序</option>
              <option value="symbol">按代码排序</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        {positions.length ? (
          <PositionsTable positions={positions} onOpen={onOpen} currency={portfolio.currency} detailed />
        ) : summary.positions.length ? (
          <Empty
            title="没有符合条件的资产"
            kind="filter"
            action={
              <button className="text-action" onClick={reset}>
                清除筛选
              </button>
            }
          />
        ) : (
          <Empty
            title="还没有持仓"
            action={
              <button className="btn small" onClick={onTrade}>
                记录交易
              </button>
            }
          >
            买入后的资产会出现在这里。
          </Empty>
        )}
      </section>
    </div>
  )
}

export function AssetDetail({
  position: pos,
  portfolio,
  onClose,
  onTrade,
  onQuote,
}: {
  position: Position
  portfolio: Portfolio
  onClose: () => void
  onTrade: () => void
  onQuote: () => void
}) {
  const currency = portfolio.currency
  const related = portfolio.transactions
    .filter((t) => t.symbol === pos.symbol)
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4)
  return (
    <Modal title="持仓详情" onClose={onClose}>
      <div className="asset-detail-head">
        <AssetIcon symbol={pos.symbol} category={pos.category} large />
        <div>
          <h3>{pos.symbol}</h3>
          <p>
            {pos.name} · {categories[pos.category].label}
          </p>
        </div>
      </div>
      <dl className="detail-grid">
        {[
          ['持仓市值', money(pos.marketValue, currency)],
          [
            '浮动盈亏',
            money(pos.gain, currency, true) + ' (' + pct(pos.gainPercent, true) + ')',
            tone(pos.gain),
          ],
          ['持有数量', quantity(pos.quantity)],
          ['平均成本', price(pos.averageCost, currency)],
          ['最新价', price(pos.price, currency)],
          ['报价日期', shortDate(pos.priceDate)],
        ].map(([label, text, style]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={style}>{text}</dd>
          </div>
        ))}
      </dl>
      <h3 className="minor-heading">近期交易</h3>
      <div className="detail-list">
        {related.map((tx) => (
          <div key={tx.id}>
            <span>
              <b>{txLabels[tx.type]}</b>
              <small>{shortDate(tx.date)}</small>
            </span>
            <strong>
              {tx.quantity !== undefined
                ? quantity(tx.quantity) + ' × ' + price(tx.price!, currency)
                : money(tx.amount || 0, currency)}
            </strong>
          </div>
        ))}
      </div>
      <div className="dialog-actions">
        <button className="btn" onClick={onQuote}>
          更新报价
        </button>
        <button className="btn primary" onClick={onTrade}>
          记录交易
        </button>
      </div>
    </Modal>
  )
}

export function AnalysisPage({
  portfolio,
  summary,
  onOpen,
}: PortfolioProps & { onOpen: (symbol: string) => void }) {
  const parts = allocations(summary)
  const contributions = [...summary.positions].sort((a, b) => Math.abs(b.gain) - Math.abs(a.gain))
  const max = Math.max(1, ...contributions.map((p) => Math.abs(p.gain)))
  return (
    <div className="page-stack">
      <div className="analysis-top">
        <AllocationCard summary={summary} />
        <section className="panel breakdown">
          <div className="card-heading">
            <h2>收益构成</h2>
            <TrendingUp size={18} />
          </div>
          <div className="breakdown-total">
            <span>累计收益</span>
            <strong>{money(summary.totalGain, portfolio.currency, true)}</strong>
          </div>
          <dl className="line-list">
            <div>
              <dt>
                已实现收益<small>包含分红与已结算费用</small>
              </dt>
              <dd className={tone(summary.realizedGain)}>
                {money(summary.realizedGain, portfolio.currency, true)}
              </dd>
            </div>
            <div>
              <dt>持仓浮动盈亏</dt>
              <dd className={tone(summary.unrealizedGain)}>
                {money(summary.unrealizedGain, portfolio.currency, true)}
              </dd>
            </div>
            <div>
              <dt>累计净投入</dt>
              <dd>{money(summary.netContributed, portfolio.currency)}</dd>
            </div>
          </dl>
        </section>
      </div>
      <div className="analysis-bottom">
        <section className="panel">
          <div className="card-heading">
            <h2>各类资产市值</h2>
          </div>
          {parts.length ? (
            <div className="allocation-values">
              {parts.map((part) => (
                <div key={part.key}>
                  <header>
                    <span>
                      <i className="legend-dot" style={{ background: part.color }} />
                      {part.label}
                    </span>
                    <b>{money(part.value, portfolio.currency)}</b>
                  </header>
                  <div className="value-track">
                    <i style={{ width: 100 * part.weight + '%', background: part.color }} />
                  </div>
                  <small>{pct(part.weight)}</small>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="暂无资产分布" />
          )}
        </section>
        <section className="panel">
          <div className="card-heading">
            <h2>持仓盈亏贡献</h2>
          </div>
          {contributions.length ? (
            <div className="contribution-list">
              {contributions.map((pos) => (
                <button key={pos.symbol} onClick={() => onOpen(pos.symbol)}>
                  <AssetIcon symbol={pos.symbol} category={pos.category} />
                  <span>
                    <b>{pos.symbol}</b>
                    <i className="contribution-track">
                      <i
                        style={{
                          width: (Math.abs(pos.gain) / max) * 100 + '%',
                          background: pos.gain < 0 ? '#dd9797' : '#a3c985',
                        }}
                      />
                    </i>
                  </span>
                  <strong className={tone(pos.gain)}>{money(pos.gain, portfolio.currency, true)}</strong>
                  <ArrowUpRight size={14} />
                </button>
              ))}
            </div>
          ) : (
            <Empty title="暂无持仓盈亏" />
          )}
        </section>
      </div>
      <p className="page-footnote">估值采用截至 {dateText(summary.date)} 已录入的报价或成交价。</p>
    </div>
  )
}
