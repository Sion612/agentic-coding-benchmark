import { useRef, useState } from 'react'
import {
  Archive,
  Check,
  ChevronRight,
  Database,
  Download,
  FileJson2,
  FileSpreadsheet,
  FolderOpen,
  Info,
  RotateCcw,
  Upload,
} from 'lucide-react'
import { snapshot } from '../core/ledger'
import type { Currency, Portfolio } from '../core/ledger'
import { currencyNames, dateText, errorText, money } from '../core/presentation'
import { decodeBackup } from '../core/storage'
import type { BookId } from '../core/storage'
import { Modal } from './Editors'

type Format = 'json' | 'csv'
export function ExportDialog({
  portfolio,
  onClose,
  onExport,
}: {
  portfolio: Portfolio
  onClose: () => void
  onExport: (format: Format) => void
}) {
  const [selected, setSelected] = useState<Format>('json')
  const [error, setError] = useState('')
  return (
    <Modal
      title="导出组合数据"
      description={portfolio.name + ' · ' + portfolio.transactions.length + ' 笔交易'}
      onClose={onClose}
    >
      <div className="export-options">
        {(
          [
            ['json', FileJson2, '组合备份', 'JSON 文件，包含交易、资产和历史报价，可完整恢复。'],
            ['csv', FileSpreadsheet, '交易明细', 'CSV 文件，适合使用 Excel 或其他表格工具分析。'],
          ] as const
        ).map(([id, Icon, title, detail]) => (
          <button
            className={'export-option' + (selected === id ? ' chosen' : '')}
            aria-pressed={selected === id}
            key={id}
            type="button"
            onClick={() => setSelected(id)}
          >
            <span className="option-icon">
              <Icon size={21} />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{detail}</small>
            </span>
            <i>{selected === id && <Check size={12} />}</i>
          </button>
        ))}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button className="btn" onClick={onClose}>
          取消
        </button>
        <button
          className="btn primary"
          onClick={() => {
            try {
              onExport(selected)
              onClose()
            } catch (e) {
              setError(errorText(e))
            }
          }}
        >
          <Download size={16} />
          下载{selected === 'json' ? '备份' : '明细'}
        </button>
      </div>
    </Modal>
  )
}

export function ImportDialog({
  candidate,
  targetName,
  onClose,
  onSave,
}: {
  candidate: Portfolio
  targetName: string
  onClose: () => void
  onSave: (candidate: Portfolio) => void | Promise<void>
}) {
  const [error, setError] = useState('')
  const state = snapshot(candidate)
  return (
    <Modal
      title="恢复组合备份"
      description={'确认后，文件中的数据将替换「' + targetName + '」的当前内容。'}
      onClose={onClose}
    >
      <div className="import-summary">
        <span className="option-icon">
          <Archive size={23} />
        </span>
        <div>
          <h3>{candidate.name}</h3>
          <p>
            {candidate.transactions.length} 笔交易 · {candidate.assets.length} 项资产 · {candidate.currency}
          </p>
        </div>
      </div>
      <dl className="line-list">
        <div>
          <dt>备份账面净值</dt>
          <dd>{money(state.netValue, candidate.currency)}</dd>
        </div>
        <div>
          <dt>数据截至</dt>
          <dd>{dateText(state.date)}</dd>
        </div>
      </dl>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button className="btn" onClick={onClose}>
          取消
        </button>
        <button
          className="btn primary"
          onClick={async () => {
            try {
              await onSave(candidate)
              onClose()
            } catch (e) {
              setError(errorText(e))
            }
          }}
        >
          确认恢复
        </button>
      </div>
    </Modal>
  )
}

export function ConfirmDialog({
  title,
  description,
  label,
  onConfirm,
  onClose,
}: {
  title: string
  description: string
  label: string
  onConfirm: () => void | Promise<void>
  onClose: () => void
}) {
  const [error, setError] = useState('')
  return (
    <Modal title={title} description={description} onClose={onClose}>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button className="btn" onClick={onClose}>
          取消
        </button>
        <button
          className="btn danger"
          onClick={async () => {
            try {
              await onConfirm()
              onClose()
            } catch (e) {
              setError(errorText(e))
            }
          }}
        >
          {label}
        </button>
      </div>
    </Modal>
  )
}

