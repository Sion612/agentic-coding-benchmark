import { ArrowRight, Plus, Sparkles } from 'lucide-react';
import {
  computeAgentStats,
  computeOverviewMetrics,
  computeTaskFitMatrix,
  getUniqueAgents,
} from '../../lib/analytics';
import type { BenchmarkRecord, TaskType } from '../../types/benchmark';
import {
  AgentBadge,
  DataSourceBadge,
  StatusBadge,
  TaskTypeTag,
} from '../common/Badges';
import { EmptyState } from '../common/EmptyState';
import { AgentScorecards } from './AgentScorecards';
import { KpiStrip } from './KpiStrip';
import { TaskFitMatrix } from './TaskFitMatrix';

interface OverviewPageProps {
  records: BenchmarkRecord[];
  onCreateNew: () => void;
  onViewAllRecords: () => void;
  onFilterRecords: (agent: string, taskType?: TaskType) => void;
  onCompareWith: (agent: string) => void;
  onSelectRecord: (record: BenchmarkRecord) => void;
}

export function OverviewPage({
  records,
  onCreateNew,
  onViewAllRecords,
  onFilterRecords,
  onCompareWith,
  onSelectRecord,
}: OverviewPageProps) {
  const metrics = computeOverviewMetrics(records);
  const agents = getUniqueAgents(records);
  const agentStats = computeAgentStats(records);
  const matrixRows = computeTaskFitMatrix(records);

  const recentRecords = [...records]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-[#141619] sm:text-2xl">
              工程能力评测总览
            </h1>
            {metrics.simulatedCount > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#CBD0D9] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#525866] tabular-nums">
                <Sparkles className="h-3 w-3 text-[#848C9A]" />
                含 {metrics.simulatedCount} 条初始模拟样本
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#525866] sm:text-sm">
            所有指标与推荐结论均由当前本地评测记录实时计算，帮助定位各 AI Agent 最擅长的工程场景。
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={onViewAllRecords}
            className="studio-focus rounded-lg border border-[#E4E4DF] bg-white px-3.5 py-2 text-xs font-medium text-[#3D434E] transition hover:bg-[#F8F8F5]"
          >
            管理任务记录
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="studio-focus inline-flex items-center gap-1.5 rounded-lg bg-[#141619] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#262A31]"
          >
            <Plus className="h-3.5 w-3.5" />
            录入新评测
          </button>
        </div>
      </div>

      {records.length === 0 ? (
        <EmptyState
          title="当前没有任何评测记录"
          description="您可以录入一条真实工程任务的评测记录，或点击左侧/顶部的「重置」按钮恢复 21 条初始模拟样本。"
          action={
            <button
              type="button"
              onClick={onCreateNew}
              className="studio-focus inline-flex items-center gap-1.5 rounded-lg bg-[#141619] px-4 py-2 text-sm font-medium text-white hover:bg-[#262A31]"
            >
              <Plus className="h-4 w-4" />
              新增第一条评测
            </button>
          }
        />
      ) : (
        <>
          <KpiStrip metrics={metrics} />

          <AgentScorecards
            stats={agentStats}
            onCompareWith={onCompareWith}
            onFilterAgent={(agent) => onFilterRecords(agent)}
          />

          <TaskFitMatrix
            agents={agents}
            rows={matrixRows}
            onSelectCell={(agent, taskType) => onFilterRecords(agent, taskType)}
          />

          {/* Recent Evaluations */}
          <section
            aria-label="近期评测记录"
            className="studio-card rounded-xl p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#141619]">
                  近期评测动态
                </h2>
                <p className="text-xs text-[#525866]">
                  点击任意记录可查看完整上下文、人工干预情况及审查备注
                </p>
              </div>
              <button
                type="button"
                onClick={onViewAllRecords}
                className="studio-focus inline-flex items-center gap-1 text-xs font-medium text-[#2554C7] hover:underline"
              >
                全部 {records.length} 条
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[#E4E4DF]">
              {recentRecords.map((record) => (
                <button
                  key={record.id}
                  type="button"
                  onClick={() => onSelectRecord(record)}
                  className="studio-focus flex w-full flex-col gap-2 py-3 text-left transition hover:bg-[#F8F8F5] px-2 -mx-2 rounded-lg sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-[#141619]">
                        {record.title}
                      </span>
                      <DataSourceBadge
                        isSimulated={record.isSimulated}
                        isModified={record.isModified}
                      />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#525866]">
                      <AgentBadge agent={record.agent} size="xs" />
                      <span className="font-mono text-[11px] text-[#848C9A]">
                        {record.model}
                      </span>
                      <TaskTypeTag taskType={record.taskType} />
                      <span className="tabular-nums font-mono text-[11px] text-[#848C9A]">
                        {record.date}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                    <div className="flex items-center gap-3 text-xs tabular-nums text-[#525866]">
                      <span>{record.durationMinutes} 分钟</span>
                      <span>{record.interventions} 次干预</span>
                      <span className="font-semibold text-[#141619]">
                        {record.qualityScore} 分
                      </span>
                    </div>
                    <StatusBadge status={record.status} compact />
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
