import { CANONICAL_AGENTS } from './agentTheme';
import {
  TASK_TYPES,
  type AcceptanceStatus,
  type BenchmarkRecord,
  type RecordFilters,
  type SortConfig,
  type TaskType,
} from '../types/benchmark';

export interface OverviewMetrics {
  totalTasks: number;
  simulatedCount: number;
  customCount: number;
  passedCount: number;
  revisedCount: number;
  failedCount: number;
  passRate: number;
  effectivePassRate: number;
  avgDuration: number;
  medianDuration: number;
  minDuration: number;
  maxDuration: number;
  avgInterventions: number;
  zeroInterventionRate: number;
  avgQuality: number;
}

export interface AgentStat {
  agent: string;
  taskCount: number;
  passedCount: number;
  revisedCount: number;
  failedCount: number;
  passRate: number;
  effectivePassRate: number;
  avgDuration: number;
  avgInterventions: number;
  avgQuality: number;
  highScoreRate: number;
  zeroInterventionRate: number;
  modelsUsed: string[];
  strongestTaskTypes: TaskType[];
}

export interface TaskFitCell {
  agent: string;
  taskType: TaskType;
  count: number;
  avgQuality: number;
  passRate: number;
  avgDuration: number;
  avgInterventions: number;
  compositeScore: number;
}

export interface TaskFitRow {
  taskType: TaskType;
  cells: Record<string, TaskFitCell>;
  recommendedAgent: string | null;
  topScore: number;
}

export interface RadarAxisPoint {
  key: 'passRate' | 'avgQuality' | 'speed' | 'autonomy' | 'highScoreRate';
  label: string;
  scoreA: number;
  scoreB: number;
  rawA: string;
  rawB: string;
}

export interface ComparisonDeltaRow {
  key: string;
  label: string;
  valueA: string;
  valueB: string;
  deltaLabel: string;
  winner: 'A' | 'B' | 'tie';
}

export interface CategoryComparisonRow {
  taskType: TaskType;
  cellA: TaskFitCell;
  cellB: TaskFitCell;
  winner: 'A' | 'B' | 'tie' | 'none';
}

export interface AgentComparisonResult {
  agentA: string;
  agentB: string;
  statsA: AgentStat;
  statsB: AgentStat;
  radarAxes: RadarAxisPoint[];
  kpiDeltas: ComparisonDeltaRow[];
  categoryBreakdown: CategoryComparisonRow[];
  executiveVerdict: string;
  highlightsA: TaskType[];
  highlightsB: TaskType[];
}

