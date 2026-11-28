import { useMemo, useState } from 'react'
import { ArrowLeftRight, ChevronLeft, ChevronRight, PencilLine, Search } from 'lucide-react'
import type { Book, Entry, EntryType } from '../domain/model'
import { isTrade, qty, quoteUsd, signedUsd, typeNames, usd } from '../domain/model'
import { cashDeltaCents } from '../domain/ledger'
import { Empty, EntryTag, Value } from '../components/UI'

export function Ledger({ book, edit, add }: { book: Book; edit: (t: Entry) => void; add: () => void }) {
  const [search, setSearch] = useState(''),
    [type, setType] = useState<EntryType | ''>(''),
    [page, setPage] = useState(0)
  const names = useMemo(() => new Map(book.assets.map((a) => [a.symbol, a.name])), [book.assets])
  const ordered = useMemo(
    () => [...book.entries].reverse().sort((a, b) => b.date.localeCompare(a.date)),
    [book.entries],
  )
  const rows = useMemo(
    () =>
      ordered.filter((t) => {
        const name = names.get(t.symbol) ?? ''
        return (
          (!type || t.type === type) &&
          (t.symbol + ' ' + name + ' ' + t.memo + ' ' + t.date)
            .toLowerCase()
            .includes(search.trim().toLowerCase())
        )
      }),
    [ordered, names, search, type],
  )
  const pages = Math.max(1, Math.ceil(rows.length / 15)),
    current = Math.min(page, pages - 1)
  return (
    <section className="panel table-panel">
      <div className="panel-head">
        <h2>
          <ArrowLeftRight />
          交易明细
        </h2>
        <span className="count">{rows.length} 笔记录</span>
      </div>
      <div className="filters">
        <label className="search-box">
          <Search size={16} />
          <input
            aria-label="搜索交易"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
            placeholder="搜索代码、日期或备注"
          />
        </label>
        <select
          value={type}
          aria-label="交易类型筛选"
          onChange={(e) => {
            setType(e.target.value as EntryType | '')
            setPage(0)
          }}
        >
          <option value="">全部类型</option>
          {Object.entries(typeNames).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      {rows.length ? (
        <>
          <div className="table-scroll">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>日期 / 类型</th>
                  <th>资产</th>
                  <th className="col-price">数量 × 单价</th>
                  <th className="col-qty">费用</th>
                  <th>现金变动</th>
                  <th className="col-memo">备注</th>
                  <th>
                    <span className="sr-only">操作</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(current * 15, (current + 1) * 15).map((t) => {
                  const amount = cashDeltaCents(t) / 100
                  return (
                    <tr key={t.id}>
                      <td>
                        <div className="ledger-date">
                          <b>{t.date}</b>
                          <EntryTag type={t.type} />
                        </div>
                      </td>
                      <td>{t.symbol || 'USD'}</td>
                      <td className="col-price">
                        {isTrade(t.type) ? qty(t.units) + ' × ' + quoteUsd(t.price) : '—'}
                      </td>
                      <td className="col-qty">{t.fee ? usd(t.fee) : '—'}</td>
                      <td>
                        <Value value={amount}>{signedUsd(amount)}</Value>
                      </td>
                      <td className="col-memo" title={t.memo}>
                        {t.memo || '—'}
                      </td>
                      <td>
                        <button
                          className="icon-button"
                          onClick={() => edit(t)}
                          aria-label={'编辑 ' + t.date + ' ' + (t.symbol || 'USD') + ' ' + typeNames[t.type]}
                        >
                          <PencilLine size={15} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="pagination">
              <button
                className="icon-button"
                aria-label="上一页"
                disabled={!current}
                onClick={() => setPage(current - 1)}
              >
                <ChevronLeft size={17} />
              </button>
              <span>
                {current + 1} / {pages}
              </span>
              <button
                className="icon-button"
                aria-label="下一页"
                disabled={current === pages - 1}
                onClick={() => setPage(current + 1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </>
      ) : (
        <Empty
          title={book.entries.length ? '没有匹配的交易' : '还没有交易记录'}
          text={book.entries.length ? '试试其他搜索条件。' : '先添加一笔入金，建立你的初始现金余额。'}
        >
          {!book.entries.length && (
            <button className="button primary small" onClick={add}>
              记录交易
            </button>
          )}
        </Empty>
      )}
    </section>
  )
}
