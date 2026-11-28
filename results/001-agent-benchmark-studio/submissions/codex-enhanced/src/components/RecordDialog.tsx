import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Check, Pencil, Trash2 } from 'lucide-react'
import { formatLocalDate, STATUSES, TASK_TYPES, type BenchmarkRecord, type Status, type TaskType } from '../data'
import { AgentMark, DEFAULT_AGENTS, Modal, SourceTag, StatusBadge } from './ui'
import '../records.css'

export type RecordDialogState = { mode: 'add' } | { mode: 'detail' | 'edit' | 'delete'; record: BenchmarkRecord }

type Props = {
  state: RecordDialogState
  records: BenchmarkRecord[]
  onChange: (state: RecordDialogState) => void
  onClose: () => void
  onSave: (next: BenchmarkRecord, expected?: BenchmarkRecord) => Promise<void>
  onDelete: (expected: BenchmarkRecord) => Promise<void>
}

type Draft = {
  title: string; agent: string; model: string; type: TaskType; date: string
  duration: string; interventions: string; status: Status; score: string; notes: string
}
type Problems = Partial<Record<keyof Draft, string>>
const numberFormatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 20 })

function startDraft(record?: BenchmarkRecord): Draft {
  if (record) {
    return {
      title: record.title, agent: record.agent, model: record.model, type: record.type,
      date: record.date, duration: String(record.duration), interventions: String(record.interventions),
      status: record.status, score: String(record.score), notes: record.notes,
    }
  }
  return { title: '', agent: '', model: '', type: 'Bug 修复', date: formatLocalDate(), duration: '', interventions: '0', status: '待验收', score: '', notes: '' }
}

function validate(draft: Draft): Problems {
  const errors: Problems = {}
  if (!draft.title.trim()) errors.title = '请填写任务名称。'
  if (!draft.agent.trim()) errors.agent = '请选择或填写 Agent 名称。'
  if (!draft.model.trim()) errors.model = '请填写本次任务使用的模型。'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) errors.date = '请选择有效的评测日期。'

  const duration = Number(draft.duration)
  if (!draft.duration.trim() || !Number.isFinite(duration) || duration < 0) errors.duration = '请输入大于或等于 0 的分钟数。'
  const interventions = Number(draft.interventions)
  if (!draft.interventions.trim() || !Number.isSafeInteger(interventions) || interventions < 0) errors.interventions = '请输入非负整数。'
  const score = Number(draft.score)
  if (!draft.score.trim() || !Number.isFinite(score) || score < 0 || score > 100) errors.score = '请输入 0 到 100 之间的评分。'
  return errors
}

function newRecordId(records: BenchmarkRecord[]) {
  let id: string
  do {
    const random = crypto.getRandomValues(new Uint32Array(1))[0]
    id = 'BM-' + random.toString(16).padStart(8, '0').toUpperCase()
  } while (records.some(record => record.id === id))
  return id
}

function Field({ id, label, error, wide, children }: {
  id: string; label: string; error?: string; wide?: boolean; children: ReactNode
}) {
  return (
    <div className={wide ? 'rec-field rec-field-wide' : 'rec-field'}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="rec-field-error" id={id + '-error'}>{error}</span>}
    </div>
  )
}

