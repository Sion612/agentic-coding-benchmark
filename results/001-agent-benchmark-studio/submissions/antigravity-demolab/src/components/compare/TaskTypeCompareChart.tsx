import { useState } from 'react';
import type { TaskTypeComparisonRow } from '../../lib/analytics';
import { getAgentColor, type AgentMetricKey } from '../../types/benchmark';

interface TaskTypeCompareChartProps {
  agentA: string;
  agentB: string;
  rows: TaskTypeComparisonRow[];
}

const METRICS: {
  key: AgentMetricKey;
  label: string;
  unit: string;
  fixedMax?: number;
}[] = [
  { key: 'avgScore', label: '质量评分', unit: '分', fixedMax: 100 },
  { key: 'passRate', label: '通过率', unit: '%', fixedMax: 100 },
  { key: 'avgDuration', label: '平均耗时', unit: '分钟' },
  { key: 'avgInterventions', label: '人工干预', unit: '次' },
];

function getPair(
  row: TaskTypeComparisonRow,
  metric: AgentMetricKey,
): [number | null, number | null] {
  switch (metric) {
    case 'avgScore':
      return [row.avgScoreA, row.avgScoreB];
    case 'passRate':
      return [row.passRateA, row.passRateB];
    case 'avgDuration':
      return [row.avgDurationA, row.avgDurationB];
    case 'avgInterventions':
      return [row.avgInterventionsA, row.avgInterventionsB];
  }
}

export function TaskTypeCompareChart({
  agentA,
  agentB,
  rows,
}: TaskTypeCompareChartProps) {
  const [metric, setMetric] = useState<AgentMetricKey>('avgScore');
  const activeMeta = METRICS.find((m) => m.key === metric) ?? METRICS[0];

  const colorA = getAgentColor(agentA);
  const colorB = getAgentColor(agentB);

  const allValues = rows
    .flatMap((r) => getPair(r, metric))
    .filter((v): v is number => v !== null);

  const maxVal =
    activeMeta.fixedMax ?? Math.max(1, ...allValues.map((v) => v * 1.15));

  return (
    <section className="surface-card flex flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
              分任务类型对比
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              逐类观察两个 Agent 在不同工程场景中的强弱分化
            </p>
          </div>
        </div>

        <div
          className="mt-4 inline-flex w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
          role="tablist"
          aria-label="分任务对比指标切换"
        >
          {METRICS.map((opt) => {
            const active = opt.key === metric;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMetric(opt.key)}
                className={`focus-ring ui-transition flex-1 rounded-md px-2 py-1.5 text-[13px] font-medium whitespace-nowrap ${
                  active
                    ? 'bg-white text-[var(--text-primary)] shadow-xs font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="mt-5 space-y-4">
          {rows.map((row) => {
            const [valA, valB] = getPair(row, metric);
            const pctA =
              valA !== null ? Math.min(100, Math.max(4, (valA / maxVal) * 100)) : 0;
            const pctB =
              valB !== null ? Math.min(100, Math.max(4, (valB / maxVal) * 100)) : 0;

            return (
              <div key={row.taskType} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {row.taskType}
                  </span>
                  <span className="text-[var(--text-muted)] tabular-nums">
                    样本 {row.countA} vs {row.countB}
                  </span>
                </div>

                {/* Agent A Bar */}
                <div className="flex items-center gap-2.5 text-[13px]">
                  <span className="w-24 truncate text-[var(--text-secondary)]">
                    {agentA}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    {valA !== null && (
                      <div
                        className="h-full rounded-full ui-transition"
                        style={{ width: `${pctA}%`, backgroundColor: colorA }}
                      />
                    )}
                  </div>
                  <span className="w-16 text-right font-medium text-[var(--text-primary)] tabular-nums">
                    {valA !== null ? `${valA} ${activeMeta.unit}` : '暂无样本'}
                  </span>
                </div>

                {/* Agent B Bar */}
                <div className="flex items-center gap-2.5 text-[13px]">
                  <span className="w-24 truncate text-[var(--text-secondary)]">
                    {agentB}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    {valB !== null && (
                      <div
                        className="h-full rounded-full ui-transition"
                        style={{ width: `${pctB}%`, backgroundColor: colorB }}
                      />
                    )}
                  </div>
                  <span className="w-16 text-right font-medium text-[var(--text-primary)] tabular-nums">
                    {valB !== null ? `${valB} ${activeMeta.unit}` : '暂无样本'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