const STATUS_RANK: Record<AcceptanceStatus, number> = {
  passed: 3,
  revised: 2,
  failed: 1,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function getUniqueAgents(records: BenchmarkRecord[]): string[] {
  const seen = new Set<string>();
  const custom: string[] = [];

  for (const r of records) {
    const trimmed = r.agent.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
  }

  const ordered: string[] = [];
  for (const canonical of CANONICAL_AGENTS) {
    if (seen.has(canonical)) {
      ordered.push(canonical);
    }
  }

  for (const name of seen) {
    if (!(CANONICAL_AGENTS as readonly string[]).includes(name)) {
      custom.push(name);
    }
  }
  custom.sort((a, b) => a.localeCompare(b, 'zh-CN'));

  return [...ordered, ...custom];
}

export function computeOverviewMetrics(records: BenchmarkRecord[]): OverviewMetrics {
  const totalTasks = records.length;
  if (totalTasks === 0) {
    return {
      totalTasks: 0,
      simulatedCount: 0,
      customCount: 0,
      passedCount: 0,
      revisedCount: 0,
      failedCount: 0,
      passRate: 0,
      effectivePassRate: 0,
      avgDuration: 0,
      medianDuration: 0,
      minDuration: 0,
      maxDuration: 0,
      avgInterventions: 0,
      zeroInterventionRate: 0,
      avgQuality: 0,
    };
  }

  let simulatedCount = 0;
  let passedCount = 0;
  let revisedCount = 0;
  let failedCount = 0;
  let totalDuration = 0;
  let totalInterventions = 0;
  let zeroInterventionCount = 0;
  let totalQuality = 0;
  const durations: number[] = [];

  for (const r of records) {
    if (r.isSimulated) simulatedCount += 1;
    if (r.status === 'passed') passedCount += 1;
    else if (r.status === 'revised') revisedCount += 1;
    else failedCount += 1;

    totalDuration += r.durationMinutes;
    durations.push(r.durationMinutes);
    totalInterventions += r.interventions;
    if (r.interventions === 0) zeroInterventionCount += 1;
    totalQuality += r.qualityScore;
  }

  durations.sort((a, b) => a - b);
  const mid = Math.floor(durations.length / 2);
  const medianDuration =
    durations.length % 2 === 0
      ? round1((durations[mid - 1] + durations[mid]) / 2)
      : durations[mid];

  return {
    totalTasks,
    simulatedCount,
    customCount: totalTasks - simulatedCount,
    passedCount,
    revisedCount,
    failedCount,
    passRate: round1((passedCount / totalTasks) * 100),
    effectivePassRate: round1(((passedCount + revisedCount) / totalTasks) * 100),
    avgDuration: round1(totalDuration / totalTasks),
    medianDuration,
    minDuration: durations[0],
    maxDuration: durations[durations.length - 1],
    avgInterventions: round1(totalInterventions / totalTasks),
    zeroInterventionRate: round1((zeroInterventionCount / totalTasks) * 100),
    avgQuality: round1(totalQuality / totalTasks),
  };
}

function createEmptyAgentStat(agent: string): AgentStat {
  return {
    agent,
    taskCount: 0,
    passedCount: 0,
    revisedCount: 0,
    failedCount: 0,
    passRate: 0,
    effectivePassRate: 0,
    avgDuration: 0,
    avgInterventions: 0,
    avgQuality: 0,
    highScoreRate: 0,
    zeroInterventionRate: 0,
    modelsUsed: [],
    strongestTaskTypes: [],
  };
}

export function computeTaskFitMatrix(records: BenchmarkRecord[]): TaskFitRow[] {
  const agents = getUniqueAgents(records);
  const maxDuration = Math.max(
    60,
    ...records.map((r) => r.durationMinutes),
  );

  return TASK_TYPES.map((taskType) => {
    const cells: Record<string, TaskFitCell> = {};
    let recommendedAgent: string | null = null;
    let topScore = -1;

    for (const agent of agents) {
      const matching = records.filter(
        (r) => r.agent === agent && r.taskType === taskType,
      );
      if (matching.length === 0) {
        cells[agent] = {
          agent,
          taskType,
          count: 0,
          avgQuality: 0,
          passRate: 0,
          avgDuration: 0,
          avgInterventions: 0,
          compositeScore: 0,
        };
        continue;
      }

      const count = matching.length;
      const avgQuality =
        matching.reduce((sum, r) => sum + r.qualityScore, 0) / count;
      const passedCount = matching.filter((r) => r.status === 'passed').length;
      const passRate = (passedCount / count) * 100;
      const avgDuration =
        matching.reduce((sum, r) => sum + r.durationMinutes, 0) / count;
      const avgInterventions =
        matching.reduce((sum, r) => sum + r.interventions, 0) / count;

      const speedScore = clamp(
        100 - (avgDuration / (maxDuration * 1.1)) * 85,
        15,
        100,
      );
      const autonomyScore = clamp(100 - avgInterventions * 18, 10, 100);
      const compositeScore = round1(
        avgQuality * 0.45 +
          passRate * 0.3 +
          speedScore * 0.15 +
          autonomyScore * 0.1,
      );

      cells[agent] = {
        agent,
        taskType,
        count,
        avgQuality: round1(avgQuality),
        passRate: round1(passRate),
        avgDuration: round1(avgDuration),
        avgInterventions: round1(avgInterventions),
        compositeScore,
      };

      if (
        compositeScore > topScore ||
        (compositeScore === topScore &&
          recommendedAgent &&
          cells[agent].avgQuality > cells[recommendedAgent].avgQuality)
      ) {
        topScore = compositeScore;
        recommendedAgent = agent;
      }
    }

    return {
      taskType,
      cells,
      recommendedAgent,
      topScore: topScore < 0 ? 0 : topScore,
    };
  });
}

export function computeAgentStats(records: BenchmarkRecord[]): AgentStat[] {
  const agents = getUniqueAgents(records);
  const matrix = computeTaskFitMatrix(records);

  return agents.map((agent) => {
    const items = records.filter((r) => r.agent === agent);
    if (items.length === 0) return createEmptyAgentStat(agent);

    const taskCount = items.length;
    const passedCount = items.filter((r) => r.status === 'passed').length;
    const revisedCount = items.filter((r) => r.status === 'revised').length;
    const failedCount = items.filter((r) => r.status === 'failed').length;
    const totalDuration = items.reduce((s, r) => s + r.durationMinutes, 0);
    const totalInterventions = items.reduce((s, r) => s + r.interventions, 0);
    const totalQuality = items.reduce((s, r) => s + r.qualityScore, 0);
    const highScoreCount = items.filter((r) => r.qualityScore >= 85).length;
    const zeroInterventionsCount = items.filter(
      (r) => r.interventions === 0,
    ).length;

    const modelsUsed = Array.from(
      new Set(items.map((r) => r.model.trim()).filter(Boolean)),
    );

    const ledTaskTypes = matrix
      .filter((row) => row.recommendedAgent === agent)
      .map((row) => row.taskType);

    const strongestTaskTypes =
      ledTaskTypes.length > 0
        ? ledTaskTypes.slice(0, 2)
        : TASK_TYPES.map((taskType) => ({
            taskType,
            cell: matrix.find((m) => m.taskType === taskType)?.cells[agent],
          }))
            .filter((entry) => entry.cell && entry.cell.count > 0)
            .sort(
              (a, b) =>
                (b.cell?.compositeScore ?? 0) - (a.cell?.compositeScore ?? 0),
            )
            .slice(0, 2)
            .map((entry) => entry.taskType);

    return {
      agent,
      taskCount,
      passedCount,
      revisedCount,
      failedCount,
      passRate: round1((passedCount / taskCount) * 100),
      effectivePassRate: round1(
        ((passedCount + revisedCount) / taskCount) * 100,
      ),
      avgDuration: round1(totalDuration / taskCount),
      avgInterventions: round1(totalInterventions / taskCount),
      avgQuality: round1(totalQuality / taskCount),
      highScoreRate: round1((highScoreCount / taskCount) * 100),
      zeroInterventionRate: round1((zeroInterventionsCount / taskCount) * 100),
      modelsUsed,
      strongestTaskTypes,
    };
  });
}

function formatDelta(
  diff: number,
  unit: string,
  lowerIsBetter = false,
): { deltaLabel: string; winner: 'A' | 'B' | 'tie' } {
  const abs = Math.abs(round1(diff));
  if (abs < 0.05) {
    return { deltaLabel: '持平', winner: 'tie' };
  }
  const aBetter = lowerIsBetter ? diff < 0 : diff > 0;
  const sign = diff > 0 ? '+' : '-';
  return {
    deltaLabel: `${sign}${abs}${unit}`,
    winner: aBetter ? 'A' : 'B',
  };
}

export function computeComparison(
  records: BenchmarkRecord[],
  agentA: string,
  agentB: string,
): AgentComparisonResult {
  const allStats = computeAgentStats(records);
  const statsA =
    allStats.find((s) => s.agent === agentA) ?? createEmptyAgentStat(agentA);
  const statsB =
    allStats.find((s) => s.agent === agentB) ?? createEmptyAgentStat(agentB);

  const maxDuration = Math.max(
    60,
    ...records.map((r) => r.durationMinutes),
  );

  const calcSpeedScore = (avgDur: number, count: number) =>
    count === 0
      ? 0
      : round1(clamp(100 - (avgDur / (maxDuration * 1.15)) * 85, 12, 100));

  const calcAutonomyScore = (avgInt: number, count: number) =>
    count === 0 ? 0 : round1(clamp(100 - avgInt * 18, 10, 100));

  const radarAxes: RadarAxisPoint[] = [
    {
      key: 'passRate',
      label: '验收通过率',
      scoreA: statsA.passRate,
      scoreB: statsB.passRate,
      rawA: `${statsA.passRate}%`,
      rawB: `${statsB.passRate}%`,
    },
    {
      key: 'avgQuality',
      label: '质量评分',
      scoreA: statsA.avgQuality,
      scoreB: statsB.avgQuality,
      rawA: `${statsA.avgQuality} 分`,
      rawB: `${statsB.avgQuality} 分`,
    },
    {
      key: 'speed',
      label: '交付速度',
      scoreA: calcSpeedScore(statsA.avgDuration, statsA.taskCount),
      scoreB: calcSpeedScore(statsB.avgDuration, statsB.taskCount),
      rawA: statsA.taskCount ? `${statsA.avgDuration} 分钟` : '无数据',
      rawB: statsB.taskCount ? `${statsB.avgDuration} 分钟` : '无数据',
    },
    {
      key: 'autonomy',
      label: '自主程度',
      scoreA: calcAutonomyScore(statsA.avgInterventions, statsA.taskCount),
      scoreB: calcAutonomyScore(statsB.avgInterventions, statsB.taskCount),
      rawA: statsA.taskCount ? `${statsA.avgInterventions} 次` : '无数据',
      rawB: statsB.taskCount ? `${statsB.avgInterventions} 次` : '无数据',
    },
    {
      key: 'highScoreRate',
      label: '高分稳定率',
      scoreA: statsA.highScoreRate,
      scoreB: statsB.highScoreRate,
      rawA: `${statsA.highScoreRate}%`,
      rawB: `${statsB.highScoreRate}%`,
    },
  ];

  const passDelta = formatDelta(statsA.passRate - statsB.passRate, '%');
  const qualityDelta = formatDelta(statsA.avgQuality - statsB.avgQuality, ' 分');
  const durationDelta = formatDelta(
    statsA.avgDuration - statsB.avgDuration,
    ' 分钟',
    true,
  );
  const interventionDelta = formatDelta(
    statsA.avgInterventions - statsB.avgInterventions,
    ' 次',
    true,
  );
  const highScoreDelta = formatDelta(
    statsA.highScoreRate - statsB.highScoreRate,
    '%',
  );

  const kpiDeltas: ComparisonDeltaRow[] = [
    {
      key: 'passRate',
      label: '一次验收通过率',
      valueA: `${statsA.passRate}%`,
      valueB: `${statsB.passRate}%`,
      deltaLabel: passDelta.deltaLabel,
      winner: passDelta.winner,
    },
    {
      key: 'avgQuality',
      label: '平均质量评分',
      valueA: `${statsA.avgQuality} 分`,
      valueB: `${statsB.avgQuality} 分`,
      deltaLabel: qualityDelta.deltaLabel,
      winner: qualityDelta.winner,
    },
    {
      key: 'avgDuration',
      label: '平均单任务耗时（越低越快）',
      valueA: `${statsA.avgDuration} 分钟`,
      valueB: `${statsB.avgDuration} 分钟`,
      deltaLabel: durationDelta.deltaLabel,
      winner: durationDelta.winner,
    },
    {
      key: 'avgInterventions',
      label: '平均人工干预（越少越自主）',
      valueA: `${statsA.avgInterventions} 次`,
      valueB: `${statsB.avgInterventions} 次`,
      deltaLabel: interventionDelta.deltaLabel,
      winner: interventionDelta.winner,
    },
    {
      key: 'highScoreRate',
      label: '高分稳定率（≥85 分）',
      valueA: `${statsA.highScoreRate}%`,
      valueB: `${statsB.highScoreRate}%`,
      deltaLabel: highScoreDelta.deltaLabel,
      winner: highScoreDelta.winner,
    },
  ];

  const matrix = computeTaskFitMatrix(records);
  const highlightsA: TaskType[] = [];
  const highlightsB: TaskType[] = [];

  const categoryBreakdown: CategoryComparisonRow[] = matrix.map((row) => {
    const cellA = row.cells[agentA] ?? {
      agent: agentA,
      taskType: row.taskType,
      count: 0,
      avgQuality: 0,
      passRate: 0,
      avgDuration: 0,
      avgInterventions: 0,
      compositeScore: 0,
    };
    const cellB = row.cells[agentB] ?? {
      agent: agentB,
      taskType: row.taskType,
      count: 0,
      avgQuality: 0,
      passRate: 0,
      avgDuration: 0,
      avgInterventions: 0,
      compositeScore: 0,
    };

    let winner: 'A' | 'B' | 'tie' | 'none' = 'none';
    if (cellA.count === 0 && cellB.count === 0) {
      winner = 'none';
    } else if (cellA.count > 0 && cellB.count === 0) {
      winner = 'A';
      highlightsA.push(row.taskType);
    } else if (cellB.count > 0 && cellA.count === 0) {
      winner = 'B';
      highlightsB.push(row.taskType);
    } else if (Math.abs(cellA.compositeScore - cellB.compositeScore) < 1) {
      winner = 'tie';
    } else if (cellA.compositeScore > cellB.compositeScore) {
      winner = 'A';
      highlightsA.push(row.taskType);
    } else {
      winner = 'B';
      highlightsB.push(row.taskType);
    }

    return {
      taskType: row.taskType,
      cellA,
      cellB,
      winner,
    };
  });

  let executiveVerdict = '';
  if (statsA.taskCount === 0 || statsB.taskCount === 0) {
    executiveVerdict = `当前所选组合中存在暂无评测样本的 Agent，请先补充对应任务记录后再观察完整对比结论。`;
  } else {
    const parts: string[] = [];
    if (qualityDelta.winner === 'A') {
      parts.push(
        `${agentA} 综合质量评分领先 ${Math.abs(round1(statsA.avgQuality - statsB.avgQuality))} 分`,
      );
    } else if (qualityDelta.winner === 'B') {
      parts.push(
        `${agentB} 综合质量评分领先 ${Math.abs(round1(statsA.avgQuality - statsB.avgQuality))} 分`,
      );
    } else {
      parts.push(`${agentA} 与 ${agentB} 平均质量评分基本持平（${statsA.avgQuality} 分）`);
    }

    if (durationDelta.winner === 'A') {
      parts.push(
        `${agentA} 平均交付快 ${Math.abs(round1(statsA.avgDuration - statsB.avgDuration))} 分钟`,
      );
    } else if (durationDelta.winner === 'B') {
      parts.push(
        `${agentB} 平均交付快 ${Math.abs(round1(statsA.avgDuration - statsB.avgDuration))} 分钟`,
      );
    }

    if (interventionDelta.winner === 'A') {
      parts.push(`${agentA} 人工干预更少（均 ${statsA.avgInterventions} 次）`);
    } else if (interventionDelta.winner === 'B') {
      parts.push(`${agentB} 人工干预更少（均 ${statsB.avgInterventions} 次）`);
    }

    const focusA =
      highlightsA.length > 0 ? `${agentA} 更适合 ${highlightsA.join('、')}` : '';
    const focusB =
      highlightsB.length > 0 ? `${agentB} 更适合 ${highlightsB.join('、')}` : '';
    const focusLine = [focusA, focusB].filter(Boolean).join('；');

    executiveVerdict = focusLine
      ? `${parts.join('，')}。按任务类型拆分，${focusLine}。`
      : `${parts.join('，')}。两者在各任务场景下表现接近。`;
  }

  return {
    agentA,
    agentB,
    statsA,
    statsB,
    radarAxes,
    kpiDeltas,
    categoryBreakdown,
    executiveVerdict,
    highlightsA,
    highlightsB,
  };
}

export function filterAndSortRecords(
  records: BenchmarkRecord[],
  filters: RecordFilters,
  sort: SortConfig,
): BenchmarkRecord[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = records.filter((r) => {
    if (filters.agent !== 'all' && r.agent !== filters.agent) return false;
    if (filters.taskType !== 'all' && r.taskType !== filters.taskType)
      return false;
    if (filters.status !== 'all' && r.status !== filters.status) return false;
    if (filters.source === 'simulated' && !r.isSimulated) return false;
    if (filters.source === 'custom' && r.isSimulated) return false;

    if (query) {
      const haystack = [
        r.title,
        r.agent,
        r.model,
        r.taskType,
        r.projectTag,
        r.summary,
        r.notes,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  const dir = sort.direction === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    let cmp = 0;
    switch (sort.field) {
      case 'date':
        cmp = a.date.localeCompare(b.date);
        break;
      case 'qualityScore':
        cmp = a.qualityScore - b.qualityScore;
        break;
      case 'durationMinutes':
        cmp = a.durationMinutes - b.durationMinutes;
        break;
      case 'interventions':
        cmp = a.interventions - b.interventions;
        break;
      case 'status':
        cmp = STATUS_RANK[a.status] - STATUS_RANK[b.status];
        break;
      case 'agent':
        cmp = a.agent.localeCompare(b.agent, 'zh-CN');
        break;
    }

    if (cmp === 0) {
      cmp = a.date.localeCompare(b.date);
    }
    if (cmp === 0) {
      cmp = a.id.localeCompare(b.id);
    }

    return cmp * dir;
  });
}
