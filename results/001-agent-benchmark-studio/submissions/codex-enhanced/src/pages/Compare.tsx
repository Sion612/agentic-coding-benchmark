import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowLeftRight, ChartNoAxesColumn, ChevronDown } from 'lucide-react';
import { summarize, TASK_TYPES, type BenchmarkRecord, type TaskType } from '../data';
import { agentColor, DEFAULT_AGENTS, formatNumber } from '../components/ui';
import '../compare.css';

const ALL_TYPES = '全部类型';
type Scope = TaskType | typeof ALL_TYPES;
type Summary = ReturnType<typeof compareStats>;
type Metric = {
  key: 'avgScore' | 'passRate' | 'avgDuration' | 'avgInterventions';
  label: string;
  unit: string;
  direction: '越高越好' | '越低越好';
  fixedMaximum?: number;
};

const METRICS: readonly Metric[] = [
  { key: 'avgScore', label: '平均质量分', unit: '分', direction: '越高越好', fixedMaximum: 100 },
  { key: 'passRate', label: '验收通过率', unit: '%', direction: '越高越好', fixedMaximum: 100 },
  { key: 'avgDuration', label: '平均耗时', unit: '分钟', direction: '越低越好' },
  { key: 'avgInterventions', label: '平均人工干预', unit: '次', direction: '越低越好' },
];

function compareStats(records: BenchmarkRecord[]) {
  return { ...summarize(records), samples: records.filter(record => record.isSample).length };
}

function getAgentSummary(records: BenchmarkRecord[], name: string) {
  const own: BenchmarkRecord[] = [];
  const groups = new Map<TaskType, BenchmarkRecord[]>();
  for (const record of records) {
    if (record.agent !== name) continue;
    own.push(record);
    const group = groups.get(record.type);
    if (group) group.push(record);
    else groups.set(record.type, [record]);
  }
  return {
    name,
    color: agentColor(name),
    total: compareStats(own),
    byType: new Map(TASK_TYPES.map(type => [type, compareStats(groups.get(type) ?? [])] as const)),
  };
}

type AgentSummary = ReturnType<typeof getAgentSummary>;
type Series = { agent: AgentSummary; stats: Summary };

function agentStyle(color: string): CSSProperties {
  return { '--compare-agent': color } as CSSProperties;
}

function AgentPicker({ label, value, options, onSelect }: {
  label: string;
  value: string;
  options: string[];
  onSelect: (value: string) => void;
}) {
  return (
    <label className="compare-picker">
      <span>{label}</span>
      <span className="compare-select compare-select-agent">
        <i className="compare-dot" style={agentStyle(agentColor(value))} aria-hidden="true" />
        <select aria-label={label} value={value} onChange={event => onSelect(event.currentTarget.value)}>
          {options.map(name => <option key={name}>{name}</option>)}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </span>
    </label>
  );
}

function ScoreCard({ agent, stats }: Series) {
  return (
    <article className="compare-score-card" style={agentStyle(agent.color)} aria-label={agent.name + '平均质量分'}>
      <h2><span>{agent.name}</span> 平均质量分</h2>
      <div className="compare-score-detail">
        <p className="compare-big-score">
          {formatNumber(stats.avgScore, 1)}<small> / 100</small>
        </p>
        <span className="compare-sample">
          {stats.count} 条评测
          {stats.samples > 0 && (stats.samples === stats.count ? ' · 模拟数据' : ' · 含 ' + stats.samples + ' 条模拟')}
        </span>
      </div>
    </article>
  );
}

