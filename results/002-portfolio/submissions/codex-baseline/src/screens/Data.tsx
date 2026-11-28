import { useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  Database,
  FileJson,
  FileSpreadsheet,
  FolderPlus,
  HardDrive,
  Layers3,
  PencilLine,
} from 'lucide-react'
import { backup, exportCsv, importBook } from '../domain/files'
import type { Book } from '../domain/model'
import { ErrorLine } from '../components/UI'

export function DataView({
  book,
  restore,
  create,
  rename,
  switcher,
  notify,
}: {
  book: Book
  restore: (b: Book) => void
  create: () => void
  rename: () => void
  switcher: () => void
  notify: (s: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  return (
    <div className="data-grid">
      <section className="panel">
        <div className="panel-head">
          <h2>
            <Layers3 />
            当前组合
          </h2>
        </div>
        <div className="data-body">
          <div className="book-name">
            <span className="book-emblem">
              <Database size={22} />
            </span>
            <div>
              <strong>{book.name}</strong>
              <small>{book.example ? '模拟行情与演示交易' : '个人账本'} · USD</small>
            </div>
            <button className="icon-button" onClick={rename} aria-label="重命名组合">
              <PencilLine size={16} />
            </button>
          </div>
          <p>
            {book.example
              ? '这里使用模拟价格展示完整的投资记录。创建空白组合，即可开始记录自己的资产。'
              : '交易、费用与手动报价均保存在当前浏览器。你可以创建多个组合，分别管理不同账户。'}
          </p>
          <div className="data-buttons">
            <button className="button" onClick={create}>
              <FolderPlus size={16} />
              新建组合
            </button>
            <button className="text-button" onClick={switcher}>
              切换组合
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
      <section className="panel">
        <div className="panel-head">
          <h2>
            <HardDrive />
            本地存储
          </h2>
        </div>
        <div className="data-body">
          <div className="storage-summary">
            <div>
              <b>{book.entries.length}</b>
              <span>交易记录</span>
            </div>
            <div>
              <b>{book.assets.length}</b>
              <span>资产档案</span>
            </div>
            <div>
              <b>{book.quotes.length.toLocaleString('en-US')}</b>
              <span>估值记录</span>
            </div>
          </div>
          <p>数据保存在此设备、此浏览器和当前地址下。清理浏览器数据或更换地址前，请先导出 JSON 备份。</p>
        </div>
      </section>
      <section className="panel backup-panel">
        <div className="panel-head">
          <h2>
            <Database />
            备份与导入
          </h2>
        </div>
        <div className="action-list">
          <button
            onClick={() => {
              backup(book)
              notify('组合备份已导出')
            }}
          >
            <span className="file-icon">
              <FileJson />
            </span>
            <span>
              <b>导出完整备份</b>
              <small>JSON · 包含当前组合的资产、交易与历史报价</small>
            </span>
            <ArrowDownToLine />
          </button>
          <button disabled={busy} onClick={() => input.current?.click()}>
            <span className="file-icon">
              <ArrowUpFromLine />
            </span>
            <span>
              <b>{busy ? '正在读取备份…' : '从备份导入组合'}</b>
              <small>导入为独立组合，保留现有账本</small>
            </span>
            <ArrowRight />
          </button>
          <button
            onClick={() => {
              exportCsv(book)
              notify('交易流水已导出')
            }}
          >
            <span className="file-icon">
              <FileSpreadsheet />
            </span>
            <span>
              <b>导出交易流水</b>
              <small>CSV · 可用电子表格打开</small>
            </span>
            <ArrowDownToLine />
          </button>
        </div>
        <input
          ref={input}
          className="sr-only"
          type="file"
          accept=".json,application/json"
          aria-label="选择组合备份"
          tabIndex={-1}
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            setBusy(true)
            setError('')
            try {
              restore(await importBook(file))
            } catch (err) {
              setError(err instanceof Error ? err.message : '文件读取失败。')
            } finally {
              setBusy(false)
            }
          }}
        />
        <ErrorLine message={error} />
      </section>
    </div>
  )
}
