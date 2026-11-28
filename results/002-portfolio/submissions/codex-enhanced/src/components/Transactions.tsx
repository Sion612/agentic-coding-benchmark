import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PencilLine,
  Search,
  Trash2,
} from 'lucide-react'
import type { Portfolio, Transaction, TxType } from '../core/ledger'
import { money, price, quantity, shortDate, tone, transactionCash, txLabels } from '../core/presentation'
import { Empty } from './Primitives'

type Props = {
  portfolio: Portfolio
  onEdit: (tx: Transaction) => void
  onDelete: (tx: Transaction) => void
  onTrade: () => void
}
const PAGE_SIZE = 12

export function TransactionsPage({ portfolio, onEdit, onDelete, onTrade }: Props) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('all')
  const [page, setPage] = useState(1)
  const currency = portfolio.currency
  const records = useMemo(() => {
    const names = new Map(portfolio.assets.map((a) => [a.symbol, a.name]))
    const term = query.trim().toLowerCase()
    return portfolio.transactions
      .filter(
        (tx) =>
          (type === 'all' || tx.type === type) &&
          [tx.symbol, tx.symbol && names.get(tx.symbol), tx.note, tx.date, txLabels[tx.type]].some((t) =>
            t?.toLowerCase().includes(term),
          ),
      )
      .reverse()
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [portfolio, query, type])
  const pages = Math.max(1, Math.ceil(records.length / PAGE_SIZE))
  const currentPage = Math.min(page, pages)
  const reset = () => {
    setQuery('')
    setType('all')
    setPage(1)
  }
  return (
    <section className="panel table-panel transactions-panel">
      <div className="card-heading">
        <h2>
          交易流水 <span className="text-count">{records.length}</span>
        </h2>
      </div>
      <div className="filter-row">
        <label className="search-box">
          <Search size={16} />
          <input
            aria-label="搜索交易"
            placeholder="搜索资产、备注或日期"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="select-wrap">
          <select
            aria-label="筛选交易类型"
            value={type}
            onChange={(e) => {
              setType(e.target.value)
              setPage(1)
            }}
          >
            <option value="all">全部交易类型</option>
            {(Object.keys(txLabels) as TxType[]).map((id) => (
              <option value={id} key={id}>
                {txLabels[id]}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      {records.length ? (
        <>
          <div className="table-scroll">
            <table className="data-table tx-table">
              <thead>
                <tr>
                  <th scope="col">交易 / 日期</th>
                  <th scope="col">资产</th>
                  <th scope="col" className="tx-detail-col">
                    数量 / 成交价
                  </th>
                  <th scope="col">现金变动</th>
                  <th scope="col" className="note-col">
                    备注
                  </th>
                  <th scope="col">操作</th>
                </tr>
              </thead>
              <tbody>
                {records.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((tx) => {
                  const signedCash = transactionCash(tx),
                    Icon =
                      tx.type === 'dividend' ? ArrowLeftRight : signedCash < 0 ? ArrowUpRight : ArrowDownLeft
                  return (
                    <tr key={tx.id}>
                      <td>
                        <span className="type-cell">
                          <i className={'tx-icon ' + tx.type}>
                            <Icon size={17} />
                          </i>
                          <span>
                            <b>{txLabels[tx.type]}</b>
                            <small>{shortDate(tx.date)}</small>
                          </span>
                        </span>
                      </td>
                      <td>{tx.symbol || '现金'}</td>
                      <td className="tx-detail-col">
                        {tx.quantity !== undefined ? quantity(tx.quantity) : '—'}
                        {tx.price !== undefined && <small>{price(tx.price, currency)}</small>}
                      </td>
                      <td className={tone(signedCash)}>{money(signedCash, currency, true)}</td>
                      <td className="note-col">
                        <span title={tx.note}>{tx.note || '—'}</span>
                      </td>
                      <td>
                        <span className="table-actions">
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={'编辑' + txLabels[tx.type] + '交易 ' + tx.id}
                            onClick={() => onEdit(tx)}
                          >
                            <PencilLine size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-button danger-hover"
                            aria-label={'删除' + txLabels[tx.type] + '交易 ' + tx.id}
                            onClick={() => onDelete(tx)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <span>共 {records.length} 笔交易</span>
            <div>
              <button
                className="icon-button"
                aria-label="上一页交易"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span>
                {currentPage} / {pages}
              </span>
              <button
                className="icon-button"
                aria-label="下一页交易"
                disabled={currentPage === pages}
                onClick={() => setPage(currentPage + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      ) : portfolio.transactions.length ? (
        <Empty
          title="没有符合条件的交易"
          kind="filter"
          action={
            <button className="text-action" onClick={reset}>
              清除筛选
            </button>
          }
        />
      ) : (
        <Empty
          title="记录第一笔入金"
          kind="cash"
          action={
            <button className="btn primary" onClick={onTrade}>
              记录交易
            </button>
          }
        >
          输入投入的资金后，即可开始记录买卖和分红。
        </Empty>
      )}
    </section>
  )
}
