import { useMemo } from 'react'
import { ArrowRight, ChevronRight, CircleCheck, ClipboardList, Clock3, Hand, Inbox } from 'lucide-react'
import { summarize, type BenchmarkRecord } from '../data'
import { AgentMark, agentColor, formatNumber, SourceTag, StatusBadge } from '../components/ui'
import { TrendChart } from '../components/TrendChart'

function MetricStrip({ records }: { records: BenchmarkRecord[] }) {
  const stats = useMemo(() => summarize(records), [records])
  const simulated = records.filter(record => record.isSample).length
  let minDuration = Infinity
  let maxDuration = 0
  let totalInterventions = 0
  for (const record of records) {
    minDuration = Math.min(minDuration, record.duration)
    maxDuration = Math.max(maxDuration, record.duration)
    totalInterventions += record.interventions
  }
  const metrics = [
    { title: '评测任务', Icon: ClipboardList, value: stats.count, digits: 0, unit: '个', detail: `${stats.count - simulated} 条个人记录 · ${simulated} 条模拟` },
    { title: '验收通过率', Icon: CircleCheck, value: stats.passRate, digits: 1, unit: '%', detail: `${stats.passed} / ${stats.reviewed} 个已验收任务通过` },
    { title: '平均耗时', Icon: Clock3, value: stats.avgDuration, digits: 1, unit: '分钟', detail: records.length ? `单次 ${formatNumber(minDuration)} – ${formatNumber(maxDuration)} 分钟` : '尚无耗时记录' },
    { title: '平均人工干预', Icon: Hand, value: stats.avgInterventions, digits: 1, unit: '次', detail: `共记录 ${formatNumber(totalInterventions, 0)} 次人工干预` },
  ]
  return <section className="metric-strip panel" aria-label="评测关键指标">
    {metrics.map(({ title, Icon, value, digits, unit, detail }) => <div className="metric" key={title}>
      <h2><Icon size={16} strokeWidth={1.7} aria-hidden="true" />{title}</h2>
      <p className="metric-value" data-metric={title}>{formatNumber(value, digits)}{value !== null && <span className={unit === '%' ? 'percent-unit' : ''}>{unit}</span>}</p>
      <p className="metric-detail">{detail}</p>
    </div>)}
  </section>
}

function Rankings({ records }: { records: BenchmarkRecord[] }) {
  const ranking = useMemo(() => {
    const groups = new Map<string, BenchmarkRecord[]>()
    for (const record of records) {
      const current = groups.get(record.agent)
      if (current) current.push(record)
      else groups.set(record.agent, [record])
    }
    return Array.from(groups, ([agent, group]) => ({ agent, count: group.length, score: summarize(group).avgScore! }))
      .sort((a, b) => b.score - a.score || b.count - a.count || a.agent.localeCompare(b.agent))
  }, [records])

  return <section className="rank-panel panel" aria-labelledby="rank-title">
    <div className="panel-title-row"><h2 id="rank-title">Agent 表现</h2><a className="text-link" href="#/compare">去对比 <ArrowRight size={15} /></a></div>
    <p className="panel-description">按平均质量评分排序</p>
    {ranking.length ? <ol className="rankings" aria-label="Agent 平均质量评分排名">
      {ranking.map(({ agent, score, count }, index) => <li key={agent}>
        <span className="rank-number">{String(index + 1).padStart(2, '0')}</span>
        <AgentMark name={agent} size={35} />
        <div className="rank-info"><div className="rank-line"><strong>{agent}</strong><b>{formatNumber(score)}</b></div>
          <small>{count} 条评测</small>
          <div className="rank-track" aria-hidden="true"><i style={{ width: score + '%', background: agentColor(agent) }} /></div>
        </div>
      </li>)}
    </ol> : <div className="panel-empty"><Inbox size={24} /><p>暂无可排名的 Agent</p></div>}
  </section>
}

function RecentRecords({ records, onOpen }: { records: BenchmarkRecord[]; onOpen: (record: BenchmarkRecord) => void }) {
  const recent = useMemo(() => [...records].reverse().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5), [records])
  const allSample = recent.length > 0 && recent.every(record => record.isSample)

  return <section className="recent-panel panel" aria-labelledby="recent-title">
    <div className="panel-title-row recent-title"><div><h2 id="recent-title">最近评测</h2>{allSample && <SourceTag sample />}</div>
      <a className="text-link" href="#/records">查看全部 <ArrowRight size={15} /></a>
    </div>
    {recent.length ? <table className="recent-table"><thead><tr><th scope="col">任务名称</th><th scope="col" className="recent-date">评测日期</th>
      <th scope="col" className="recent-agent">Agent</th><th scope="col" className="recent-type">任务类型</th><th scope="col">验收状态</th><th scope="col" className="recent-score">质量分</th><th scope="col" className="recent-arrow"><span className="sr-only">详情</span></th></tr></thead>
      <tbody>{recent.map(record => <tr key={record.id} onClick={() => onOpen(record)}>
        <td className="recent-name"><button type="button" className="record-title-link" onClick={event => { event.stopPropagation(); onOpen(record) }}>{record.title}</button>
          <div className="recent-meta"><span>{record.id}</span>{!allSample && <SourceTag sample={record.isSample} />}
            <span className="mobile-agent-name">{record.agent}</span></div></td>
        <td className="recent-date mono">{record.date}</td>
        <td className="recent-agent"><span className="agent-label"><AgentMark name={record.agent} size={25} />{record.agent}</span></td>
        <td className="recent-type">{record.type}</td><td><StatusBadge status={record.status} /></td>
        <td className="recent-score"><b>{formatNumber(record.score)}</b></td><td className="recent-arrow"><ChevronRight size={15} aria-hidden="true" /></td>
      </tr>)}</tbody>
    </table> : <div className="panel-empty"><Inbox size={26} /><p>当前时段暂无评测记录</p></div>}
  </section>
}

export function Overview({ records, onOpen }: { records: BenchmarkRecord[]; onOpen: (record: BenchmarkRecord) => void }) {
  return <div className="overview">
    <MetricStrip records={records} />
    <div className="analytics-row"><TrendChart records={records} /><Rankings records={records} /></div>
    <RecentRecords records={records} onOpen={onOpen} />
  </div>
}