function MetricGroup({ metric, pair }: { metric: Metric; pair: Series[] }) {
  const maximum = metric.fixedMaximum ?? (Math.max(...pair.map(({ stats }) => stats[metric.key] ?? 0)) || 1);
  return (
    <div className="compare-metric">
      <div className="compare-metric-title">
        <strong>{metric.label}</strong>
        <small>{metric.direction}</small>
      </div>
      <div className="compare-bar-pair">
        {pair.map(({ agent, stats }, index) => {
          const value = stats[metric.key];
          return (
            <div className="compare-bar-row" key={agent.name} style={agentStyle(agent.color)}>
              <span className="compare-series-id" aria-hidden="true">{index === 0 ? 'A' : 'B'}</span>
              <span className="compare-bar-track" aria-hidden="true">
                {value !== null && <i style={{ width: (value / maximum) * 100 + '%' }} />}
              </span>
              <span className="compare-bar-value">
                <span className="sr-only">{agent.name} {metric.label}，</span>
                {value === null
                  ? <span aria-label="暂无可计算的数据">—</span>
                  : <>{value >= 1e6 ? value.toExponential(1) : formatNumber(value, 1)}<small>{metric.unit}</small></>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MetricsPanel({ pair }: { pair: Series[] }) {
  const hasSamples = pair.some(({ stats }) => stats.count > 0);
  return (
    <section className="compare-metrics-panel" aria-labelledby="compare-metrics-title">
      <div className="compare-chart-heading">
        <h2 id="compare-metrics-title">关键指标对比</h2>
        <div className="compare-legend">
          {pair.map(({ agent }, index) => (
            <span className="compare-legend-item" key={agent.name} style={agentStyle(agent.color)}>
              <i className="compare-dot" aria-hidden="true" /><span>{index === 0 ? 'A' : 'B'} · {agent.name}</span>
            </span>
          ))}
        </div>
      </div>
      {hasSamples ? (
        <>
          <div className="compare-metric-list">
            {METRICS.map(metric => <MetricGroup key={metric.key} metric={metric} pair={pair} />)}
          </div>
          <div className="compare-reviewed">
            <span>通过数 / 已验收数</span>
            {pair.map(({ agent, stats }) => (
              <span key={agent.name} style={agentStyle(agent.color)}>
                <i className="compare-dot" aria-hidden="true" />
                <span className="sr-only">{agent.name} </span>{stats.passed} / {stats.reviewed}
              </span>
            ))}
          </div>
          <p className="compare-scale-note">质量分与通过率满格为 100，耗时与干预满格取两者较大值。</p>
        </>
      ) : (
        <div className="compare-chart-empty">
          <ChartNoAxesColumn size={24} strokeWidth={1.5} aria-hidden="true" />
          <strong>当前范围暂无评测记录</strong>
          <p>可切换 Agent、调整任务类型，或添加一条评测。</p>
        </div>
      )}
    </section>
  );
}

function TypeBreakdown({ agents, scope }: { agents: AgentSummary[]; scope: Scope }) {
  return (
    <section className="panel compare-types-panel" aria-labelledby="compare-types-title">
      <header>
        <h2 id="compare-types-title">按任务类型分解</h2>
        <p>各类型的平均质量分与评测数量</p>
      </header>
      <table className="compare-types-table">
        <caption className="sr-only">五类工程任务的平均质量分与样本数</caption>
        <thead>
          <tr>
            <th scope="col">任务类型</th>
            {agents.map(agent => <th key={agent.name} scope="col"><span>{agent.name}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {TASK_TYPES.map(type => (
            <tr key={type} className={scope === type ? 'compare-current-type' : undefined}>
              <th scope="row">{type}</th>
              {agents.map(agent => {
                const stats = agent.byType.get(type);
                return (
                  <td key={agent.name} style={agentStyle(agent.color)}>
                    <span className={'compare-type-score' + (stats?.count ? '' : ' compare-type-empty')}>
                      {formatNumber(stats?.avgScore ?? null, 1)}
                    </span>
                    <small>{stats?.count ?? 0} 条</small>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function Compare({ records }: { records: BenchmarkRecord[] }) {
  const [choices, setChoices] = useState<[string, string]>(['Codex', 'Claude Code']);
  const [scope, setScope] = useState<Scope>(ALL_TYPES);
  const names = useMemo(() => Array.from(new Set([...DEFAULT_AGENTS, ...records.map(record => record.agent)])), [records]);
  const agentA = names.includes(choices[0]) ? choices[0] : names.find(name => name !== choices[1])!;
  const agentB = names.includes(choices[1]) && choices[1] !== agentA ? choices[1] : names.find(name => name !== agentA)!;
  const a = useMemo(() => getAgentSummary(records, agentA), [records, agentA]);
  const b = useMemo(() => getAgentSummary(records, agentB), [records, agentB]);
  const agents = [a, b];
  const pair = agents.map(agent => ({
    agent,
    stats: scope === ALL_TYPES ? agent.total : agent.byType.get(scope)!,
  }));

  return (
    <div className="comparison-page">
      <div className="compare-toolbar" role="group" aria-label="对比范围">
        <AgentPicker label="Agent A" value={agentA} options={names}
          onSelect={name => setChoices(name === agentB ? [agentB, agentA] : [name, agentB])} />
        <button type="button" className="compare-swap" title="交换两个 Agent" aria-label="交换两个 Agent"
          onClick={() => setChoices([agentB, agentA])}>
          <ArrowLeftRight size={15} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <AgentPicker label="Agent B" value={agentB} options={names}
          onSelect={name => setChoices(name === agentA ? [agentB, agentA] : [agentA, name])} />
        <label className="compare-picker compare-scope">
          <span>任务类型</span>
          <span className="compare-select">
            <select aria-label="对比任务类型" value={scope} onChange={event => setScope(event.currentTarget.value as Scope)}>
              <option>{ALL_TYPES}</option>
              {TASK_TYPES.map(type => <option key={type}>{type}</option>)}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </span>
        </label>
      </div>
      <div className="compare-layout">
        <div className="compare-summary">
          <div className="compare-score-cards">
            {pair.map(series => <ScoreCard key={series.agent.name} {...series} />)}
          </div>
          <MetricsPanel pair={pair} />
        </div>
        <TypeBreakdown agents={agents} scope={scope} />
      </div>
    </div>
  );
}
