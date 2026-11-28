import {
  DEFAULT_AGENTS,
  TASK_TYPES,
  type AgentMetricKey,
  type BenchmarkRecord,
  type TaskType,
} from '../types/benchmark';

export interface OverviewMetrics {
  totalCount: number;
  passedCount: number;
  partialCount: number;
  failedCount: number;
  passRate: number;
  avgDuration: number;
  avgInterventions: number;
  avgQualityScore: number;
  zeroInterventionPassRate: number;
  simulatedCount: number;
  realCount: number;
}

export interface AgentSummary {
  agentName: string;
  count: number;
  passedCount: number;
  partialCount: number;
  failedCount: number;
  passRate: number;
  avgDuration: number;
  avgInterventions: number;
  avgQualityScore: number;
  zeroInterventionPassRate: number;
  scoreStdDev: number;
  strongestTaskType: TaskType | null;
}

export interface MatrixCell {
  agentName: string;
  taskType: TaskType;
  count: number;
  passRate: number;
  avgScore: number;
  avgDuration: number;
  avgInterventions: number;
  isRecommended: boolean;
}

export interface MatrixRow {
  taskType: TaskType;
  recommendedAgent: string | null;
  cells: MatrixCell[];
}

export interface RadarAxisPoint {
  key: string;
  label: string;
  description: string;
  valueA: number;
  valueB: number;
  rawA: string;
  rawB: string;
}

export interface ComparisonMetricDelta {
  key: string;
  label: string;
  formattedA: string;
  formattedB: string;
  deltaText: string;
  winner: 'A' | 'B' | 'tie' | 'none';
  lowerIsBetter?: boolean;
}

export interface TaskTypeComparisonRow {
  taskType: TaskType;
  countA: number;
  countB: number;
  avgScoreA: number | null;
  avgScoreB: number | null;
  passRateA: number | null;
  passRateB: number | null;
  avgDurationA: number | null;
  avgDurationB: number | null;
  avgInterventionsA: number | null;
  avgInterventionsB: number | null;
}

export interface AgentComparisonResult {
  agentA: string;
  agentB: string;
  scope: TaskType | 'all';
  summaryA: AgentSummary;
  summaryB: AgentSummary;
  deltas: ComparisonMetricDelta[];
  radarAxes: RadarAxisPoint[];
  taskBreakdown: TaskTypeComparisonRow[];
  verdictTitle: string;
  verdictDetail: string;
  lowSampleWarning: boolean;
}

export interface DynamicInsight {
  taskType: TaskType;
  recommendedAgent: string;
  avgScore: number;
  passRate: number;
  avgDuration: number;
  sampleCount: number;
  rationale: string;
}

export interface RelativeBenchmark {
  sameTypeCount: number;
  typeAvgScore: number;
  typeAvgDuration: number;
  scoreDelta: number;
  durationDelta: number;
}

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function computeStdDev(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function getUniqueAgents(records: BenchmarkRecord[]): string[] {
  const present = new Set(records.map((r) => r.agentName.trim()).filter(Boolean));
  const ordered: string[] = [];
  for (const agent of DEFAULT_AGENTS) {
    if (present.has(agent)) {
      ordered.push(agent);
      present.delete(agent);
    }
  }
  const custom = Array.from(present).sort((a, b) => a.localeCompare(b, 'zh-CN'));
  return [...ordered, ...custom];
}

export function computeOverviewMetrics(records: BenchmarkRecord[]): OverviewMetrics {
  const totalCount = records.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      passedCount: 0,
      partialCount: 0,
      failedCount: 0,
      passRate: 0,
      avgDuration: 0,
      avgInterventions: 0,
      avgQualityScore: 0,
      zeroInterventionPassRate: 0,
      simulatedCount: 0,
      realCount: 0,
    };
  }

  let passedCount = 0;
  let partialCount = 0;
  let failedCount = 0;
  let zeroInterventionPassed = 0;
  let totalDuration = 0;
  let totalInterventions = 0;
  let totalScore = 0;
  let simulatedCount = 0;

  for (const record of records) {
    if (record.status === 'passed') {
      passedCount += 1;
      if (record.interventions === 0) {
        zeroInterventionPassed += 1;
      }
    } else if (record.status === 'partial') {
      partialCount += 1;
    } else {
      failedCount += 1;
    }
    totalDuration += record.durationMinutes;
    totalInterventions += record.interventions;
    totalScore += record.qualityScore;
    if (record.isSimulated) simulatedCount += 1;
  }

  return {
    totalCount,
    passedCount,
    partialCount,
    failedCount,
    passRate: roundTo((passedCount / totalCount) * 100, 1),
    avgDuration: roundTo(totalDuration / totalCount, 1),
    avgInterventions: roundTo(totalInterventions / totalCount, 1),
    avgQualityScore: roundTo(totalScore / totalCount, 1),
    zeroInterventionPassRate: roundTo((zeroInterventionPassed / totalCount) * 100, 1),
    simulatedCount,
    realCount: totalCount - simulatedCount,
  };
}

