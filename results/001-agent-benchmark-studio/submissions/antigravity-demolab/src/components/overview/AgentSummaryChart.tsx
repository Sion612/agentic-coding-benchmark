import { useState } from 'react';
import { getAgentMetricValue, type AgentSummary } from '../../lib/analytics';
import { getAgentColor, type AgentMetricKey } from '../../types/benchmark';

interface AgentSummaryChartProps {
  summaries: AgentSummary[];
}

const METRIC_OPTIONS: {
  key: AgentMetricKey;
  label: string;
  unit: string;
  maxDomain?: number;
  hint: string;
}[] = [
  { key: 'avgScore', label: '质量评分', unit: '分', maxDomain: 100, hint: '越高越好' },
  { key: 'passRate', label: '通过率', unit: '%', maxDomain: 100, hint: '越高越好' },
  { key: 'avgDuration', label: '平均耗时', unit: '分钟', hint: '越短越快' },
  { key: 'avgInterventions', label: '人工干预', unit: '次', hint: '越少越自主' },
];

export function AgentSummaryChart({ summaries }: AgentSummaryChartProps) {
  const [selectedMetric, setSelectedMetric] = useState<AgentMetricKey>('avgScore');
  const activeOption =
    METRIC_OPTIONS.find((m) => m.key === selectedMetric) ?? METRIC_OPTIONS[0];

  const maxValue =
    activeOption.maxDomain ??
    Math.max(
      1,
      ...summaries.map((s) => getAgentMetricValue(s, selectedMetric) * 1.15),
    );

  return (
    <section className="surface-card flex flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
              Agent 综合指标排行
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              按当前记录实时聚合 · {activeOption.hint}
            </p>
          </div>
        </div>

        {/* Connected Segmented Control */}
        <div
          className="mt-4 inline-flex w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
          role="tablist"
          aria-label="排行指标切换"
        >
          {METRIC_OPTIONS.map((opt) => {
            const isActive = opt.key === selectedMetric;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedMetric(opt.key)}
                className={`focus-ring ui-transition flex-1 rounded-md px-2 py-1.5 text-[13px] font-medium whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[var(--text-primary)] shadow-xs font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {summaries.length === 0 ? (
          <p className="mt-6 text-[14px] text-[var(--text-secondary)]">
            暂无可统计的 Agent 记录。
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {summaries.map((summary) => {
              const value = getAgentMetricValue(summary, selectedMetric);
              const pct = Math.min(100, Math.max(4, (value / maxValue) * 100));
              const color = getAgentColor(summary.agentName);

              return (
                <div key={summary.agentName} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-[14px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {summary.agentName}
                      </span>
                      <span className="text-[13px] text-[var(--text-muted)] tabular-nums">
                        ({summary.count} 条)
                      </span>
                    </div>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                      {value} {activeOption.unit}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full ui-transition"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[13px] text-[var(--text-muted)] tabular-nums">
                    <span>
                      擅长：{summary.strongestTaskType ?? '待分析'}
                    </span>
                    <span>
                      零干预通过率 {summary.zeroInterventionPassRate}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
