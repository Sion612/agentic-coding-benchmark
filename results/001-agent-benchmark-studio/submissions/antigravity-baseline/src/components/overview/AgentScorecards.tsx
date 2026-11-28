import { ArrowRight } from 'lucide-react';
import { getAgentTheme } from '../../lib/agentTheme';
import type { AgentStat } from '../../lib/analytics';
import { AgentBadge, TaskTypeTag } from '../common/Badges';

interface AgentScorecardsProps {
  stats: AgentStat[];
  onCompareWith: (agent: string) => void;
  onFilterAgent: (agent: string) => void;
}

export function AgentScorecards({
  stats,
  onCompareWith,
  onFilterAgent,
}: AgentScorecardsProps) {
  if (stats.length === 0) return null;

  return (
    <section aria-label="Agent 工程表现概览">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#141619]">
            Agent 综合工程能力总览
          </h2>
          <p className="text-xs text-[#525866]">
            基于全部已记录任务的通过率、质量分、耗时与干预次数实时聚合
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {stats.map((item) => {
          const theme = getAgentTheme(item.agent);
          const total = Math.max(item.taskCount, 1);
          const passPct = (item.passedCount / total) * 100;
          const revisedPct = (item.revisedCount / total) * 100;
          const failedPct = (item.failedCount / total) * 100;

          return (
            <div
              key={item.agent}
              className="studio-card flex flex-col justify-between rounded-xl p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <AgentBadge agent={item.agent} />
                    <div className="mt-1.5 truncate font-mono text-[11px] text-[#848C9A]">
                      {item.modelsUsed.join(' · ') || '未指定模型'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFilterAgent(item.agent)}
                    className="studio-focus tabular-nums rounded-md border border-[#E4E4DF] bg-[#F8F8F5] px-2 py-1 font-mono text-xs font-medium text-[#3D434E] hover:bg-[#F0F0EB]"
                  >
                    {item.taskCount} 项任务
                  </button>
                </div>

                {/* Quality Score Bar */}
                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-[#525866]">平均质量评分</span>
                    <span className="tabular-nums font-semibold text-[#141619]">
                      {item.avgQuality}{' '}
                      <span className="font-normal text-[#848C9A]">/ 100</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F0F0EB]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, item.avgQuality)}%`,
                        backgroundColor: theme.accent,
                      }}
                    />
                  </div>
                </div>

                {/* 3 Key Telemetry Metrics */}
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] p-2.5">
                  <div>
                    <div className="text-[11px] text-[#525866]">一次通过</div>
                    <div className="mt-0.5 tabular-nums text-sm font-semibold text-[#141619]">
                      {item.passRate}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#525866]">平均耗时</div>
                    <div className="mt-0.5 tabular-nums text-sm font-semibold text-[#141619]">
                      {item.avgDuration} 分
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#525866]">人工干预</div>
                    <div className="mt-0.5 tabular-nums text-sm font-semibold text-[#141619]">
                      {item.avgInterventions} 次
                    </div>
                  </div>
                </div>

                {/* Stacked Outcome Bar */}
                <div className="mt-3.5">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-[#525866] tabular-nums">
                    <span>验收分布</span>
                    <span>
                      通过 {item.passedCount} · 改后 {item.revisedCount} · 未过{' '}
                      {item.failedCount}
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 100 6"
                    preserveAspectRatio="none"
                    className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0F0EB]"
                    aria-label={`${item.agent} 验收分布`}
                  >
                    <rect x="0" y="0" width={passPct} height="6" fill="#157347" />
                    <rect
                      x={passPct}
                      y="0"
                      width={revisedPct}
                      height="6"
                      fill="#D99B26"
                    />
                    <rect
                      x={passPct + revisedPct}
                      y="0"
                      width={failedPct}
                      height="6"
                      fill="#B42318"
                    />
                  </svg>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E4E4DF] pt-3">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="text-[11px] text-[#848C9A]">优势场景:</span>
                  {item.strongestTaskTypes.length > 0 ? (
                    item.strongestTaskTypes.map((t) => (
                      <TaskTypeTag key={t} taskType={t} />
                    ))
                  ) : (
                    <span className="text-[11px] text-[#848C9A]">暂无</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onCompareWith(item.agent)}
                  className="studio-focus inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#2554C7] hover:underline"
                >
                  对比
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
