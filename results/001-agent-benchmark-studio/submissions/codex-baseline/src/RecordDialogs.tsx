import { useState, type FormEvent } from 'react'
import { AlertCircle, CalendarDays, FileText, PencilLine, Save, Trash2 } from 'lucide-react'
import {
  canonicalAgent,
  distinctAgents,
  formatNumber,
  knownAgents,
  localDate,
  statuses,
  taskTypes,
  validDate,
  type Source,
  type Status,
  type TaskRecord,
  type TaskType,
} from './model.ts'
import { AgentMark, Layer, SourceTag, StatusTag } from './ui.tsx'

export function RecordDetail({
  record: r,
  onClose,
  onEdit,
  onDelete,
}: {
  record: TaskRecord
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <Layer title="评测详情" drawer onClose={onClose}>
      <div className="detail-body">
        <div className="detail-meta">
          <SourceTag source={r.source} />
          <StatusTag status={r.status} />
        </div>
        <h3 className="detail-title">{r.title}</h3>
        <p className="detail-date">
          <CalendarDays size={15} />
          {r.date}
        </p>
        <div className="detail-agent">
          <AgentMark name={r.agent} />
          <div>
            <strong>{r.agent}</strong>
            <small>{r.model}</small>
          </div>
        </div>
        <dl className="detail-metrics">
          <div>
            <dt>耗时</dt>
            <dd>
              {formatNumber(r.duration)} <small>分钟</small>
            </dd>
          </div>
          <div>
            <dt>人工干预</dt>
            <dd>
              {r.interventions} <small>次</small>
            </dd>
          </div>
          <div>
            <dt>质量评分</dt>
            <dd>
              {formatNumber(r.score)} {r.score !== null && <small>/ 100</small>}
            </dd>
          </div>
        </dl>
        <dl className="detail-facts">
          <div>
            <dt>任务类型</dt>
            <dd>{r.type}</dd>
          </div>
          <div>
            <dt>数据来源</dt>
            <dd>{r.source === 'sample' ? '模拟数据' : '实测数据'}</dd>
          </div>
        </dl>
        <section className="notes">
          <h4>
            <FileText size={16} />
            评测备注
          </h4>
          <p>{r.notes || '暂无备注'}</p>
        </section>
      </div>
      <div className="dialog-footer">
        <button className="danger-ghost" type="button" onClick={onDelete}>
          <Trash2 size={16} />
          删除记录
        </button>
        <button className="primary-button" type="button" onClick={onEdit}>
          <PencilLine size={16} />
          编辑记录
        </button>
      </div>
    </Layer>
  )
}

