import { useState } from 'react'
import { ArrowLeftRight, ArrowRight } from 'lucide-react'
import { formatNumber, summarize, taskTypes, type TaskRecord } from './model.ts'
import { agentColor, AgentMark, Empty, Select } from './ui.tsx'

type Metric = 'avgScore' | 'rate' | 'avgMinutes' | 'avgInterventions'
const choices: { key: Metric; label: string; unit: string }[] = [
  { key: 'avgScore', label: '平均质量评分', unit: '分' },
  { key: 'rate', label: '验收通过率', unit: '%' },
  { key: 'avgMinutes', label: '平均耗时', unit: '分钟' },
  { key: 'avgInterventions', label: '平均人工干预', unit: '次' },
]
function withUnit(n: number | null, unit: string) {
  return n === null ? '—' : formatNumber(n) + (unit === '%' ? unit : ' ' + unit)
}
export function Comparison({
  records,
  agents,
  onAdd,
}: {
  records: TaskRecord[]
  agents: string[]
  onAdd: () => void
}) {
  const [selection, setSelection] = useState<[string, string]>([agents[0] ?? '', agents[1] ?? ''])
  const [type, setType] = useState('')
  const [metric, setMetric] = useState<Metric>('avgScore')
  const left = agents.includes(selection[0]) ? selection[0] : agents[0]
  const right =
    agents.includes(selection[1]) && selection[1] !== left ? selection[1] : agents.find((a) => a !== left)
  if (!left || !right)
    return (
      <section className="surface">
        <Empty
          title="对比需要两个不同的 Agent"
          body="为另一位 Agent 添加一条评测记录，即可比较它们的表现。"
          action={
            <button className="quiet-button" onClick={onAdd}>
              添加记录
              <ArrowRight size={15} />
            </button>
          }
        />
      </section>
    )
  const pair = [left, right]
  const colors = pair.map(agentColor)
  if (colors[1] === colors[0]) colors[1] = '#81c7bc'
  function pick(side: number, name: string) {
    const other = pair[1 - side]
    const otherName = name === other ? pair[side] : other
    setSelection(side === 0 ? [name, otherName] : [otherName, name])
  }
  const visible = type ? records.filter((r) => r.type === type) : records
  const sampleCount = visible.filter((r) => pair.includes(r.agent) && r.source === 'sample').length
  const totals = pair.map((a) => summarize(visible.filter((r) => r.agent === a)))
  const current = choices.find((m) => m.key === metric)!
  const groups = (type ? taskTypes.filter((t) => t === type) : taskTypes).map((label) => ({
    label,
    data: pair.map((agent) => summarize(visible.filter((r) => r.agent === agent && r.type === label))),
  }))
  const denominator =
    metric === 'rate' || metric === 'avgScore'
      ? 100
      : Math.max(1, ...groups.flatMap((g) => g.data.map((d) => d[metric] ?? 0)))
  const metrics = [{ key: 'count' as const, label: '任务数量', unit: '项' }, ...choices]
  return (
    <div className="comparison-stack">
      <section className="surface compare-picks" aria-label="选择对比的 Agent">
        {pair.map((name, i) => (
          <div className="pick-wrapper" key={i}>
            {i === 1 && (
              <button
                className="swap icon-button"
                type="button"
                aria-label="交换对比顺序"
                onClick={() => setSelection([right, left])}
              >
                <ArrowLeftRight size={18} />
              </button>
            )}
            <div className="pick-card">
              <AgentMark name={name} />
              <div>
                <label htmlFor={'pick-' + i}>对比 Agent {i === 0 ? 'A' : 'B'}</label>
                <div className="pick-select">
                  <select id={'pick-' + i} value={name} onChange={(e) => pick(i, e.target.value)}>
                    {agents.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>
      <div className="scope-line">
        <span>比较范围</span>
        <Select label="对比任务类型" value={type} onChange={setType}>
          <option value="">全部任务类型</option>
          {taskTypes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
        <span>
          {totals[0].count + totals[1].count} 条记录{sampleCount > 0 ? ' · ' + sampleCount + ' 条模拟' : ''}
        </span>
      </div>
      <section className="surface compare-summary">
        <div className="panel-heading">
          <div>
            <h2>指标对照</h2>
            <p>差值按左侧 Agent 减去右侧 Agent 计算</p>
          </div>
        </div>
        <table className="compare-table">
          <thead>
            <tr>
              <th>指标</th>
              {pair.map((a, i) => (
                <th key={a}>
                  <span className="agent-dot" style={{ background: colors[i] }} />
                  {a}
                </th>
              ))}
              <th>差值</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((m) => {
              const a = totals[0][m.key],
                b = totals[1][m.key]
              const delta = a === null || b === null ? null : a - b
              const difference =
                delta === null ? null : (Math.sign(delta) * Math.round(Math.abs(delta) * 10)) / 10 || 0
              return (
                <tr key={m.key} data-compare={m.key}>
                  <th scope="row">{m.label}</th>
                  <td>{withUnit(a, m.unit)}</td>
                  <td>{withUnit(b, m.unit)}</td>
                  <td className="delta">
                    {difference === null
                      ? '—'
                      : (difference > 0 ? '+' : '') +
                        withUnit(difference, m.unit === '%' ? '百分点' : m.unit)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
      <section className="surface task-compare">
        <div className="panel-heading">
          <div>
            <h2>分任务类型表现</h2>
            <p>每项显示指标值及参与计算的样本数</p>
          </div>
          <Select label="分类型对比指标" value={metric} onChange={(s) => setMetric(s as Metric)}>
            {choices.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="compare-legend">
          {pair.map((a, i) => (
            <span key={a}>
              <i style={{ background: colors[i] }} />
              {a}
            </span>
          ))}
        </div>
        <div className="group-bars">
          {groups.map((g) => (
            <div className="group-row" key={g.label}>
              <h3>{g.label}</h3>
              <div>
                {g.data.map((d, i) => {
                  const value = d[metric],
                    n = metric === 'rate' ? d.decided : metric === 'avgScore' ? d.scored : d.count
                  return (
                    <div
                      className="paired-bar"
                      key={pair[i]}
                      aria-label={
                        pair[i] + '，' + g.label + '，' + withUnit(value, current.unit) + '，' + n + ' 条样本'
                      }
                    >
                      <span className="bar-bed">
                        <i
                          style={{ background: colors[i], width: ((value ?? 0) * 100) / denominator + '%' }}
                        />
                      </span>
                      <strong>{withUnit(value, current.unit)}</strong>
                      <small>{n} 条</small>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
