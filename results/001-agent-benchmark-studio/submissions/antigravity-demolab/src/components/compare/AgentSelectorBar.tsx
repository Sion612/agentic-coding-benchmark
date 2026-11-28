import { ArrowLeftRight } from 'lucide-react';
import { TASK_TYPES, getAgentColor, type TaskType } from '../../types/benchmark';

interface AgentSelectorBarProps {
  agents: string[];
  agentA: string;
  agentB: string;
  scope: TaskType | 'all';
  onChangeAgentA: (agent: string) => void;
  onChangeAgentB: (agent: string) => void;
  onSwap: () => void;
  onChangeScope: (scope: TaskType | 'all') => void;
}

export function AgentSelectorBar({
  agents,
  agentA,
  agentB,
  scope,
  onChangeAgentA,
  onChangeAgentB,
  onSwap,
  onChangeScope,
}: AgentSelectorBarProps) {
  return (
    <section className="surface-card p-4 sm:p-5" aria-label="对比对象与范围选择">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <label
            htmlFor="compare-agent-a"
            className="flex items-center gap-2 text-[13px] font-medium text-[var(--text-secondary)]"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: getAgentColor(agentA) }}
              aria-hidden="true"
            />
            <span>基准方 (Agent A)</span>
          </label>
          <select
            id="compare-agent-a"
            value={agentA}
            onChange={(e) => onChangeAgentA(e.target.value)}
            className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            {agents.map((agent) => (
              <option key={agent} value={agent}>
                {agent}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center lg:col-span-1">
          <button
            type="button"
            onClick={onSwap}
            title="互换对比双方"
            aria-label="互换 Agent A 与 Agent B"
            className="focus-ring ui-transition inline-flex h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3 text-[13px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            <span className="lg:hidden">互换双方</span>
          </button>
        </div>

        <div className="lg:col-span-4">
          <label
            htmlFor="compare-agent-b"
            className="flex items-center gap-2 text-[13px] font-medium text-[var(--text-secondary)]"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: getAgentColor(agentB) }}
              aria-hidden="true"
            />
            <span>对照方 (Agent B)</span>
          </label>
          <select
            id="compare-agent-b"
            value={agentB}
            onChange={(e) => onChangeAgentB(e.target.value)}
            className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            {agents.map((agent) => (
              <option key={agent} value={agent}>
                {agent}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="compare-scope"
            className="block text-[13px] font-medium text-[var(--text-secondary)]"
          >
            对比任务范围
          </label>
          <select
            id="compare-scope"
            value={scope}
            onChange={(e) =>
              onChangeScope(e.target.value as TaskType | 'all')
            }
            className="focus-ring ui-transition mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-[14px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <option value="all">全部任务类型</option>
            {TASK_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
