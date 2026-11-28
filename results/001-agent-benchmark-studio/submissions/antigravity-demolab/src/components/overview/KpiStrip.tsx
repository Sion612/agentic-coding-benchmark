import type { OverviewMetrics } from '../../lib/analytics';

interface KpiStripProps {
  metrics: OverviewMetrics;
}

export function KpiStrip({ metrics }: KpiStripProps) {
  const items = [
    {
      label: '评测任务总数',
      value: `${metrics.totalCount}`,
      unit: '条',
      subtext: `模拟 ${metrics.simulatedCount} 条 · 自建 ${metrics.realCount} 条`,
    },
    {
      label: '验收通过率',
      value: metrics.totalCount > 0 ? `${metrics.passRate}` : '0',
      unit: '%',
      subtext: `通过 ${metrics.passedCount} · 部分 ${metrics.partialCount} · 未通过 ${metrics.failedCount}`,
    },
    {
      label: '平均交付耗时',
      value: metrics.totalCount > 0 ? `${metrics.avgDuration}` : '0',
      unit: '分钟',
      subtext: `零干预一次通过率 ${metrics.zeroInterventionPassRate}%`,
    },
    {
      label: '平均人工干预',
      value: metrics.totalCount > 0 ? `${metrics.avgInterventions}` : '0',
      unit: '次',
      subtext: `平均质量评分 ${metrics.avgQualityScore} / 100`,
    },
  ];

  return (
    <section aria-label="核心评测指标" className="surface-card overflow-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        {items.map((item, idx) => (
          <div
            key={item.label}
            className={`px-4 py-4 sm:px-6 sm:py-5 ${
              idx % 2 === 1 ? 'border-l border-[var(--border-subtle)] lg:border-l-0' : ''
            }`}
          >
            <div className="text-[13px] font-medium text-[var(--text-secondary)]">
              {item.label}
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-[var(--text-primary)]">
                {item.value}
              </span>
              <span className="text-[14px] font-medium text-[var(--text-secondary)]">
                {item.unit}
              </span>
            </div>
            <div className="mt-1.5 text-[13px] text-[var(--text-muted)] tabular-nums">
              {item.subtext}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
