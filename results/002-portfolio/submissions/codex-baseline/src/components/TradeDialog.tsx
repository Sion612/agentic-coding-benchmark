import { useState } from 'react'
import type { FormEvent } from 'react'
import { Check, Trash2 } from 'lucide-react'
import { catalog } from '../domain/demo'
import { cashDeltaCents } from '../domain/ledger'
import { categoryNames, isTrade, makeId, signedUsd, today, typeNames, usd } from '../domain/model'
import type { Asset, Book, Category, Entry, EntryType, Portfolio } from '../domain/model'
import type { SaveBook } from '../domain/storage'
import { ErrorLine, Modal, Value } from './UI'

export function TradeDialog({
  book,
  portfolio,
  existing,
  initialSymbol,
  revision,
  save,
  close,
  done,
}: {
  book: Book
  portfolio: Portfolio
  existing?: Entry
  initialSymbol?: string
  revision: number
  save: SaveBook
  close: () => void
  done: (message: string) => void
}) {
  const [type, setType] = useState<EntryType>(existing?.type ?? (!book.entries.length ? 'deposit' : 'buy'))
  const [symbol, setSymbol] = useState(
    existing?.symbol || initialSymbol || book.assets[0]?.symbol || catalog[0].symbol,
  )
  const [date, setDate] = useState(existing?.date ?? today())
  const [units, setUnits] = useState(existing && isTrade(existing.type) ? String(existing.units) : '')
  const currentPrice = (s: string) => portfolio.holdings.find((h) => h.symbol === s)?.price
  const [price, setPrice] = useState(String(existing?.price || currentPrice(symbol) || ''))
  const [fee, setFee] = useState(String(existing?.fee || ''))
  const [amount, setAmount] = useState(String(existing?.amount || ''))
  const [memo, setMemo] = useState(existing?.memo || '')
  const [code, setCode] = useState(''),
    [name, setName] = useState(''),
    [category, setCategory] = useState<Category>('stock')
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false)
  const trade = isTrade(type),
    needsAsset = trade || type === 'dividend'
  const choices = [...book.assets, ...catalog.filter((a) => !book.assets.some((b) => b.symbol === a.symbol))]
  const possible = type === 'sell' ? book.assets : choices
  const isCustom = symbol === '__custom' && needsAsset
  const resolved = isCustom ? code.trim().toUpperCase() : symbol
  const preview: Entry = {
    id: '',
    date,
    type,
    symbol: needsAsset ? resolved : '',
    units: trade ? Number(units) : 0,
    price: trade ? Number(price) : 0,
    amount: trade ? 0 : Number(amount),
    fee: trade ? Number(fee) : 0,
    memo: memo.trim(),
  }
  const delta = cashDeltaCents(preview) / 100
  function selectSymbol(s: string) {
    setSymbol(s)
    setPrice(String(currentPrice(s) || ''))
    setError('')
  }
  function changeType(t: EntryType) {
    setType(t)
    setError('')
    if (t === 'sell' && !book.assets.some((a) => a.symbol === symbol))
      selectSymbol(book.assets[0]?.symbol ?? '')
    if ((t === 'buy' || t === 'dividend') && !symbol) selectSymbol(choices[0].symbol)
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (isCustom && book.assets.some((a) => a.symbol === resolved))
        throw new Error('此代码已在组合中，请从列表选择已有资产。')
      const asset: Asset | undefined = isCustom
        ? { symbol: resolved, name: name.trim(), category }
        : choices.find((a) => a.symbol === resolved)
      if (needsAsset && !asset) throw new Error('请选择资产。')
      const entry = { ...preview, id: existing?.id ?? makeId() }
      await save(
        (current) => ({
          ...current,
          assets:
            needsAsset && asset && !current.assets.some((a) => a.symbol === asset.symbol)
              ? [...current.assets, asset]
              : current.assets,
          entries: existing
            ? current.entries.map((t) => (t.id === existing.id ? entry : t))
            : [...current.entries, entry],
        }),
        revision,
      )
      done(existing ? '交易已更新' : '交易已记录')
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法保存交易。')
      setBusy(false)
    }
  }
  async function remove() {
    if (!existing || busy) return
    setBusy(true)
    setError('')
    try {
      await save((b) => ({ ...b, entries: b.entries.filter((e) => e.id !== existing.id) }), revision)
      done('交易已删除')
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法删除交易。')
      setBusy(false)
      setDeleting(false)
    }
  }
  return (
    <Modal title={existing ? '编辑交易' : '记录交易'} sub={book.name + ' · 美元计价'} close={close}>
      {deleting ? (
        <div className="dialog-body">
          <p className="dialog-note">
            删除这笔{typeNames[existing!.type]}记录后，相关持仓、现金和历史走势将重新计算。
          </p>
          <div className="dialog-actions">
            <button className="button" onClick={() => setDeleting(false)}>
              返回编辑
            </button>
            <button className="button danger" onClick={remove} disabled={busy}>
              确认删除
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="dialog-body form-stack">
          <div className="type-switch" aria-label="交易类型">
            {(Object.keys(typeNames) as EntryType[]).map((t) => (
              <button
                type="button"
                key={t}
                aria-pressed={type === t}
                className={type === t ? 'active' : ''}
                onClick={() => changeType(t)}
              >
                {typeNames[t]}
              </button>
            ))}
          </div>
          {needsAsset && (
            <label className="field">
              资产
              <select
                aria-label="资产"
                value={symbol}
                onChange={(e) => selectSymbol(e.target.value)}
                required
              >
                {!possible.length && type === 'sell' && <option value="">暂无可卖出的资产</option>}
                {possible.map((a) => (
                  <option key={a.symbol} value={a.symbol}>
                    {a.symbol} · {a.name}
                  </option>
                ))}
                {type !== 'sell' && <option value="__custom">＋ 新建自定义资产</option>}
              </select>
            </label>
          )}
          {isCustom && (
            <div className="custom-fields">
              <div className="field-row">
                <label className="field">
                  资产代码
                  <input
                    required
                    maxLength={20}
                    placeholder="如 GLD"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    pattern="[A-Z0-9][A-Z0-9.\/\^\-]{0,19}"
                  />
                </label>
                <label className="field">
                  资产类别
                  <select
                    aria-label="资产类别"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                  >
                    {Object.entries(categoryNames)
                      .filter(([k]) => k !== 'cash')
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              <label className="field">
                资产名称
                <input
                  required
                  maxLength={80}
                  placeholder="如 黄金 ETF"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            </div>
          )}
          {trade ? (
            <div className="field-row">
              <label className="field">
                成交数量
                <input
                  type="number"
                  inputMode="decimal"
                  min=".00000001"
                  max="10000000"
                  step="any"
                  required
                  value={units}
                  onChange={(e) => setUnits(e.target.value)}
                  placeholder="0.00"
                />
              </label>
              <label className="field">
                成交单价（USD）
                <input
                  type="number"
                  inputMode="decimal"
                  min=".00000001"
                  max="1000000000"
                  step="any"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                />
              </label>
            </div>
          ) : (
            <label className="field">
              金额（USD）
              <input
                type="number"
                inputMode="decimal"
                min=".01"
                max="1000000000000"
                step=".01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
              />
            </label>
          )}
          <div className="field-row">
            <label className="field">
              交易日期
              <input
                type="date"
                min="1900-01-01"
                max={today()}
                value={date}
                required
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            {trade && (
              <label className="field">
                交易费用（USD）
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step=".01"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  placeholder="0.00"
                />
              </label>
            )}
          </div>
          <label className="field">
            备注 <span className="optional">选填</span>
            <input
              value={memo}
              maxLength={400}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="添加交易备注"
            />
          </label>
          <div className="trade-preview">
            <span>
              本笔现金变动
              <b>
                <Value value={delta}>{Number.isFinite(delta) ? signedUsd(delta) : '—'}</Value>
              </b>
            </span>
            <small>当前可用现金 {usd(portfolio.cash)}</small>
          </div>
          <ErrorLine message={error} />
          <div className="dialog-actions">
            {existing && (
              <button
                type="button"
                className="icon-button delete"
                onClick={() => setDeleting(true)}
                aria-label="删除交易"
              >
                <Trash2 size={17} />
              </button>
            )}
            <button type="button" className="button" onClick={close}>
              取消
            </button>
            <button className="button primary" type="submit" disabled={busy}>
              <Check size={16} />
              {busy ? '保存中…' : '保存交易'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
