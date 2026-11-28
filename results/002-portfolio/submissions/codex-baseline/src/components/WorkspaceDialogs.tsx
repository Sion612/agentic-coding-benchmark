import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDownToLine, Check, FileJson, FileSpreadsheet, FolderClosed, FolderPlus } from 'lucide-react'
import { backup, exportCsv } from '../domain/files'
import { emptyBook, makeId } from '../domain/model'
import type { Book, Workspace } from '../domain/model'
import type { Change } from '../domain/storage'
import { ErrorLine, Modal } from './UI'

export function ExportDialog({
  book,
  close,
  done,
}: {
  book: Book
  close: () => void
  done: (s: string) => void
}) {
  return (
    <Modal title="导出组合数据" sub={book.name} close={close}>
      <div className="action-list export-list">
        <button
          onClick={() => {
            exportCsv(book)
            done('交易流水已导出')
          }}
        >
          <span className="file-icon">
            <FileSpreadsheet />
          </span>
          <span>
            <b>交易流水 CSV</b>
            <small>导出全部 {book.entries.length} 笔交易，适用于电子表格</small>
          </span>
          <ArrowDownToLine />
        </button>
        <button
          onClick={() => {
            backup(book)
            done('组合备份已导出')
          }}
        >
          <span className="file-icon">
            <FileJson />
          </span>
          <span>
            <b>完整备份 JSON</b>
            <small>保存交易、资产和报价，可在 Folio 中恢复</small>
          </span>
          <ArrowDownToLine />
        </button>
      </div>
    </Modal>
  )
}
export function BookDialog({
  mode,
  book,
  imported,
  revision,
  change,
  close,
  done,
}: {
  mode: 'create' | 'rename' | 'import'
  book: Book
  imported?: Book
  revision: number
  change: Change
  close: () => void
  done: (s: string) => void
}) {
  const [name, setName] = useState(
    mode === 'rename' ? book.name : imported ? imported.name.slice(0, 44) + '（导入）' : '',
  )
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const title = mode === 'rename' ? '重命名组合' : mode === 'create' ? '新建组合' : '导入组合'
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('请输入组合名称。')
      return
    }
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await change((state) => {
        if (state.books.some((b) => b.name === name.trim() && (mode !== 'rename' || b.id !== book.id)))
          throw new Error('此名称已被使用，请换一个名称。')
        if (mode === 'rename')
          return {
            ...state,
            books: state.books.map((b) => (b.id === book.id ? { ...b, name: name.trim() } : b)),
          }
        const next = imported ? { ...imported, id: makeId(), name: name.trim() } : emptyBook(name.trim())
        return { ...state, books: [...state.books, next], active: next.id }
      }, revision)
      done(
        mode === 'rename' ? '组合名称已更新' : mode === 'create' ? '已创建空白组合' : '备份已导入为独立组合',
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : '无法保存组合。')
      setBusy(false)
    }
  }
  return (
    <Modal title={title} sub={mode === 'create' ? '从空白账本开始，使用美元计价。' : undefined} close={close}>
      <form className="dialog-body form-stack" onSubmit={submit}>
        {imported && (
          <div className="trade-preview">
            <span>
              已验证备份<b>{imported.name}</b>
            </span>
            <small>
              {imported.entries.length} 笔交易 · {imported.assets.length} 项资产 · {imported.quotes.length}{' '}
              条报价
            </small>
          </div>
        )}
        <label className="field">
          组合名称
          <input
            maxLength={50}
            required
            value={name}
            placeholder="例如 长期投资"
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </label>
        <ErrorLine message={error} />
        <div className="dialog-actions">
          <button type="button" className="button" onClick={close}>
            取消
          </button>
          <button className="button primary" type="submit" disabled={busy}>
            {mode === 'rename' ? '保存名称' : mode === 'import' ? '确认导入' : '创建组合'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
export function WorkspaceDialog({
  state,
  change,
  create,
  close,
  done,
}: {
  state: Workspace
  change: Change
  create: () => void
  close: () => void
  done: (s: string) => void
}) {
  const [error, setError] = useState('')
  return (
    <Modal title="个人工作空间" sub="选择要查看和管理的投资组合。" close={close}>
      <div className="dialog-body">
        <div className="book-list">
          {state.books.map((b) => (
            <button
              key={b.id}
              onClick={async () => {
                if (b.id === state.active) {
                  close()
                  return
                }
                try {
                  await change((s) => ({ ...s, active: b.id }), state.revision)
                  done('已切换至' + b.name)
                } catch (err) {
                  setError(err instanceof Error ? err.message : '切换失败。')
                }
              }}
            >
              <FolderClosed size={19} />
              <span>
                <b>{b.name}</b>
                <small>
                  {b.example ? '示例数据' : '个人组合'} · {b.entries.length} 笔交易
                </small>
              </span>
              {b.id === state.active && <Check size={17} />}
            </button>
          ))}
        </div>
        <ErrorLine message={error} />
        <div className="dialog-actions">
          <button className="button primary" onClick={create}>
            <FolderPlus size={16} />
            新建组合
          </button>
        </div>
      </div>
    </Modal>
  )
}
