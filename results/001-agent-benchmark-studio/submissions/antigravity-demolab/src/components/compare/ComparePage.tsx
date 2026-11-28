import { computeComparison } from '../../lib/analytics';
import {
  getAgentColor,
  type BenchmarkRecord,
  type TaskType,
} from '../../types/benchmark';
import { AgentIndicator } from '../shared/AgentIndicator';
import { StatusBadge } from '../shared/StatusBadge';
import { AgentSelectorBar } from './AgentSelectorBar';
import { ComparisonRadarChart } from './ComparisonRadarChart';
import { TaskTypeCompareChart } from './TaskTypeCompareChart';

interface ComparePageProps {
  records: BenchmarkRecord[];
  agents: string[];
  agentA: string;
  agentB: string;
  scope: TaskType | 'all';
  onChangeAgentA: (agent: string) => void;
  onChangeAgentB: (agent: string) => void;
  onSwap: () => void;
  onChangeScope: (scope: TaskType | 'all') => void;
  onSelectRecord: (record: BenchmarkRecord) => void;
}

export function ComparePage({
  records,
  agents,
  agentA,
  agentB,
  scope,
  onChangeAgentA,
  onChangeAgentB,
  onSwap,
  onChangeScope,
  onSelectRecord,
}: ComparePageProps) {
  if (agents.length === 0) {
    return (
      <div className="space-y-5">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
          双 Agent 对比分析
        </h1>
        <section className="surface-card p-8 text-center text-[14px] text-[var(--text-secondary)]">
          当前暂无评测记录，新增记录后即可选择两个 Agent 进行横向对比。
        </section>
      </div>
    );
  }

  const comparison = computeComparison(records, agentA, agentB, scope);

  const scopedRecords =
    scope === 'all' ? records : records.filter((r) => r.taskType === scope);
  const recordsA = scopedRecords.filter((r) => r.agentName === agentA);
  const recordsB = scopedRecords.filter((r) => r.agentName === agentB);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
          双 Agent 对比分析
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          选择任意两个 Agent，对比其在质量评分、交付速度与人工干预成本上的差异。
        </p>
      </div>

      <AgentSelectorBar
        agents={agents}
        agentA={agentA}
        agentB={agentB}
        scope={scope}
        onChangeAgentA={onChangeAgentA}
        onChangeAgentB={onChangeAgentB}
        onSwap={onSwap}
        onChangeScope={onChangeScope}
      />

      {/* Dynamic Verdict */}
      <section className="surface-card px-5 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
            {comparison.verdictTitle}
          </h2>
          <span className="text-[13px] text-[var(--text-muted)] tabular-nums">
            样本量：{agentA} ({comparison.summaryA.count} 条) vs {agentB} ({comparison.summaryB.count} 条)
          </span>
        </div>
        <p className="mt-1.5 text-[14px] leading-6 text-[var(--text-secondary)]">
          {comparison.verdictDetail}
        </p>
      </section>

      {/* Head-to-Head Metric Grid */}
      <section aria-label="核心指标对决" className="surface-card overflow-hidden">
        <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] sm:grid-cols-2 lg:grid-cols-5 lg:divide-y-0 lg:divide-x">
          {comparison.deltas.map((item) => {
            const deltaColor =
              item.winner === 'A'
                ? 'text-[#0F766E]'
                : item.winner === 'B'
                  ? 'text-[#B45309]'
                  : 'text-[var(--text-muted)]';

            return (
              <div key={item.key} className="p-4 sm:p-5">
                <div className="text-[13px] font-medium text-[var(--text-secondary)]">
                  {item.label}
                </div>
                <div className="mt-2.5 space-y-1.5 tabular-nums">
                  <div className="flex items-center justify-between gap-2 text-[14px]">
                    <span className="flex items-center gap-1.5 text-[var(--text-secondary)] truncate">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: getAgentColor(agentA) }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{agentA}</span>
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] shrink-0">
                      {item.formattedA}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[14px]">
                    <span className="flex items-center gap-1.5 text-[var(--text-secondary)] truncate">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: getAgentColor(agentB) }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{agentB}</span>
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] shrink-0">
                      {item.formattedB}
                    </span>
                  </div>
                </div>
                <div className="mt-3 border-t border-[var(--border-subtle)] pt-2 text-[13px] tabular-nums">
                  <span className="text-[var(--text-muted)]">A 相对 B：</span>
                  <span className={`font-semibold ${deltaColor}`}>
                    {item.deltaText}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Visual Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ComparisonRadarChart
            agentA={agentA}
            agentB={agentB}
            axes={comparison.radarAxes}
          />
        </div>
        <div className="lg:col-span-6">
          <TaskTypeCompareChart
            agentA={agentA}
            agentB={agentB}
            rows={comparison.taskBreakdown}
          />
        </div>
      </div>

      {/* Side-by-side Sample Lists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[
          { name: agentA, list: recordsA },
          { name: agentB, list: recordsB },
        ].map((side, idx) => (
          <section key={`${side.name}-${idx}`} className="surface-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <AgentIndicator agentName={side.name} bold />
              <span className="text-[13px] text-[var(--text-muted)] tabular-nums">
                {side.list.length} 条记录
              </span>
            </div>
            {side.list.length === 0 ? (
              <div className="p-6 text-[14px] text-[var(--text-secondary)]">
                当前范围内暂无 {side.name} 的任务记录。
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {side.list.map((record) => (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => onSelectRecord(record)}
                    className="focus-ring ui-transition flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-[var(--bg-canvas)]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                        {record.title}
                      </div>
                      <div className="mt-0.5 text-[13px] text-[var(--text-muted)] tabular-nums">
                        {record.taskType} · {record.durationMinutes} 分钟 · 干预 {record.interventions} 次
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                      <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {record.qualityScore} 分
                      </span>
                      <StatusBadge status={record.status} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
