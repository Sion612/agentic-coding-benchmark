import { ArrowLeftRight, CheckCircle2, Scale } from 'lucide-react';
import { getAgentTheme } from '../../lib/agentTheme';
import { computeComparison, getUniqueAgents } from '../../lib/analytics';
import type { BenchmarkRecord } from '../../types/benchmark';
import { AgentBadge } from '../common/Badges';
import { EmptyState } from '../common/EmptyState';
import { CategoryBarChart } from './CategoryBarChart';
import { RadarChart } from './RadarChart';
import { ScatterPlot } from './ScatterPlot';

interface ComparePageProps {
  records: BenchmarkRecord[];
  agentA: string;
  agentB: string;
  onChangePair: (nextA: string, nextB: string) => void;
  onSelectRecord: (record: BenchmarkRecord) => void;
  onCreateNew: () => void;
}

export function ComparePage({
  records,
  agentA,
  agentB,
  onChangePair,
  onSelectRecord,
  onCreateNew,
}: ComparePageProps) {
  const agents = getUniqueAgents(records);

  if (agents.length < 2) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#141619] sm:text-2xl">
            双 Agent 工程能力对比
          </h1>
          <p className="mt-1 text-xs text-[#525866] sm:text-sm">
            至少需要 2 个不同 Agent 的评测样本才能进行并排对比分析。
          </p>
        </div>
        <EmptyState
          title="可对比的 Agent 数量不足"
          description="当前数据集中少于两个 Agent，请录入另一个 Agent 的评测记录，或恢复初始模拟数据。"
          action={
            <button
              type="button"
              onClick={onCreateNew}
              className="studio-focus rounded-lg bg-[#141619] px-4 py-2 text-xs font-medium text-white hover:bg-[#262A31]"
            >
              新建评测记录
            </button>
          }
        />
      </div>
    );
  }

  const safeA = agents.includes(agentA) ? agentA : agents[0];
  const safeB =
    agents.includes(agentB) && agentB !== safeA
      ? agentB
      : agents.find((a) => a !== safeA) ?? agents[0];

  const comparison = computeComparison(records, safeA, safeB);
  const themeA = getAgentTheme(safeA);
  const themeB = getAgentTheme(safeB);

  const handleSelectA = (nextA: string) => {
    if (nextA === safeB) {
      onChangePair(nextA, safeA);
    } else {
      onChangePair(nextA, safeB);
    }
  };

  const handleSelectB = (nextB: string) => {
    if (nextB === safeA) {
      onChangePair(safeB, nextB);
    } else {
      onChangePair(safeA, nextB);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Selector Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#141619] sm:text-2xl">
            双 Agent 工程能力对比
          </h1>
          <p className="mt-1 text-xs text-[#525866] sm:text-sm">
            选择任意两个 Agent，从综合指标、多维能力画像、分场景优劣势与单任务耗时质量分布进行客观评估。
          </p>
        </div>

        <div className="studio-card flex flex-wrap items-center gap-2 rounded-xl p-2.5 sm:flex-nowrap">
          <div className="flex items-center gap-2 flex-1 min-w-[130px]">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: themeA.accent }}
            />
            <select
              aria-label="选择对比 Agent A"
              value={safeA}
              onChange={(e) => handleSelectA(e.target.value)}
              className="studio-focus w-full rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#141619]"
            >
              {agents.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onChangePair(safeB, safeA)}
            className="studio-focus rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] p-2 text-[#525866] transition hover:bg-[#F0F0EB] hover:text-[#141619]"
            aria-label="互换对比双方"
            title="互换双方"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-2 flex-1 min-w-[130px]">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: themeB.accent }}
            />
            <select
              aria-label="选择对比 Agent B"
              value={safeB}
              onChange={(e) => handleSelectB(e.target.value)}
              className="studio-focus w-full rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#141619]"
            >
              {agents.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Dynamic Verdict Banner */}
      <section
        aria-label="动态对比结论摘要"
        className="studio-card rounded-xl p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] text-[#141619]">
            <Scale className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[#141619]">
                实时对比结论（{safeA} vs {safeB}）
              </h2>
              <span className="tabular-nums font-mono text-[11px] text-[#848C9A]">
                样本量 {comparison.statsA.taskCount} vs{' '}
                {comparison.statsB.taskCount}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#3D434E]">
              {comparison.executiveVerdict}
            </p>
          </div>
        </div>
      </section>

      {/* Head-to-Head KPI Table */}
      <section
        aria-label="核心指标逐项对比"
        className="studio-card overflow-hidden rounded-xl"
      >
        <div className="border-b border-[#E4E4DF] bg-[#F8F8F5] px-4 py-3 sm:px-5">
          <h3 className="text-sm font-semibold text-[#141619]">
            核心量化指标对比
          </h3>
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E4DF] text-[11px] font-semibold text-[#525866]">
                <th className="py-2.5 pl-4 pr-3 sm:pl-5">评测维度</th>
                <th className="py-2.5 px-3">
                  <AgentBadge agent={safeA} size="xs" />
                </th>
                <th className="py-2.5 px-3">
                  <AgentBadge agent={safeB} size="xs" />
                </th>
                <th className="py-2.5 pl-3 pr-4 text-right sm:pr-5">
                  差值（A - B） / 领先方
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4DF] text-xs">
              {comparison.kpiDeltas.map((row) => (
                <tr key={row.key} className="hover:bg-[#FAFAF8]">
                  <td className="py-3 pl-4 pr-3 font-medium text-[#3D434E] sm:pl-5">
                    {row.label}
                  </td>
                  <td
                    className={`py-3 px-3 tabular-nums font-semibold ${
                      row.winner === 'A' ? 'text-[#141619]' : 'text-[#525866]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {row.valueA}
                      {row.winner === 'A' ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          style={{ color: themeA.accent }}
                        />
                      ) : null}
                    </span>
                  </td>
                  <td
                    className={`py-3 px-3 tabular-nums font-semibold ${
                      row.winner === 'B' ? 'text-[#141619]' : 'text-[#525866]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {row.valueB}
                      {row.winner === 'B' ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5"
                          style={{ color: themeB.accent }}
                        />
                      ) : null}
                    </span>
                  </td>
                  <td className="py-3 pl-3 pr-4 text-right tabular-nums sm:pr-5">
                    <span className="font-mono text-[11px] text-[#525866]">
                      {row.deltaLabel}
                    </span>
                    <span className="ml-2 inline-block">
                      {row.winner === 'A' ? (
                        <AgentBadge agent={safeA} size="xs" />
                      ) : row.winner === 'B' ? (
                        <AgentBadge agent={safeB} size="xs" />
                      ) : (
                        <span className="text-[11px] text-[#848C9A]">持平</span>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked KPI Comparison Cards */}
        <div className="divide-y divide-[#E4E4DF] md:hidden">
          {comparison.kpiDeltas.map((row) => (
            <div key={row.key} className="p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#141619]">{row.label}</span>
                <span className="tabular-nums font-mono text-[11px] text-[#525866]">
                  {row.deltaLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 tabular-nums">
                <div
                  className={`rounded-lg border px-2.5 py-1.5 ${
                    row.winner === 'A'
                      ? 'border-[#C5D6FA] bg-[#FAFAF8]'
                      : 'border-[#E4E4DF] bg-white'
                  }`}
                >
                  <div className="text-[10px] text-[#848C9A]">{safeA}</div>
                  <div className="mt-0.5 flex items-center gap-1 font-semibold text-[#141619]">
                    {row.valueA}
                    {row.winner === 'A' ? (
                      <CheckCircle2
                        className="h-3 w-3 shrink-0"
                        style={{ color: themeA.accent }}
                      />
                    ) : null}
                  </div>
                </div>
                <div
                  className={`rounded-lg border px-2.5 py-1.5 ${
                    row.winner === 'B'
                      ? 'border-[#C5D6FA] bg-[#FAFAF8]'
                      : 'border-[#E4E4DF] bg-white'
                  }`}
                >
                  <div className="text-[10px] text-[#848C9A]">{safeB}</div>
                  <div className="mt-0.5 flex items-center gap-1 font-semibold text-[#141619]">
                    {row.valueB}
                    {row.winner === 'B' ? (
                      <CheckCircle2
                        className="h-3 w-3 shrink-0"
                        style={{ color: themeB.accent }}
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Radar + Category Bar Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <RadarChart
          axes={comparison.radarAxes}
          agentA={safeA}
          agentB={safeB}
        />
        <CategoryBarChart
          rows={comparison.categoryBreakdown}
          agentA={safeA}
          agentB={safeB}
        />
      </div>

      {/* Scatter Plot */}
      <ScatterPlot
        records={records}
        agentA={safeA}
        agentB={safeB}
        onSelectRecord={onSelectRecord}
      />

      {/* Category Fit Recommendation Table */}
      <section
        aria-label="分场景选型建议"
        className="studio-card overflow-hidden rounded-xl"
      >
        <div className="border-b border-[#E4E4DF] bg-[#F8F8F5] px-4 py-3 sm:px-5">
          <h3 className="text-sm font-semibold text-[#141619]">
            分工程场景选型建议（{safeA} vs {safeB}）
          </h3>
        </div>

        {/* Desktop */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E4E4DF] text-[11px] font-semibold text-[#525866]">
                <th className="py-2.5 pl-5 pr-3">任务类型</th>
                <th className="py-2.5 px-3">{safeA}（质量 / 通过 / 耗时）</th>
                <th className="py-2.5 px-3">{safeB}（质量 / 通过 / 耗时）</th>
                <th className="py-2.5 pl-3 pr-5 text-right">建议优先选用</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4DF] tabular-nums">
              {comparison.categoryBreakdown.map((row) => (
                <tr key={row.taskType} className="hover:bg-[#FAFAF8]">
                  <td className="py-3 pl-5 pr-3 font-semibold text-[#141619]">
                    {row.taskType}
                  </td>
                  <td className="py-3 px-3 text-[#3D434E]">
                    {row.cellA.count > 0
                      ? `${row.cellA.avgQuality} 分 · ${row.cellA.passRate}% · ${row.cellA.avgDuration} 分（${row.cellA.count} 条）`
                      : '暂无样本'}
                  </td>
                  <td className="py-3 px-3 text-[#3D434E]">
                    {row.cellB.count > 0
                      ? `${row.cellB.avgQuality} 分 · ${row.cellB.passRate}% · ${row.cellB.avgDuration} 分（${row.cellB.count} 条）`
                      : '暂无样本'}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right">
                    {row.winner === 'A' ? (
                      <AgentBadge agent={safeA} size="xs" />
                    ) : row.winner === 'B' ? (
                      <AgentBadge agent={safeB} size="xs" />
                    ) : row.winner === 'tie' ? (
                      <span className="text-[#525866]">两者相近</span>
                    ) : (
                      <span className="text-[#848C9A]">暂无样本</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile */}
        <div className="divide-y divide-[#E4E4DF] md:hidden">
          {comparison.categoryBreakdown.map((row) => (
            <div key={row.taskType} className="p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#141619]">
                  {row.taskType}
                </span>
                {row.winner === 'A' ? (
                  <AgentBadge agent={safeA} size="xs" />
                ) : row.winner === 'B' ? (
                  <AgentBadge agent={safeB} size="xs" />
                ) : row.winner === 'tie' ? (
                  <span className="text-[#525866]">两者相近</span>
                ) : (
                  <span className="text-[#848C9A]">暂无样本</span>
                )}
              </div>
              <div className="tabular-nums text-[11px] text-[#525866]">
                {safeA}:{' '}
                {row.cellA.count > 0
                  ? `${row.cellA.avgQuality}分 / ${row.cellA.passRate}% / ${row.cellA.avgDuration}分 (${row.cellA.count}条)`
                  : '暂无样本'}
              </div>
              <div className="tabular-nums text-[11px] text-[#525866]">
                {safeB}:{' '}
                {row.cellB.count > 0
                  ? `${row.cellB.avgQuality}分 / ${row.cellB.passRate}% / ${row.cellB.avgDuration}分 (${row.cellB.count}条)`
                  : '暂无样本'}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
