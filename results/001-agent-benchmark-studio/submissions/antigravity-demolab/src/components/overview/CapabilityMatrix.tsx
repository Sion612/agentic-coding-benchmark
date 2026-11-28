import { CheckCircle2 } from 'lucide-react';
import type { MatrixRow } from '../../lib/analytics';
import { getAgentColor, type TaskType } from '../../types/benchmark';
import { AgentIndicator } from '../shared/AgentIndicator';

interface CapabilityMatrixProps {
  agents: string[];
  rows: MatrixRow[];
  onSelectCell: (agentName: string, taskType: TaskType) => void;
}

export function CapabilityMatrix({
  agents,
  rows,
  onSelectCell,
}: CapabilityMatrixProps) {
  if (agents.length === 0) {
    return (
      <section className="surface-card p-5 sm:p-6">
        <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
          任务场景适配矩阵
        </h2>
        <p className="mt-3 text-[14px] text-[var(--text-secondary)]">
          暂无可用评测数据，新增记录后将自动生成各 Agent 在不同工程场景中的对比矩阵。
        </p>
      </section>
    );
  }

  return (
    <section className="surface-card overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
            任务场景适配矩阵
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            按质量评分、通过率与干预次数动态推荐各场景首选 Agent · 点击任意单元格查看对应明细
          </p>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[13px] font-medium text-[var(--text-secondary)]">
              <th className="px-6 py-3">工程任务类型</th>
              {agents.map((agent) => (
                <th key={agent} className="px-4 py-3">
                  <AgentIndicator agentName={agent} bold />
                </th>
              ))}
              <th className="px-6 py-3">场景推荐</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {rows.map((row) => (
              <tr key={row.taskType} className="hover:bg-[var(--bg-canvas)]/60">
                <td className="px-6 py-3.5 text-[14px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                  {row.taskType}
                </td>
                {row.cells.map((cell) => {
                  if (cell.count === 0) {
                    return (
                      <td
                        key={cell.agentName}
                        className="px-4 py-3.5 text-[13px] text-[var(--text-muted)]"
                      >
                        暂无样本
                      </td>
                    );
                  }
                  const accent = getAgentColor(cell.agentName);
                  return (
                    <td key={cell.agentName} className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectCell(cell.agentName, cell.taskType)}
                        className={`focus-ring ui-transition w-full rounded-lg border px-3 py-2 text-left ${
                          cell.isRecommended
                            ? 'border-[var(--border-strong)] bg-[var(--accent-soft)]/55'
                            : 'border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                            {cell.avgScore} 分
                          </span>
                          <span
                            className="text-[13px] font-medium"
                            style={{ color: cell.isRecommended ? accent : 'var(--text-secondary)' }}
                          >
                            {cell.passRate}% 通过
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[13px] text-[var(--text-muted)] tabular-nums">
                          <span>{cell.avgDuration} 分钟</span>
                          <span>{cell.count} 条</span>
                        </div>
                      </button>
                    </td>
                  );
                })}
                <td className="px-6 py-3.5 whitespace-nowrap">
                  {row.recommendedAgent ? (
                    <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)]">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0"
                        style={{ color: getAgentColor(row.recommendedAgent) }}
                        aria-hidden="true"
                      />
                      <span>{row.recommendedAgent}</span>
                    </div>
                  ) : (
                    <span className="text-[13px] text-[var(--text-muted)]">待积累样本</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Matrix View */}
      <div className="divide-y divide-[var(--border-subtle)] md:hidden">
        {rows.map((row) => (
          <div key={row.taskType} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-semibold text-[var(--text-primary)]">
                {row.taskType}
              </span>
              {row.recommendedAgent && (
                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--text-primary)]">
                  <CheckCircle2
                    className="h-3.5 w-3.5"
                    style={{ color: getAgentColor(row.recommendedAgent) }}
                    aria-hidden="true"
                  />
                  <span>推荐 {row.recommendedAgent}</span>
                </span>
              )}
            </div>
            <div className="mt-3 space-y-2">
              {row.cells.map((cell) => (
                <button
                  key={cell.agentName}
                  type="button"
                  disabled={cell.count === 0}
                  onClick={() => onSelectCell(cell.agentName, cell.taskType)}
                  className={`focus-ring ui-transition flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[13px] ${
                    cell.isRecommended
                      ? 'border-[var(--border-strong)] bg-[var(--accent-soft)]/50'
                      : 'border-[var(--border-subtle)] bg-white'
                  } disabled:opacity-60`}
                >
                  <AgentIndicator agentName={cell.agentName} size="sm" bold={cell.isRecommended} />
                  {cell.count > 0 ? (
                    <span className="tabular-nums text-[var(--text-secondary)]">
                      <strong className="font-semibold text-[var(--text-primary)]">
                        {cell.avgScore} 分
                      </strong>{' '}
                      · {cell.passRate}% · {cell.count} 条
                    </span>
                  ) : (
                    <span className="text-[var(--text-muted)]">暂无样本</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
