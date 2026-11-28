import { getAgentColor } from '../../types/benchmark';

interface AgentIndicatorProps {
  agentName: string;
  size?: 'sm' | 'md';
  bold?: boolean;
}

export function AgentIndicator({
  agentName,
  size = 'md',
  bold = false,
}: AgentIndicatorProps) {
  const color = getAgentColor(agentName);
  const dotSize = size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5';

  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      <span
        className={`${dotSize} rounded-full shrink-0`}
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span
        className={`truncate ${bold ? 'font-semibold' : 'font-medium'} text-[var(--text-primary)]`}
      >
        {agentName}
      </span>
    </span>
  );
}