export function SettingsPage({
  portfolio,
  active,
  onSave,
  onExport,
  onImport,
  onReset,
  onPersonal,
}: {
  portfolio: Portfolio
  active: BookId
  onSave: (p: Portfolio) => void | Promise<void>
  onExport: () => void
  onImport: (p: Portfolio) => void
  onReset: () => void
  onPersonal: () => void
}) {
  const [name, setName] = useState(portfolio.name)
  const [currency, setCurrency] = useState(portfolio.currency)
  const [error, setError] = useState('')
  const [importError, setImportError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const fixedCurrency = portfolio.transactions.length > 0 || portfolio.quotes.length > 0
  return (
    <div className="settings-layout">
      <div className="page-stack">
        <section className="panel settings-panel">
          <div className="card-heading">
            <h2>组合设置</h2>
          </div>
          <form
            className="settings-form"
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                await onSave({ ...portfolio, name: name.trim(), currency })
                setError('')
              } catch (err) {
                setError(errorText(err))
              }
            }}
          >
            <label>
              组合名称
              <input
                name="portfolioName"
                value={name}
                required
                maxLength={50}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              记账币种
              <select
                name="portfolioCurrency"
                disabled={fixedCurrency}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
              >
                {Object.entries(currencyNames).map(([code, label]) => (
                  <option value={code} key={code}>
                    {code} · {label}
                  </option>
                ))}
              </select>
            </label>
            <p className="field-note">
              {fixedCurrency ? '已有交易或报价，记账币种已锁定。' : '请在记录首笔交易前选择组合使用的币种。'}
            </p>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div>
              <button
                className="btn primary small"
                type="submit"
                disabled={name.trim() === portfolio.name && currency === portfolio.currency}
              >
                保存设置
              </button>
            </div>
          </form>
        </section>
        <section className="panel settings-panel">
          <div className="card-heading">
            <h2>数据管理</h2>
          </div>
          <div className="settings-rows">
            <button type="button" onClick={onExport}>
              <span className="option-icon">
                <Download size={19} />
              </span>
              <span>
                <strong>导出数据</strong>
                <small>下载完整组合备份或 CSV 交易明细</small>
              </span>
              <ChevronRight size={16} />
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}>
              <span className="option-icon">
                <Upload size={19} />
              </span>
              <span>
                <strong>恢复备份</strong>
                <small>从 Folio 的 JSON 备份恢复当前组合</small>
              </span>
              <ChevronRight size={16} />
            </button>
            <input
              type="file"
              accept="application/json,.json"
              hidden
              ref={fileRef}
              aria-label="选择组合备份文件"
              onChange={async (e) => {
                const file = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (!file) return
                try {
                  if (file.size > 15 * 1024 * 1024)
                    throw new Error('选定的文件超过 15 MB，请选择本地组合备份。')
                  const p = decodeBackup(await file.text())
                  setImportError('')
                  onImport(p)
                } catch (err) {
                  setImportError(errorText(err))
                }
              }}
            />
            {importError && (
              <p className="form-error" role="alert">
                {importError}
              </p>
            )}
            <button type="button" onClick={onReset}>
              <span className="option-icon">
                <RotateCcw size={18} />
              </span>
              <span>
                <strong>{active === 'demo' ? '还原示例组合' : '清空当前组合'}</strong>
                <small>
                  {active === 'demo' ? '重新载入初始示例交易与报价' : '移除当前组合中的资产、交易与报价'}
                </small>
              </span>
              <ChevronRight size={16} />
            </button>
          </div>
        </section>
      </div>
      <aside className="panel storage-info">
        <span className="info-icon">
          <Database size={24} />
        </span>
        <h2>本地工作区</h2>
        <p>交易和报价保存在当前浏览器中。更换设备或浏览器前，请先导出 JSON 备份。</p>
        <dl className="line-list">
          <div>
            <dt>当前组合</dt>
            <dd>{active === 'demo' ? '示例组合' : '个人组合'}</dd>
          </div>
          <div>
            <dt>交易记录</dt>
            <dd>{portfolio.transactions.length} 笔</dd>
          </div>
          <div>
            <dt>手动及示例报价</dt>
            <dd>{portfolio.quotes.length.toLocaleString('en-US')} 条</dd>
          </div>
        </dl>
        {active === 'demo' && (
          <button className="btn" onClick={onPersonal}>
            <FolderOpen size={16} />
            打开我的投资组合
          </button>
        )}
        <p className="info-note">
          <Info size={15} />
          <span>
            {active === 'demo' ? '示例交易和历史价格均为虚构数据。' : '组合按已录入的成交价与手动报价估值。'}
          </span>
        </p>
      </aside>
    </div>
  )
}