export function computeAgentSummary(
  agentName: string,
  agentRecords: BenchmarkRecord[],
): AgentSummary {
  const overview = computeOverviewMetrics(agentRecords);
  const scores = agentRecords.map((r) => r.qualityScore);
  const scoreStdDev = roundTo(computeStdDev(scores), 1);

  let strongestTaskType: TaskType | null = null;
  let bestComposite = -1;

  for (const taskType of TASK_TYPES) {
    const bucket = agentRecords.filter((r) => r.taskType === taskType);
    if (bucket.length === 0) continue;
    const stats = computeOverviewMetrics(bucket);
    const composite = stats.avgQualityScore * 0.65 + stats.passRate * 0.35;
    if (composite > bestComposite) {
      bestComposite = composite;
      strongestTaskType = taskType;
    }
  }

  return {
    agentName,
    count: overview.totalCount,
    passedCount: overview.passedCount,
    partialCount: overview.partialCount,
    failedCount: overview.failedCount,
    passRate: overview.passRate,
    avgDuration: overview.avgDuration,
    avgInterventions: overview.avgInterventions,
    avgQualityScore: overview.avgQualityScore,
    zeroInterventionPassRate: overview.zeroInterventionPassRate,
    scoreStdDev,
    strongestTaskType,
  };
}

export function computeAgentSummaries(records: BenchmarkRecord[]): AgentSummary[] {
  const agents = getUniqueAgents(records);
  return agents.map((agentName) =>
    computeAgentSummary(
      agentName,
      records.filter((r) => r.agentName === agentName),
    ),
  );
}

export function getAgentMetricValue(
  summary: AgentSummary,
  metric: AgentMetricKey,
): number {
  switch (metric) {
    case 'avgScore':
      return summary.avgQualityScore;
    case 'passRate':
      return summary.passRate;
    case 'avgDuration':
      return summary.avgDuration;
    case 'avgInterventions':
      return summary.avgInterventions;
  }
}

export function computeCapabilityMatrix(
  records: BenchmarkRecord[],
  agents: string[],
): MatrixRow[] {
  return TASK_TYPES.map((taskType) => {
    const rawCells: Omit<MatrixCell, 'isRecommended'>[] = agents.map((agentName) => {
      const bucket = records.filter(
        (r) => r.taskType === taskType && r.agentName === agentName,
      );
      const metrics = computeOverviewMetrics(bucket);
      return {
        agentName,
        taskType,
        count: metrics.totalCount,
        passRate: metrics.passRate,
        avgScore: metrics.avgQualityScore,
        avgDuration: metrics.avgDuration,
        avgInterventions: metrics.avgInterventions,
      };
    });

    let recommendedAgent: string | null = null;
    let bestWeight = -1;

    for (const cell of rawCells) {
      if (cell.count === 0) continue;
      const weight =
        cell.avgScore * 0.6 +
        cell.passRate * 0.35 -
        cell.avgInterventions * 2;
      if (weight > bestWeight) {
        bestWeight = weight;
        recommendedAgent = cell.agentName;
      }
    }

    return {
      taskType,
      recommendedAgent,
      cells: rawCells.map((cell) => ({
        ...cell,
        isRecommended:
          recommendedAgent !== null &&
          cell.count > 0 &&
          cell.agentName === recommendedAgent,
      })),
    };
  });
}

