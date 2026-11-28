import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { Asterisk, Braces, Check, CodeXml, FlaskConical, Minus, Triangle, UserRound, X } from 'lucide-react'
import type { Status } from '../data'

export const DEFAULT_AGENTS = ['Codex', 'Claude Code', 'Antigravity']
const chartColors: Record<string, string> = {
  Codex: '#c4f46b',
  'Claude Code': '#a6b3ff',
  Antigravity: '#ffae82',
}
const extraColors = ['#77dcc8', '#e9a9de', '#f2d479', '#87c9f1', '#c8b1ed']

export function agentColor(name: string) {
  if (Object.hasOwn(chartColors, name)) return chartColors[name]
  let hash = 0
  for (const char of name) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  return extraColors[hash % extraColors.length]
}

export function AgentMark({ name, size = 30 }: { name: string; size?: number }) {
  const Glyph = name === 'Codex' ? CodeXml : name === 'Claude Code' ? Asterisk : name === 'Antigravity' ? Triangle : Braces
  return <span aria-hidden="true" className="agent-mark" style={{ '--agent': agentColor(name), width: size, height: size } as CSSProperties}>
    <Glyph size={Math.round(size * .6)} strokeWidth={name === 'Claude Code' ? 2.6 : 2.1} />
  </span>
}

export function StatusBadge({ status }: { status: Status }) {
  const kind = status === '通过' ? 'pass' : status === '未通过' ? 'fail' : 'pending'
  const Glyph = kind === 'pass' ? Check : kind === 'fail' ? X : Minus
  return <span className={'status-badge status-' + kind}><Glyph size={12} strokeWidth={2.2} aria-hidden="true" />{status}</span>
}

export function SourceTag({ sample }: { sample: boolean }) {
  const Glyph = sample ? FlaskConical : UserRound
  return <span className={'source-tag' + (sample ? '' : ' source-own')}><Glyph size={12} aria-hidden="true" />{sample ? '模拟数据' : '个人记录'}</span>
}

export function formatNumber(value: number | null, digits = 1) {
  if (value == null) return '—'
  return Math.abs(value) >= 1e7 ? value.toExponential(1) : value.toLocaleString('zh-CN', { maximumFractionDigits: digits })
}

type ModalProps = {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  drawer?: boolean
}

export function Modal({ title, description, onClose, children, drawer = false }: ModalProps) {
  const element = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  useEffect(() => {
    const dialog = element.current
    if (!dialog) return
    const previous = document.activeElement
    dialog.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  return <dialog ref={element} className={'modal' + (drawer ? ' drawer' : '')} aria-labelledby={titleId}
    aria-describedby={description ? descriptionId : undefined}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => {
      if (event.target !== event.currentTarget) return
      const rect = event.currentTarget.getBoundingClientRect()
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose()
    }}>
    <div className="modal-shell">
      <div className="modal-heading">
        <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
        <button type="button" className="icon-button close-button" aria-label="关闭面板" onClick={onClose}><X size={19} /></button>
      </div>
      <div className="modal-content">{children}</div>
    </div>
  </dialog>
}
