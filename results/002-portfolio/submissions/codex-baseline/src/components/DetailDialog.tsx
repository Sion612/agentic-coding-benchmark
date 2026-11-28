import { useState } from 'react'
import type { FormEvent } from 'react'
import { Check, History, PencilLine, Plus } from 'lucide-react'
import { categoryNames, pct, qty, quoteUsd, signedUsd, today, usd } from '../domain/model'
import type { Book, Holding } from '../domain/model'
import type { SaveBook } from '../domain/storage'
import { AssetMark, EntryTag, ErrorLine, Modal, Value } from './UI'
import { Sparkline } from './Charts'

export function DetailDialog({
  book,
  holding: h,
  revision,
  save,
  close,
  done,
  trade,
}: {
  book: Book
  holding: Holding
  revision: number
  save: SaveBook
  close: () => void
  done: (msg: string) => void
  trade: () => void
}) {
  const [edit, setEdit] = useState(false),
    [date, setDate] = useState(today()),
    [price, setPrice] = useState(String(h.price))
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const entries = [...book.entries]
    .reverse()
    .filter((t) => t.symbol === h.symbol)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4)
  async function update(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await save(
        (current) => ({
          ...current,
          quotes: [
            ...current.quotes.filter((q) => q.symbol !== h.symbol || q.date !== date),
            { symbol: h.symbol, date, price: Number(price) },
          ],
        }),
        revision,
      )
      done('估值价格已保存')
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法更新估值。')
      setBusy(false)
    }
  }
  return (
    <Modal
      title={edit ? '更新估值' : '持仓详情'}
      sub={book.name + ' · ' + categoryNames[h.category]}
      close={close}
    >
      <div className="dialog-body">
        <div className="asset-identity">
          <AssetMark symbol={h.symbol} />
          <div>
            <strong>{h.name}</strong>
            <small>{h.symbol}</small>
          </div>
        </div>
        {edit ? (
          <form className="form-stack" onSubmit={update}>
            <div className="field-row">
              <label className="field">
                估值日期
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min="1900-01-01"
                  max={today()}
                  required
                />
              </label>
              <label className="field">
                估值单价（USD）
                <input
                  type="number"
                  min=".00000001"
                  max="1000000000"
                  step="any"
                  value={price}
                  required
                  onChange={(e) => setPrice(e.target.value)}
                />
              </label>
            </div>
            <p className="dialog-note">
              这笔报价用于计算当日收盘估值，并沿用至下一次报价或成交。同日已有的报价将被替换。
            </p>
            <ErrorLine message={error} />
            <div className="dialog-actions">
              <button type="button" className="button" onClick={() => setEdit(false)}>
                返回
              </button>
              <button type="submit" className="button primary" disabled={busy}>
                <Check size={16} />
                保存估值
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="detail-value">
              <div>
                <small>持仓市值</small>
                <b>{usd(h.value)}</b>
              </div>
              <Sparkline
                values={h.history.slice(-35).map((p) => p.price)}
                negative={(h.monthPct ?? 0) < 0}
                fill
              />
            </div>
            <div className="detail-grid">
              <div>
                <small>持仓数量</small>
                <b>{qty(h.units)}</b>
              </div>
              <div>
                <small>平均成本</small>
                <b>{quoteUsd(h.cost / h.units)}</b>
              </div>
              <div>
                <small>最新价</small>
                <b>{quoteUsd(h.price)}</b>
              </div>
              <div>
                <small>估值日期</small>
                <b>{h.quoteDate}</b>
              </div>
              <div>
                <small>持仓盈亏</small>
                <b>
                  <Value value={h.gain}>{signedUsd(h.gain)}</Value>
                </b>
              </div>
              <div>
                <small>持仓收益率</small>
                <b>
                  <Value value={h.gain}>{pct(h.gainPct, true)}</Value>
                </b>
              </div>
            </div>
            <div className="detail-history">
              <h3>
                <History size={15} />
                近期交易
              </h3>
              {entries.map((t) => (
                <div key={t.id}>
                  <span>{t.date}</span>
                  <EntryTag type={t.type} />
                  <b>{t.type === 'dividend' ? usd(t.amount) : qty(t.units) + ' × ' + quoteUsd(t.price)}</b>
                </div>
              ))}
            </div>
            <div className="dialog-actions">
              <button className="button" onClick={() => setEdit(true)}>
                <PencilLine size={15} />
                更新估值
              </button>
              <button className="button primary" onClick={trade}>
                <Plus size={16} />
                记录交易
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
