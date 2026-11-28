import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Asterisk,
  Box,
  Check,
  ChevronDown,
  CircleDashed,
  FlaskConical,
  Inbox,
  Orbit,
  Terminal,
  X,
} from 'lucide-react'
import { knownAgents, type Source, type Status } from './model.ts'

const accents = ['#c2ee73', '#80d8c4', '#ffac76', '#c3b0ff', '#8cc9fe', '#ee99bd', '#d9b979']
export function agentColor(agent: string) {
  const known = (knownAgents as readonly string[]).indexOf(agent)
  if (known >= 0) return accents[known]
  let hash = 0
  for (const char of agent) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return accents[3 + (hash % (accents.length - 3))]
}
export function AgentMark({ name, small = false }: { name: string; small?: boolean }) {
  const Icon =
    name === 'Codex' ? Terminal : name === 'Antigravity' ? Orbit : name === 'Claude Code' ? Asterisk : Box
  return (
    <span
      className={'agent-mark' + (small ? ' small' : '')}
      style={{ '--agent-color': agentColor(name) } as CSSProperties}
    >
      <Icon aria-hidden="true" />
    </span>
  )
}
export function SourceTag({ source }: { source: Source }) {
  return (
    <span className={'tag source ' + source}>
      {source === 'sample' ? <FlaskConical /> : <span className="tiny-dot" />}
      {source === 'sample' ? '模拟' : '实测'}
    </span>
  )
}
export function StatusTag({ status }: { status: Status }) {
  const Icon = status === '通过' ? Check : status === '未通过' ? X : CircleDashed
  return (
    <span className={'tag status ' + (status === '通过' ? 'pass' : status === '未通过' ? 'fail' : 'pending')}>
      <Icon />
      {status}
    </span>
  )
}
export function Select({
  label,
  value,
  onChange,
  children,
  dark = false,
}: {
  label: string
  value: string
  onChange: (s: string) => void
  children: ReactNode
  dark?: boolean
}) {
  return (
    <span className={'select-wrap' + (dark ? ' dark' : '')}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      <ChevronDown aria-hidden="true" />
    </span>
  )
}
export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={27} strokeWidth={1.45} />
      <strong>{title}</strong>
      {body && <p>{body}</p>}
      {action}
    </div>
  )
}
export function TextLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="text-link" onClick={onClick}>
      {children}
      <ArrowUpRight size={15} aria-hidden="true" />
    </button>
  )
}
export function Layer({
  title,
  children,
  onClose,
  drawer = false,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current!
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={drawer ? 'dialog drawer' : 'dialog'}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const box = e.currentTarget.getBoundingClientRect()
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
          onClose()
      }}
    >
      <div className="dialog-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-button" aria-label="关闭窗口" onClick={onClose}>
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