function formatSignedDelta(
  diff: number,
  unit: string,
  decimals = 1,
): string {
  const rounded = roundTo(diff, decimals);
  if (rounded === 0) return `0${unit ? ` ${unit}` : ''}`;
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded}${unit ? ` ${unit}` : ''}`;
}

export function computeComparison(
  records: BenchmarkRecord[],
  agentA: string,
  agentB: string,
  scope: TaskType | 'all' = 'all',
): AgentComparisonResult {
  const scopedRecords =
    scope === 'all' ? records : records.filter((r) => r.taskType === scope);

  const recordsA = scopedRecords.filter((r) => r.agentName === agentA);
  const recordsB = scopedRecords.filter((r) => r.agentName === agentB);

  const summaryA = computeAgentSummary(agentA, recordsA);
  const summaryB = computeAgentSummary(agentB, recordsB);

  const bothHaveData = summaryA.count > 0 && summaryB.count > 0;
  const lowSampleWarning =
    summaryA.count < 3 || summaryB.count < 3;

  const compareHigher = (a: number, b: number): 'A' | 'B' | 'tie' | 'none' => {
    if (!bothHaveData) return 'none';
    if (Math.abs(a - b) < 0.05) return 'tie';
    return a > b ? 'A' : 'B';
  };

  const compareLower = (a: number, b: number): 'A' | 'B' | 'tie' | 'none' => {
    if (!bothHaveData) return 'none';
    if (Math.abs(a - b) < 0.05) return 'tie';
    return a < b ? 'A' : 'B';
  };

  const deltas: ComparisonMetricDelta[] = [
    {
      key: 'passRate',
      label: '验收通过率',
      formattedA: summaryA.count > 0 ? `${summaryA.passRate}%` : '暂无',
      formattedB: summaryB.count > 0 ? `${summaryB.passRate}%` : '暂无',
      deltaText: bothHaveData
        ? formatSignedDelta(summaryA.passRate - summaryB.passRate, '%')
        : '暂无',
      winner: compareHigher(summaryA.passRate, summaryB.passRate),
    },
    {
      key: 'avgScore',
      label: '平均质量评分',
      formattedA: summaryA.count > 0 ? `${summaryA.avgQualityScore} 分` : '暂无',
      formattedB: summaryB.count > 0 ? `${summaryB.avgQualityScore} 分` : '暂无',
      deltaText: bothHaveData
        ? formatSignedDelta(summaryA.avgQualityScore - summaryB.avgQualityScore, '分')
        : '暂无',
      winner: compareHigher(summaryA.avgQualityScore, summaryB.avgQualityScore),
    },
    {
      key: 'avgDuration',
      label: '平均交付耗时',
      formattedA: summaryA.count > 0 ? `${summaryA.avgDuration} 分钟` : '暂无',
      formattedB: summaryB.count > 0 ? `${summaryB.avgDuration} 分钟` : '暂无',
      deltaText: bothHaveData
        ? formatSignedDelta(summaryA.avgDuration - summaryB.avgDuration, '分钟')
        : '暂无',
      winner: compareLower(summaryA.avgDuration, summaryB.avgDuration),
      lowerIsBetter: true,
    },
    {
      key: 'avgInterventions',
      label: '平均人工干预',
      formattedA: summaryA.count > 0 ? `${summaryA.avgInterventions} 次` : '暂无',
      formattedB: summaryB.count > 0 ? `${summaryB.avgInterventions} 次` : '暂无',
      deltaText: bothHaveData
        ? formatSignedDelta(
            summaryA.avgInterventions - summaryB.avgInterventions,
            '次',
          )
        : '暂无',
      winner: compareLower(summaryA.avgInterventions, summaryB.avgInterventions),
      lowerIsBetter: true,
    },
    {
      key: 'zeroInterventionPassRate',
      label: '零干预一次通过率',
      formattedA:
        summaryA.count > 0 ? `${summaryA.zeroInterventionPassRate}%` : '暂无',
      formattedB:
        summaryB.count > 0 ? `${summaryB.zeroInterventionPassRate}%` : '暂无',
      deltaText: bothHaveData
        ? formatSignedDelta(
            summaryA.zeroInterventionPassRate - summaryB.zeroInterventionPassRate,
            '%',
          )
        : '暂无',
      winner: compareHigher(
        summaryA.zeroInterventionPassRate,
        summaryB.zeroInterventionPassRate,
      ),
    },
  ];

  // Dynamic upper-bounds for speed & autonomy normalization based on dataset
  const allDurations = records.map((r) => r.durationMinutes);
  const maxDurationRef = Math.max(45, ...allDurations, 1);
  const minDurationRef = Math.min(10, ...allDurations);
  const durationSpan = Math.max(maxDurationRef - minDurationRef, 1);

  const normalizeSpeed = (avgDuration: number, count: number): number => {
    if (count === 0) return 0;
    const ratio = 1 - (avgDuration - minDurationRef) / durationSpan;
    return roundTo(clamp(ratio * 75 + 25, 0, 100), 1);
  };

  const normalizeAutonomy = (avgInterventions: number, count: number): number => {
    if (count === 0) return 0;
    return roundTo(clamp(100 - avgInterventions * 22, 0, 100), 1);
  };

  const normalizeStability = (stdDev: number, count: number): number => {
    if (count === 0) return 0;
    return roundTo(clamp(100 - stdDev * 3.5, 15, 100), 1);
  };

  const radarAxes: RadarAxisPoint[] = [
    {
      key: 'passRate',
      label: '验收通过率',
      description: '状态为「通过」的任务占比',
      valueA: summaryA.count > 0 ? summaryA.passRate : 0,
      valueB: summaryB.count > 0 ? summaryB.passRate : 0,
      rawA: summaryA.count > 0 ? `${summaryA.passRate}%` : '暂无',
      rawB: summaryB.count > 0 ? `${summaryB.passRate}%` : '暂无',
    },
    {
      key: 'quality',
      label: '质量评分',
      description: '任务质量评分平均值 (0-100)',
      valueA: summaryA.count > 0 ? summaryA.avgQualityScore : 0,
      valueB: summaryB.count > 0 ? summaryB.avgQualityScore : 0,
      rawA: summaryA.count > 0 ? `${summaryA.avgQualityScore} 分` : '暂无',
      rawB: summaryB.count > 0 ? `${summaryB.avgQualityScore} 分` : '暂无',
    },
    {
      key: 'speed',
      label: '交付速度',
      description: '平均耗时越短得分越高',
      valueA: normalizeSpeed(summaryA.avgDuration, summaryA.count),
      valueB: normalizeSpeed(summaryB.avgDuration, summaryB.count),
      rawA: summaryA.count > 0 ? `${summaryA.avgDuration} 分钟` : '暂无',
      rawB: summaryB.count > 0 ? `${summaryB.avgDuration} 分钟` : '暂无',
    },
    {
      key: 'autonomy',
      label: '自主程度',
      description: '平均人工干预次数越少得分越高',
      valueA: normalizeAutonomy(summaryA.avgInterventions, summaryA.count),
      valueB: normalizeAutonomy(summaryB.avgInterventions, summaryB.count),
      rawA: summaryA.count > 0 ? `${summaryA.avgInterventions} 次` : '暂无',
      rawB: summaryB.count > 0 ? `${summaryB.avgInterventions} 次` : '暂无',
    },
    {
      key: 'stability',
      label: '表现稳定性',
      description: '评分标准差越小越稳定',
      valueA: normalizeStability(summaryA.scoreStdDev, summaryA.count),
      valueB: normalizeStability(summaryB.scoreStdDev, summaryB.count),
      rawA: summaryA.count > 0 ? `σ=${summaryA.scoreStdDev}` : '暂无',
      rawB: summaryB.count > 0 ? `σ=${summaryB.scoreStdDev}` : '暂无',
    },
  ];

  const taskBreakdown: TaskTypeComparisonRow[] = TASK_TYPES.map((taskType) => {
    const bucketA = records.filter(
      (r) => r.agentName === agentA && r.taskType === taskType,
    );
    const bucketB = records.filter(
      (r) => r.agentName === agentB && r.taskType === taskType,
    );
    const metricsA = computeOverviewMetrics(bucketA);
    const metricsB = computeOverviewMetrics(bucketB);

    return {
      taskType,
      countA: metricsA.totalCount,
      countB: metricsB.totalCount,
      avgScoreA: metricsA.totalCount > 0 ? metricsA.avgQualityScore : null,
      avgScoreB: metricsB.totalCount > 0 ? metricsB.avgQualityScore : null,
      passRateA: metricsA.totalCount > 0 ? metricsA.passRate : null,
      passRateB: metricsB.totalCount > 0 ? metricsB.passRate : null,
      avgDurationA: metricsA.totalCount > 0 ? metricsA.avgDuration : null,
      avgDurationB: metricsB.totalCount > 0 ? metricsB.avgDuration : null,
      avgInterventionsA: metricsA.totalCount > 0 ? metricsA.avgInterventions : null,
      avgInterventionsB: metricsB.totalCount > 0 ? metricsB.avgInterventions : null,
    };
  });

  // Dynamic Verdict Generation
  let verdictTitle = '';
  let verdictDetail = '';

  if (agentA === agentB) {
    verdictTitle = `当前两侧均选择了 ${agentA}`;
    verdictDetail = `共统计 ${summaryA.count} 条记录，平均质量评分 ${summaryA.avgQualityScore} 分，验收通过率 ${summaryA.passRate}%。建议在上方切换另一个 Agent 进行横向对比。`;
  } else if (summaryA.count === 0 && summaryB.count === 0) {
    verdictTitle = '当前筛选范围下暂无对比记录';
    verdictDetail = '请切换任务类型范围或新增评测记录后再查看对比结论。';
  } else if (summaryA.count === 0 || summaryB.count === 0) {
    const missing = summaryA.count === 0 ? agentA : agentB;
    const present = summaryA.count > 0 ? summaryA : summaryB;
    verdictTitle = `${missing} 在当前范围暂无评测样本`;
    verdictDetail = `${present.agentName} 已有 ${present.count} 条记录（通过率 ${present.passRate}%，均分 ${present.avgQualityScore} 分），补充 ${missing} 的任务记录后即可生成双侧对比结论。`;
  } else {
    const scoreA =
      summaryA.avgQualityScore * 0.55 +
      summaryA.passRate * 0.35 +
      (100 - summaryA.avgInterventions * 15) * 0.1;
    const scoreB =
      summaryB.avgQualityScore * 0.55 +
      summaryB.passRate * 0.35 +
      (100 - summaryB.avgInterventions * 15) * 0.1;

    const leader = scoreA >= scoreB ? summaryA : summaryB;
    const runner = scoreA >= scoreB ? summaryB : summaryA;
    const faster =
      summaryA.avgDuration <= summaryB.avgDuration ? summaryA : summaryB;
    const slower =
      summaryA.avgDuration <= summaryB.avgDuration ? summaryB : summaryA;

    const scopeLabel = scope === 'all' ? '全量工程任务' : `${scope}任务`;
    const scoreDiff = roundTo(
      Math.abs(leader.avgQualityScore - runner.avgQualityScore),
      1,
    );
    const passDiff = roundTo(Math.abs(leader.passRate - runner.passRate), 1);

    if (Math.abs(scoreA - scoreB) < 2) {
      verdictTitle = `在${scopeLabel}中，${agentA} 与 ${agentB} 综合表现接近`;
    } else {
      verdictTitle = `在${scopeLabel}中，${leader.agentName} 综合质量表现更优`;
    }

    const parts: string[] = [
      `${leader.agentName} 平均质量评分 ${leader.avgQualityScore} 分（${leader.agentName === runner.agentName ? '' : `领先 ${scoreDiff} 分，` }通过率 ${leader.passRate}%${passDiff > 0 ? `，差值 ${passDiff}%` : ''}）`,
    ];

    if (faster.agentName !== slower.agentName && Math.abs(faster.avgDuration - slower.avgDuration) >= 1) {
      parts.push(
        `${faster.agentName} 平均耗时 ${faster.avgDuration} 分钟，比 ${slower.agentName} 快 ${roundTo(slower.avgDuration - faster.avgDuration, 1)} 分钟`,
      );
    }

    if (leader.strongestTaskType && scope === 'all') {
      parts.push(`${leader.agentName} 在「${leader.strongestTaskType}」表现尤为突出`);
    }

    verdictDetail = `${parts.join('；')}。${lowSampleWarning ? '（提示：当前至少一侧样本不足 3 条，建议继续积累真实评测记录）' : ''}`;
  }

  return {
    agentA,
    agentB,
    scope,
    summaryA,
    summaryB,
    deltas,
    radarAxes,
    taskBreakdown,
    verdictTitle,
    verdictDetail,
    lowSampleWarning,
  };
}

export function computeRelativeBenchmark(
  record: BenchmarkRecord,
  allRecords: BenchmarkRecord[],
): RelativeBenchmark {
  const sameType = allRecords.filter((r) => r.taskType === record.taskType);
  const stats = computeOverviewMetrics(sameType);
  return {
    sameTypeCount: stats.totalCount,
    typeAvgScore: stats.avgQualityScore,
    typeAvgDuration: stats.avgDuration,
    scoreDelta: roundTo(record.qualityScore - stats.avgQualityScore, 1),
    durationDelta: roundTo(record.durationMinutes - stats.avgDuration, 1),
  };
}

export function computeDynamicInsights(
  records: BenchmarkRecord[],
): DynamicInsight[] {
  const agents = getUniqueAgents(records);
  if (agents.length === 0) return [];
  const matrix = computeCapabilityMatrix(records, agents);
  const insights: DynamicInsight[] = [];

  for (const row of matrix) {
    const bestCell = row.cells.find((c) => c.isRecommended);
    if (!bestCell) continue;

    const others = row.cells.filter(
      (c) => c.agentName !== bestCell.agentName && c.count > 0,
    );
    let comparisonText = '';
    if (others.length > 0) {
      const nextBest = others.sort((a, b) => b.avgScore - a.avgScore)[0];
      const gap = roundTo(bestCell.avgScore - nextBest.avgScore, 1);
      comparisonText =
        gap > 0
          ? `，均分领先第二名 ${nextBest.agentName} ${gap} 分`
          : `，综合干预次数与通过率表现占优`;
    }

    insights.push({
      taskType: row.taskType,
      recommendedAgent: bestCell.agentName,
      avgScore: bestCell.avgScore,
      passRate: bestCell.passRate,
      avgDuration: bestCell.avgDuration,
      sampleCount: bestCell.count,
      rationale: `基于 ${bestCell.count} 条样本，平均质量 ${bestCell.avgScore} 分、通过率 ${bestCell.passRate}%、平均耗时 ${bestCell.avgDuration} 分钟${comparisonText}。`,
    });
  }

  return insights;
}
