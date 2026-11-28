import {
  computeAgentSummaries,
  computeCapabilityMatrix,
  computeDynamicInsights,
  computeOverviewMetrics,
  getUniqueAgents,
} from '../../lib/analytics';
import type { BenchmarkRecord, TaskType } from '../../types/benchmark';
import { AgentSummaryChart } from './AgentSummaryChart';
import { CapabilityMatrix } from './CapabilityMatrix';
import { EfficiencyScatterChart } from './EfficiencyScatterChart';
import { InsightsPanel } from './InsightsPanel';
import { KpiStrip } from './KpiStrip';

interface OverviewPageProps {
  records: BenchmarkRecord[];
  onSelectCell: (agentName: string, taskType: TaskType) => void;
  onSelectRecord: (record: BenchmarkRecord) => void;
  onGoToCompare: () => void;
}

export function OverviewPage({
  records,
  onSelectCell,
  onSelectRecord,
  onGoToCompare,
}: OverviewPageProps) {
  const metrics = computeOverviewMetrics(records);
  const agents = getUniqueAgents(records);
  const summaries = computeAgentSummaries(records);
  const matrixRows = computeCapabilityMatrix(records, agents);
  const insights = computeDynamicInsights(records);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[var(--text-primary)]">
          工程能力评测总览
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          量化评估各 AI Agent 在真实工程任务中的通过率、交付耗时与人工介入成本，辅助团队按任务类型精准分工。
        </p>
      </div>

      <KpiStrip metrics={metrics} />

      <CapabilityMatrix
        agents={agents}
        rows={matrixRows}
        onSelectCell={onSelectCell}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EfficiencyScatterChart
            records={records}
            agents={agents}
            avgDuration={metrics.avgDuration}
            avgScore={metrics.avgQualityScore}
            onSelectRecord={onSelectRecord}
          />
        </div>
        <div className="lg:col-span-5">
          <AgentSummaryChart summaries={summaries} />
        </div>
      </div>

      <InsightsPanel
        insights={insights}
        onFilterByCell={onSelectCell}
        onGoToCompare={onGoToCompare}
      />
    </div>
  );
}
