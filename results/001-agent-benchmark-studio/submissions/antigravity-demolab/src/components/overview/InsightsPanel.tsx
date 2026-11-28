import { ArrowRight } from 'lucide-react';
import type { DynamicInsight } from '../../lib/analytics';
import { getAgentColor, type TaskType } from '../../types/benchmark';

interface InsightsPanelProps {
  insights: DynamicInsight[];
  onFilterByCell: (agentName: string, taskType: TaskType) => void;
  onGoToCompare: () => void;
}

export function InsightsPanel({
  insights,
  onFilterByCell,
  onGoToCompare,
}: InsightsPanelProps) {
  return (
    <section className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
            工程选型建议
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            依据当前所有评测记录动态生成的场景分工结论
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToCompare}
          className="focus-ring ui-transition inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-canvas)]"
        >
          <span>进入双 Agent 对比</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {insights.length === 0 ? (
        <div className="p-6 text-[14px] text-[var(--text-secondary)]">
          当前暂无足够记录生成选型建议，请先新增评测记录。
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
          {insights.map((item) => {
            const color = getAgentColor(item.recommendedAgent);
            return (
              <div key={item.taskType} className="flex flex-col justify-between p-5">
                <div>
                  <div className="text-[13px] font-medium text-[var(--text-secondary)]">
                    {item.taskType}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span className="text-[16px] font-semibold text-[var(--text-primary)]">
                      {item.recommendedAgent}
                    </span>
                  </div>
                  <p className="mt-2.5 text-[13px] leading-5 text-[var(--text-secondary)]">
                    {item.rationale}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onFilterByCell(item.recommendedAgent, item.taskType)}
                  className="focus-ring ui-transition mt-4 self-start text-[13px] font-medium text-[var(--accent-primary)] hover:underline"
                >
                  查看 {item.sampleCount} 条样本 →
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
