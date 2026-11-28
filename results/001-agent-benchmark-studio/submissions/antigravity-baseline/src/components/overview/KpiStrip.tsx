import type { OverviewMetrics } from '../../lib/analytics';

export function KpiStrip({ metrics }: { metrics: OverviewMetrics }) {
  const cards = [
    {
      label: '评测任务总数',
      value: String(metrics.totalTasks),
      unit: '条',
      sub: `模拟 ${metrics.simulatedCount} · 自定义 ${metrics.customCount}`,
    },
    {
      label: '一次验收通过率',
      value: `${metrics.passRate}`,
      unit: '%',
      sub: `通过 ${metrics.passedCount}/${metrics.totalTasks} · 含修改 ${metrics.effectivePassRate}%`,
    },
    {
      label: '平均任务耗时',
      value: `${metrics.avgDuration}`,
      unit: '分钟',
      sub:
        metrics.totalTasks > 0
          ? `中位数 ${metrics.medianDuration} 分 · ${metrics.minDuration}–${metrics.maxDuration} 分`
          : '暂无样本数据',
    },
    {
      label: '平均人工干预',
      value: `${metrics.avgInterventions}`,
      unit: '次/任务',
      sub: `零干预完成占比 ${metrics.zeroInterventionRate}%`,
    },
    {
      label: '平均质量评分',
      value: `${metrics.avgQuality}`,
      unit: '/ 100',
      sub: `未通过 ${metrics.failedCount} 条 · 改后通过 ${metrics.revisedCount} 条`,
    },
  ];

  return (
    <section
      aria-label="核心评测指标"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
    >
      {cards.map((card, index) => (
        <div
          key={card.label}
          className={`studio-card rounded-xl p-4 ${
            index === 4 ? 'col-span-2 md:col-span-1' : ''
          }`}
        >
          <div className="text-xs font-medium text-[#525866]">{card.label}</div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="tabular-nums text-[26px] leading-none font-semibold tracking-tight text-[#141619]">
              {card.value}
            </span>
            <span className="text-xs font-medium text-[#848C9A]">
              {card.unit}
            </span>
          </div>
          <div className="mt-2.5 text-[11px] leading-snug text-[#525866] tabular-nums">
            {card.sub}
          </div>
        </div>
      ))}
    </section>
  );
}
