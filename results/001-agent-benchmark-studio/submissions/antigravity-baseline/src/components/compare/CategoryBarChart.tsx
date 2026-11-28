import { useState } from 'react';
import { getAgentTheme } from '../../lib/agentTheme';
import type { CategoryComparisonRow } from '../../lib/analytics';

type CategoryMetric = 'avgQuality' | 'passRate' | 'avgDuration' | 'avgInterventions';

interface CategoryBarChartProps {
  rows: CategoryComparisonRow[];
  agentA: string;
  agentB: string;
}

const METRIC_OPTIONS: {
  id: CategoryMetric;
  label: string;
  unit: string;
}[] = [
  { id: 'avgQuality', label: '质量分', unit: '分' },
  { id: 'passRate', label: '通过率', unit: '%' },
  { id: 'avgDuration', label: '耗时', unit: '分' },
  { id: 'avgInterventions', label: '干预', unit: '次' },
];

export function CategoryBarChart({
  rows,
  agentA,
  agentB,
}: CategoryBarChartProps) {
  const [metric, setMetric] = useState<CategoryMetric>('avgQuality');
  const themeA = getAgentTheme(agentA);
  const themeB = getAgentTheme(agentB);

  const activeMeta = METRIC_OPTIONS.find((m) => m.id === metric)!;

  const values = rows.flatMap((r) => [
    r.cellA.count > 0 ? r.cellA[metric] : 0,
    r.cellB.count > 0 ? r.cellB[metric] : 0,
  ]);
  const rawMax = Math.max(...values, 1);
  const scaleMax =
    metric === 'avgQuality' || metric === 'passRate'
      ? 100
      : Math.ceil(rawMax * 1.2);

  return (
    <div className="studio-card flex flex-col justify-between rounded-xl p-4 sm:p-5">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#141619]">
              分任务类型对比柱状图
            </h3>
            <p className="text-xs text-[#525866]">
              按 5 类工程任务拆解两者的实际表现差异
            </p>
          </div>

          <div
            className="inline-flex rounded-lg border border-[#E4E4DF] bg-[#F0F0EB] p-0.5"
            role="tablist"
            aria-label="切换对比指标"
          >
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={metric === opt.id}
                onClick={() => setMetric(opt.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  metric === opt.id
                    ? 'bg-white text-[#141619] shadow-2xs'
                    : 'text-[#525866] hover:text-[#141619]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3.5">
          {rows.map((row) => {
            const valA = row.cellA[metric];
            const valB = row.cellB[metric];
            const pctA =
              row.cellA.count > 0
                ? Math.min(100, (valA / Math.max(scaleMax, 1)) * 100)
                : 0;
            const pctB =
              row.cellB.count > 0
                ? Math.min(100, (valB / Math.max(scaleMax, 1)) * 100)
                : 0;

            return (
              <div key={row.taskType}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#141619]">
                    {row.taskType}
                  </span>
                  <span className="tabular-nums font-mono text-[11px] text-[#848C9A]">
                    样本 {row.cellA.count} vs {row.cellB.count}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-20 truncate text-[11px] font-medium text-[#525866]">
                      {agentA}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded bg-[#F0F0EB]">
                      <div
                        className="h-full rounded transition-all duration-300"
                        style={{
                          width: `${pctA}%`,
                          backgroundColor: themeA.accent,
                        }}
                      />
                    </div>
                    <span className="w-14 text-right tabular-nums font-mono text-[11px] font-medium text-[#141619]">
                      {row.cellA.count > 0
                        ? `${valA}${activeMeta.unit}`
                        : '无样本'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-20 truncate text-[11px] font-medium text-[#525866]">
                      {agentB}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded bg-[#F0F0EB]">
                      <div
                        className="h-full rounded transition-all duration-300"
                        style={{
                          width: `${pctB}%`,
                          backgroundColor: themeB.accent,
                        }}
                      />
                    </div>
                    <span className="w-14 text-right tabular-nums font-mono text-[11px] font-medium text-[#141619]">
                      {row.cellB.count > 0
                        ? `${valB}${activeMeta.unit}`
                        : '无样本'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E4E4DF] pt-2.5 text-[11px] text-[#848C9A]">
        <span>
          {metric === 'avgDuration' || metric === 'avgInterventions'
            ? '提示：耗时与人工干预数值越低代表效率越高'
            : '提示：质量分与一次通过率数值越高代表质量越稳'}
        </span>
      </div>
    </div>
  );
}
