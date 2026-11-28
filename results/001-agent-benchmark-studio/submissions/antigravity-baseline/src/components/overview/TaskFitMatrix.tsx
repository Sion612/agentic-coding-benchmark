import { Award } from 'lucide-react';
import { getAgentTheme } from '../../lib/agentTheme';
import type { TaskFitRow } from '../../lib/analytics';
import type { TaskType } from '../../types/benchmark';
import { AgentBadge } from '../common/Badges';

interface TaskFitMatrixProps {
  agents: string[];
  rows: TaskFitRow[];
  onSelectCell: (agent: string, taskType: TaskType) => void;
}

export function TaskFitMatrix({
  agents,
  rows,
  onSelectCell,
}: TaskFitMatrixProps) {
  return (
    <section
      aria-label="分场景工程能力适配矩阵"
      className="studio-card rounded-xl p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#141619]">
            任务类型 × Agent 适配矩阵
          </h2>
          <p className="mt-0.5 text-xs text-[#525866]">
            结合质量分（45%）、一次通过率（30%）、交付速度（15%）与自主程度（10%）动态推荐最优 Agent；点击任意单元格可穿透查看对应任务记录
          </p>
        </div>
      </div>

      {/* Desktop Matrix Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E4E4DF] bg-[#F8F8F5]">
              <th className="py-2.5 px-3 text-xs font-semibold text-[#525866] w-36">
                工程任务类型
              </th>
              {agents.map((agent) => (
                <th
                  key={agent}
                  className="py-2.5 px-3 text-xs font-semibold text-[#141619]"
                >
                  <AgentBadge agent={agent} />
                </th>
              ))}
              <th className="py-2.5 px-3 text-xs font-semibold text-[#525866] w-40">
                当前综合推荐
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4DF]">
            {rows.map((row) => (
              <tr key={row.taskType} className="hover:bg-[#FAFAF8]">
                <td className="py-3 px-3 text-xs font-semibold text-[#141619] whitespace-nowrap">
                  {row.taskType}
                </td>
                {agents.map((agent) => {
                  const cell = row.cells[agent];
                  const isLeader = row.recommendedAgent === agent;
                  const theme = getAgentTheme(agent);

                  if (!cell || cell.count === 0) {
                    return (
                      <td key={agent} className="py-2.5 px-3">
                        <div className="rounded-lg border border-dashed border-[#E4E4DF] bg-[#FAFAF8] px-3 py-2 text-xs text-[#848C9A]">
                          暂无样本
                        </div>
                      </td>
                    );
                  }

                  return (
                    <td key={agent} className="py-2 px-2">
                      <button
                        type="button"
                        onClick={() => onSelectCell(agent, row.taskType)}
                        className="studio-focus w-full rounded-lg border p-2.5 text-left transition hover:border-[#B4B6AD]"
                        style={{
                          backgroundColor: isLeader ? theme.tint : '#FFFFFF',
                          borderColor: isLeader ? theme.border : '#E4E4DF',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="tabular-nums text-sm font-semibold text-[#141619]">
                            {cell.avgQuality} 分
                          </span>
                          <span className="tabular-nums font-mono text-[11px] text-[#525866]">
                            {cell.count} 条
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#525866] tabular-nums">
                          <span>通过 {cell.passRate}%</span>
                          <span>{cell.avgDuration} 分钟</span>
                        </div>
                      </button>
                    </td>
                  );
                })}
                <td className="py-3 px-3">
                  {row.recommendedAgent ? (
                    <div className="inline-flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-[#141619] shrink-0" />
                      <AgentBadge agent={row.recommendedAgent} size="xs" />
                    </div>
                  ) : (
                    <span className="text-xs text-[#848C9A]">样本不足</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Matrix Cards */}
      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <div
            key={row.taskType}
            className="rounded-lg border border-[#E4E4DF] bg-[#FAFAF8] p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#141619]">
                {row.taskType}
              </span>
              {row.recommendedAgent ? (
                <div className="inline-flex items-center gap-1 text-[11px] text-[#525866]">
                  <span>推荐:</span>
                  <AgentBadge agent={row.recommendedAgent} size="xs" />
                </div>
              ) : (
                <span className="text-[11px] text-[#848C9A]">暂无推荐</span>
              )}
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {agents.map((agent) => {
                const cell = row.cells[agent];
                const isLeader = row.recommendedAgent === agent;
                const theme = getAgentTheme(agent);

                if (!cell || cell.count === 0) {
                  return (
                    <div
                      key={agent}
                      className="flex items-center justify-between rounded-md border border-dashed border-[#E4E4DF] bg-white px-2.5 py-1.5 text-xs text-[#848C9A]"
                    >
                      <span>{agent}</span>
                      <span>暂无样本</span>
                    </div>
                  );
                }

                return (
                  <button
                    key={agent}
                    type="button"
                    onClick={() => onSelectCell(agent, row.taskType)}
                    className="flex items-center justify-between rounded-md border px-2.5 py-2 text-left"
                    style={{
                      backgroundColor: isLeader ? theme.tint : '#FFFFFF',
                      borderColor: isLeader ? theme.border : '#E4E4DF',
                    }}
                  >
                    <div>
                      <div className="text-xs font-medium text-[#141619]">
                        {agent}
                      </div>
                      <div className="tabular-nums text-[11px] text-[#525866]">
                        通过 {cell.passRate}% · {cell.avgDuration} 分钟
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-xs font-semibold text-[#141619]">
                        {cell.avgQuality} 分
                      </div>
                      <div className="font-mono text-[10px] text-[#848C9A]">
                        {cell.count} 条
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
