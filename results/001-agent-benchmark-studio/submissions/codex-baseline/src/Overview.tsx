import { useMemo } from 'react'
import { Activity, ArrowRight, CircleCheck, ClipboardList, Clock3, MousePointerClick } from 'lucide-react'
import {
  agentResults,
  distinctAgents,
  filterRecords,
  formatNumber,
  initialFilters,
  summarize,
  type TaskRecord,
} from './model.ts'
import { agentColor, AgentMark, Empty, TextLink } from './ui.tsx'
import { Trend } from './Trend.tsx'
import { RecordTable } from './Records.tsx'

export function Overview({
  records,
  onOpen,
  onRecords,
  onCompare,
  onAdd,
}: {
  records: TaskRecord[]
  onOpen: (r: TaskRecord) => void
  onRecords: () => void
  onCompare: () => void
  onAdd: () => void
}) {
  const stats = useMemo(() => summarize(records), [records])
  const ranking = useMemo(() => agentResults(records), [records])
  const recent = useMemo(() => filterRecords(records, initialFilters).slice(0, 5), [records])
  const kpis = [
    {
      label: '任务数量',
      value: stats.count,
      unit: '',
      icon: ClipboardList,
      note:
        distinctAgents(records).length +
        ' 个 Agent · ' +
        new Set(records.map((r) => r.type)).size +
        ' 类任务',
    },
    {
      label: '验收通过率',
      value: stats.rate,
      unit: '%',
      icon: CircleCheck,
      note: stats.passed + ' 项通过 / ' + stats.decided + ' 项已验收',
    },
    {
      label: '平均耗时',
      value: stats.avgMinutes,
      unit: '分钟',
      icon: Clock3,
      note: '累计 ' + formatNumber(stats.minutes) + ' 分钟',
    },
    {
      label: '平均人工干预',
      value: stats.avgInterventions,
      unit: '次',
      icon: MousePointerClick,
      note: '累计 ' + formatNumber(stats.interventions) + ' 次干预',
    },
  ]
  return (
    <div className="overview-stack">
      <section className="metrics surface" aria-label="关键指标">
        {kpis.map((k) => (
          <div className="metric" key={k.label} data-metric={k.label}>
            <div className="metric-label">
              <k.icon size={17} strokeWidth={1.7} />
              {k.label}
            </div>
            <div className="metric-value">
              <strong>{formatNumber(k.value)}</strong>
              {k.value !== null && <span className={k.unit === '%' ? 'percent' : ''}>{k.unit}</span>}
            </div>
            <div className="metric-note">{k.note}</div>
          </div>
        ))}
      </section>
      <div className="analysis-grid">
        <Trend records={records} />
        <section className="surface ranking" aria-labelledby="ranking-title">
          <div className="panel-heading">
            <div>
              <h2 id="ranking-title">Agent 表现</h2>
              <p>按平均质量评分排序</p>
            </div>
            <Activity className="muted-icon" size={19} />
          </div>
          {ranking.length ? (
            <div className="rank-list">
              {ranking.map((r) => (
                <div className="rank-row" key={r.agent}>
                  <AgentMark name={r.agent} />
                  <div className="rank-identity">
                    <b title={r.agent}>{r.agent}</b>
                    <small>
                      {r.count} 个任务 · {r.passed} 项通过
                    </small>
                  </div>
                  <div className="rank-score">
                    <strong>{formatNumber(r.avgScore)}</strong>
                    <span className="score-track">
                      <i style={{ width: (r.avgScore ?? 0) + '%', background: agentColor(r.agent) }} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="暂无 Agent 表现" />
          )}
          <button className="compare-link" onClick={onCompare}>
            对比 Agent
            <ArrowRight size={16} />
          </button>
        </section>
      </div>
      <section className="surface recent" aria-labelledby="recent-title">
        <div className="table-heading">
          <h2 id="recent-title">最近评测</h2>
          <TextLink onClick={onRecords}>查看全部</TextLink>
        </div>
        {recent.length ? (
          <RecordTable records={recent} onOpen={onOpen} />
        ) : (
          <Empty
            title="当前来源暂无评测记录"
            action={
              <button type="button" className="quiet-button" onClick={onAdd}>
                添加记录
                <ArrowRight size={15} />
              </button>
            }
          />
        )}
      </section>
    </div>
  )
}