interface FormValues {
  title: string
  agent: string
  model: string
  type: TaskType
  date: string
  duration: string
  interventions: string
  status: Status
  score: string
  source: Source
  notes: string
}
function formValues(record: TaskRecord | null, source: Source): FormValues {
  if (record)
    return {
      ...record,
      duration: String(record.duration),
      interventions: String(record.interventions),
      score: record.score === null ? '' : String(record.score),
    }
  return {
    title: '',
    agent: '',
    model: '',
    type: taskTypes[0],
    date: localDate(),
    duration: '',
    interventions: '0',
    status: '待验收',
    score: '',
    source,
    notes: '',
  }
}
export function RecordForm({
  original,
  records,
  source,
  onClose,
  onSave,
}: {
  original: TaskRecord | null
  records: TaskRecord[]
  source: Source
  onClose: () => void
  onSave: (record: TaskRecord) => Promise<void>
}) {
  const [values, setValues] = useState(() => formValues(original, source))
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const agents = [...new Set([...knownAgents, ...distinctAgents(records)])]
  const models = [
    ...new Set(
      records
        .filter((r) => !values.agent.trim() || r.agent === canonicalAgent(values.agent, agents))
        .map((r) => r.model),
    ),
  ]
  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    setError('')
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const title = values.title.trim(),
      agent = canonicalAgent(values.agent, agents),
      model = values.model.trim()
    if (!title || !agent || !model) {
      setError('请填写任务名称、Agent 名称和模型。')
      return
    }
    if (!validDate(values.date)) {
      setError('请输入有效的评测日期。')
      return
    }
    const next: TaskRecord = {
      id: original?.id ?? crypto.randomUUID(),
      title,
      agent,
      model,
      type: values.type,
      date: values.date,
      duration: Number(values.duration),
      interventions: Number(values.interventions),
      status: values.status,
      score: values.score.trim() ? Number(values.score) : null,
      source: values.source,
      notes: values.notes.trim(),
    }
    setBusy(true)
    try {
      await onSave(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请重试。')
      setBusy(false)
    }
  }
  return (
    <Layer
      title={original ? '编辑评测记录' : '添加评测记录'}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <form className="record-form" onSubmit={submit}>
        <div className="form-grid">
          <label className="wide">
            任务名称
            <input
              autoFocus
              required
              maxLength={160}
              value={values.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="例如，修复增量同步时的重复记录"
            />
          </label>
          <label>
            Agent 名称
            <input
              required
              maxLength={60}
              list="agent-options"
              value={values.agent}
              onChange={(e) => set('agent', e.target.value)}
              placeholder="选择或输入 Agent"
            />
            <datalist id="agent-options">
              {agents.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </label>
          <label>
            模型
            <input
              required
              maxLength={100}
              list="model-options"
              value={values.model}
              onChange={(e) => set('model', e.target.value)}
              placeholder="模型名称或版本"
            />
            <datalist id="model-options">
              {models.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </label>
          <label>
            <span id="form-type-label">任务类型</span>
            <select
              aria-labelledby="form-type-label"
              value={values.type}
              onChange={(e) => set('type', e.target.value as TaskType)}
            >
              {taskTypes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            评测日期
            <input
              type="date"
              required
              min="1000-01-01"
              max="9999-12-31"
              value={values.date}
              onChange={(e) => set('date', e.target.value)}
            />
          </label>
          <label>
            耗时（分钟）
            <input
              type="number"
              required
              min="0.1"
              max="10000000"
              step="0.1"
              value={values.duration}
              onChange={(e) => set('duration', e.target.value)}
              placeholder="例如 35"
            />
          </label>
          <label>
            人工干预（次）
            <input
              type="number"
              required
              min="0"
              max="1000000"
              step="1"
              value={values.interventions}
              onChange={(e) => set('interventions', e.target.value)}
            />
          </label>
          <label>
            <span id="form-status-label">验收状态</span>
            <select
              aria-labelledby="form-status-label"
              value={values.status}
              onChange={(e) => set('status', e.target.value as Status)}
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            质量评分（0–100）
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={values.score}
              onChange={(e) => set('score', e.target.value)}
              placeholder="未评分可留空"
            />
          </label>
          <label className="wide">
            <span id="form-source-label">数据来源</span>
            <select
              aria-labelledby="form-source-label"
              value={values.source}
              onChange={(e) => set('source', e.target.value as Source)}
            >
              <option value="measured">实测数据</option>
              <option value="sample">模拟数据</option>
            </select>
          </label>
          <label className="wide">
            <span id="form-notes-label">评测备注</span>
            <textarea
              aria-labelledby="form-notes-label"
              maxLength={8000}
              rows={3}
              value={values.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="记录验收依据、人工干预或未解决的问题（可选）"
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="form-error">
            <AlertCircle size={16} />
            {error}
          </p>
        )}
        <div className="dialog-footer form-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={busy}>
            取消
          </button>
          <button type="submit" className="primary-button" disabled={busy}>
            <Save size={16} />
            {busy ? '保存中…' : '保存记录'}
          </button>
        </div>
      </form>
    </Layer>
  )
}

export function DeleteDialog({
  record,
  onCancel,
  onDelete,
}: {
  record: TaskRecord
  onCancel: () => void
  onDelete: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  async function remove() {
    setBusy(true)
    try {
      await onDelete()
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败，请重试。')
      setBusy(false)
    }
  }
  return (
    <Layer
      title="删除这条评测记录？"
      onClose={() => {
        if (!busy) onCancel()
      }}
    >
      <div className="delete-body">
        <p>
          将从本地工作区删除<strong>「{record.title}」</strong>。统计和图表会随之更新，此操作无法撤销。
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="dialog-footer form-actions">
        <button className="secondary-button" type="button" disabled={busy} onClick={onCancel}>
          取消
        </button>
        <button type="button" className="danger-button" disabled={busy} onClick={remove}>
          <Trash2 size={16} />
          确认删除
        </button>
      </div>
    </Layer>
  )
}