function Editor({ original, records, onSave, onClose, onCancel }: {
  original?: BenchmarkRecord
  records: BenchmarkRecord[]
  onSave: Props['onSave']
  onClose: () => void
  onCancel: () => void
}) {
  const prefix = useId()
  const [draft, setDraft] = useState<Draft>(() => startDraft(original))
  const [problems, setProblems] = useState<Problems>({})
  const [saveError, setSaveError] = useState('')
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  const agents = [...new Set([...DEFAULT_AGENTS, ...records.map(record => record.agent)])]
  const agentKey = draft.agent.trim().toLowerCase()
  const models = [...new Set(records.filter(record => !agentKey || record.agent.toLowerCase() === agentKey).map(record => record.model))]

  function setField<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft(previous => ({ ...previous, [field]: value }))
    if (problems[field]) setProblems(previous => ({ ...previous, [field]: undefined }))
  }

  function attrs(field: keyof Draft) {
    return {
      id: prefix + field, name: field, value: draft[field],
      'aria-invalid': Boolean(problems[field]) || undefined,
      'aria-describedby': problems[field] ? prefix + field + '-error' : undefined,
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const errors = validate(draft)
    setProblems(errors)
    setSaveError('')
    const first = Object.keys(errors)[0]
    if (first) {
      const control = event.currentTarget.elements.namedItem(first)
      if (control instanceof HTMLElement) control.focus()
      return
    }
    saving.current = true
    setBusy(true)
    try {
      const typedAgent = draft.agent.trim()
      const name = agents.includes(typedAgent) ? typedAgent : agents.find(agent => agent.toLowerCase() === agentKey) ?? typedAgent
      await onSave({
        id: original?.id ?? newRecordId(records), isSample: original?.isSample ?? false,
        title: draft.title.trim(), agent: name, model: draft.model.trim(), type: draft.type,
        date: draft.date, duration: Number(draft.duration), interventions: Number(draft.interventions),
        status: draft.status, score: Number(draft.score), notes: draft.notes.trim(),
      }, original)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '保存失败，请重试。')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  return (
    <Modal title={original ? '编辑记录' : '添加记录'} onClose={() => { if (!saving.current) onClose() }} drawer>
      <form className="rec-form" noValidate onSubmit={submit} aria-label={original ? '编辑评测记录' : '添加评测记录'}>
        {original && <div className="rec-form-origin"><span className="rec-id">{original.id}</span><SourceTag sample={original.isSample} /></div>}
        <div className="rec-form-grid">
          <Field id={prefix + 'title'} label="任务名称" error={problems.title} wide>
            <input {...attrs('title')} required placeholder="输入工程任务名称" onChange={event => setField('title', event.target.value)} />
          </Field>
          <Field id={prefix + 'agent'} label="Agent 名称" error={problems.agent}>
            <input {...attrs('agent')} list={prefix + 'agents'} required autoComplete="off" placeholder="选择或输入 Agent" onChange={event => setField('agent', event.target.value)} />
            <datalist id={prefix + 'agents'}>{agents.map(agent => <option key={agent} value={agent} />)}</datalist>
          </Field>
          <Field id={prefix + 'model'} label="模型" error={problems.model}>
            <input {...attrs('model')} list={prefix + 'models'} required autoComplete="off" placeholder="选择或输入模型" onChange={event => setField('model', event.target.value)} />
            <datalist id={prefix + 'models'}>{models.map(model => <option key={model} value={model} />)}</datalist>
          </Field>
          <Field id={prefix + 'type'} label="任务类型">
            <select {...attrs('type')} onChange={event => setField('type', event.target.value as TaskType)}>
              {TASK_TYPES.map(type => <option key={type}>{type}</option>)}
            </select>
          </Field>
          <Field id={prefix + 'date'} label="评测日期" error={problems.date}>
            <input {...attrs('date')} type="date" required onChange={event => setField('date', event.target.value)} />
          </Field>
          <Field id={prefix + 'duration'} label="耗时（分钟）" error={problems.duration}>
            <input {...attrs('duration')} type="number" inputMode="decimal" step="any" min="0" required placeholder="例如 30" onChange={event => setField('duration', event.target.value)} />
          </Field>
          <Field id={prefix + 'interventions'} label="人工干预（次）" error={problems.interventions}>
            <input {...attrs('interventions')} type="number" inputMode="numeric" step="1" min="0" required onChange={event => setField('interventions', event.target.value)} />
          </Field>
          <Field id={prefix + 'status'} label="验收状态">
            <select {...attrs('status')} onChange={event => setField('status', event.target.value as Status)}>
              {STATUSES.map(status => <option key={status}>{status}</option>)}
            </select>
          </Field>
          <Field id={prefix + 'score'} label="质量评分（0–100）" error={problems.score}>
            <input {...attrs('score')} type="number" inputMode="decimal" step="any" min="0" max="100" required placeholder="例如 85" onChange={event => setField('score', event.target.value)} />
          </Field>
          <Field id={prefix + 'notes'} label="评测备注（选填）" wide>
            <textarea {...attrs('notes')} rows={4} placeholder="记录验收依据、人工介入原因或其他观察…" onChange={event => setField('notes', event.target.value)} />
          </Field>
        </div>
        {saveError && <p className="rec-error-banner" role="alert">{saveError}</p>}
        <div className="rec-dialog-actions"><button type="button" className="btn" disabled={busy} onClick={onCancel}>取消</button>
          <button type="submit" className="btn btn-primary" disabled={busy}><Check size={15} aria-hidden="true" />{busy ? '正在保存…' : '保存记录'}</button>
        </div>
      </form>
    </Modal>
  )
}

function Detail({ record, onChange, onClose }: { record: BenchmarkRecord; onChange: Props['onChange']; onClose: Props['onClose'] }) {
  return (
    <Modal title="任务详情" onClose={onClose} drawer>
      <div className="rec-detail">
        <div className="rec-detail-top"><span className="rec-id">{record.id}</span><SourceTag sample={record.isSample} /></div>
        <h3>{record.title}</h3>
        <div className="rec-detail-agent">
          <AgentMark name={record.agent} size={36} />
          <div><strong>{record.agent}</strong><span>{record.model}</span></div><StatusBadge status={record.status} />
        </div>
        <dl className="rec-detail-metrics">
          <div><dt>质量评分</dt><dd>{numberFormatter.format(record.score)}<small> / 100</small></dd></div>
          <div><dt>任务耗时</dt><dd>{numberFormatter.format(record.duration)}<small> 分钟</small></dd></div>
          <div><dt>人工干预</dt><dd>{numberFormatter.format(record.interventions)}<small> 次</small></dd></div>
        </dl>
        <dl className="rec-detail-list">
          <div><dt>任务类型</dt><dd>{record.type}</dd></div>
          <div><dt>评测日期</dt><dd><time dateTime={record.date}>{record.date}</time></dd></div>
        </dl>
        <section className="rec-detail-notes"><h4>评测备注</h4><p>{record.notes || '暂无备注。'}</p></section>
        <div className="rec-dialog-actions rec-detail-actions">
          <button type="button" className="btn rec-delete-link" onClick={() => onChange({ mode: 'delete', record })}><Trash2 size={15} />删除记录</button>
          <button type="button" className="btn btn-primary" onClick={() => onChange({ mode: 'edit', record })}><Pencil size={15} />编辑记录</button>
        </div>
      </div>
    </Modal>
  )
}

function DeleteConfirm({ record, onDelete, onCancel }: {
  record: BenchmarkRecord; onDelete: Props['onDelete']; onCancel: () => void
}) {
  const [errorText, setErrorText] = useState('')
  const [busy, setBusy] = useState(false)
  const removing = useRef(false)

  async function confirm() {
    if (removing.current) return
    removing.current = true
    setBusy(true)
    setErrorText('')
    try {
      await onDelete(record)
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : '删除失败，请重试。')
    } finally {
      removing.current = false
      setBusy(false)
    }
  }
  return (
    <Modal title="删除这条记录？" onClose={() => { if (!removing.current) onCancel() }}>
      <div className="rec-confirm">
        <div className="rec-confirm-record"><div><span className="rec-id">{record.id}</span><SourceTag sample={record.isSample} /></div><strong>{record.title}</strong></div>
        <p>删除后无法恢复，工作台的统计和图表将同步更新。</p>
        {errorText && <p className="rec-error-banner" role="alert">{errorText}</p>}
        <div className="rec-dialog-actions"><button className="btn" type="button" disabled={busy} onClick={onCancel}>取消</button>
          <button className="btn rec-danger" type="button" disabled={busy} onClick={confirm}><Trash2 size={15} />{busy ? '正在删除…' : '确认删除'}</button>
        </div>
      </div>
    </Modal>
  )
}

export function RecordDialog({ state, records, onChange, onClose, onSave, onDelete }: Props) {
  if (state.mode === 'add') return <Editor key="add" records={records} onClose={onClose} onCancel={onClose} onSave={onSave} />
  const current = state.record
  const showDetail = () => onChange({ mode: 'detail', record: current })
  if (state.mode === 'edit') return <Editor key={'edit-' + current.id} original={current} records={records} onClose={onClose} onCancel={showDetail} onSave={onSave} />
  if (state.mode === 'delete') return <DeleteConfirm key={current.id} record={current} onCancel={showDetail} onDelete={onDelete} />
  const liveRecord = records.find(record => record.id === current.id)
  if (liveRecord) return <Detail record={liveRecord} onChange={onChange} onClose={onClose} />
  return <Modal title="任务详情" onClose={onClose} drawer><div className="rec-gone"><p>这条记录已被删除。</p><button className="btn" onClick={onClose}>返回工作台</button></div></Modal>
}
