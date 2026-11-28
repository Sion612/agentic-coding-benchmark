import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Database, Download, RefreshCw } from 'lucide-react'
import { App } from './App'
import {
  decodeBackup,
  downloadFile,
  loadWorkspace,
  saveWorkspace,
  STORAGE_KEY,
  withStorageLock,
} from './core/storage'
import type { Workspace } from './core/storage'
import { createDemo } from './core/seed'
import { errorText } from './core/presentation'
import type { Portfolio } from './core/ledger'
import { ImportDialog } from './components/Settings'
import './styles.css'

function loadInitial(): { workspace?: Workspace; issue?: string } {
  try {
    const workspace = loadWorkspace()
    try {
      saveWorkspace(workspace, workspace)
      return { workspace }
    } catch (err) {
      return { workspace, issue: errorText(err) }
    }
  } catch (err) {
    return { issue: errorText(err) }
  }
}

function Recovery({ issue }: { issue: string }) {
  const [problem, setProblem] = useState(issue)
  const [candidate, setCandidate] = useState<Portfolio | null>(null)
  const original = useRef<{ raw: string | null } | null>(null)
  const file = useRef<HTMLInputElement>(null)
  return (
    <main className="recovery">
      <section className="panel">
        <Database size={30} />
        <h1>本地存档需要恢复</h1>
        <p>{problem}</p>
        <p>可先下载原始存档，再选择已有的 Folio JSON 备份恢复个人组合。</p>
        <div className="recovery-actions">
          <button
            className="btn"
            onClick={() => {
              try {
                const raw = localStorage.getItem(STORAGE_KEY)
                if (raw === null) throw new Error('当前浏览器中没有可下载的原始存档。')
                downloadFile('Folio-原始存档.json', raw, 'application/json')
              } catch (err) {
                setProblem(errorText(err))
              }
            }}
          >
            <Download size={16} />
            下载原始存档
          </button>
          <button className="btn primary" onClick={() => file.current?.click()}>
            选择组合备份
          </button>
          <button className="text-action" onClick={() => location.reload()}>
            <RefreshCw size={14} />
            重新读取
          </button>
        </div>
        <input
          type="file"
          ref={file}
          accept=".json,application/json"
          hidden
          onChange={async (e) => {
            const selected = e.currentTarget.files?.[0]
            e.currentTarget.value = ''
            if (!selected) return
            try {
              original.current = { raw: localStorage.getItem(STORAGE_KEY) }
              setCandidate(decodeBackup(await selected.text()))
            } catch (err) {
              setProblem(errorText(err))
            }
          }}
        />
      </section>
      {candidate && (
        <ImportDialog
          targetName="无法读取的本地工作区"
          candidate={candidate}
          onClose={() => setCandidate(null)}
          onSave={(p) =>
            withStorageLock(() => {
              const raw = localStorage.getItem(STORAGE_KEY)
              if (!original.current || raw !== original.current.raw)
                throw new Error('存档已变更，请重新读取。')
              if (raw !== null) downloadFile('Folio-恢复前原始存档.json', raw, 'application/json')
              const next: Workspace = { version: 1, active: 'personal', personal: p, demo: createDemo() }
              localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
            }).then(() => location.reload())
          }
        />
      )}
    </main>
  )
}

const initial = await withStorageLock(loadInitial).catch((err) => ({
  issue: errorText(err),
  workspace: undefined,
}))
createRoot(document.getElementById('root')!).render(
  initial.workspace ? (
    <App initial={initial.workspace} initialIssue={initial.issue} />
  ) : (
    <Recovery issue={initial.issue || '无法读取当前浏览器存档。'} />
  ),
)
