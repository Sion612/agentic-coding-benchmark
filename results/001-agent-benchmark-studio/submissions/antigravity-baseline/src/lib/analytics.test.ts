import { beforeEach, describe, expect, it } from 'vitest';
import { SEED_RECORDS } from '../data/seedRecords';
import {
  computeAgentStats,
  computeComparison,
  computeOverviewMetrics,
  computeTaskFitMatrix,
  filterAndSortRecords,
  getUniqueAgents,
} from './analytics';
import {
  RECORDS_STORAGE_KEY,
  loadRecords,
  resetRecordsToSeed,
  saveRecords,
} from './storage';
import type { BenchmarkRecord } from '../types/benchmark';

describe('seed dataset invariants', () => {
  it('provides at least 18 simulated records covering all 3 agents and 5 task types', () => {
    expect(SEED_RECORDS.length).toBeGreaterThanOrEqual(18);
    expect(SEED_RECORDS.every((r) => r.isSimulated)).toBe(true);

    const agents = getUniqueAgents(SEED_RECORDS);
    expect(agents).toEqual(['Codex', 'Antigravity', 'Claude Code']);

    const matrix = computeTaskFitMatrix(SEED_RECORDS);
    expect(matrix).toHaveLength(5);
    for (const row of matrix) {
      for (const agent of agents) {
        expect(row.cells[agent].count).toBeGreaterThanOrEqual(1);
      }
      expect(row.recommendedAgent).not.toBeNull();
    }
  });
});

describe('analytics dynamic calculation', () => {
  it('computes overview KPIs accurately from records', () => {
    const sample: BenchmarkRecord[] = [
      {
        id: '1',
        title: 'Task 1',
        agent: 'Codex',
        model: 'gpt-5.3-codex',
        taskType: 'Bug 修复',
        durationMinutes: 10,
        interventions: 0,
        status: 'passed',
        qualityScore: 90,
        date: '2026-11-20',
        projectTag: 'API',
        summary: 's1',
        notes: 'n1',
        isSimulated: false,
      },
      {
        id: '2',
        title: 'Task 2',
        agent: 'Antigravity',
        model: 'Gemini 3.1 Pro',
        taskType: '前端开发',
        durationMinutes: 30,
        interventions: 2,
        status: 'revised',
        qualityScore: 80,
        date: '2026-11-21',
        projectTag: 'Web',
        summary: 's2',
        notes: 'n2',
        isSimulated: true,
      },
      {
        id: '3',
        title: 'Task 3',
        agent: 'Claude Code',
        model: 'Claude Opus 4.6',
        taskType: '安全审查',
        durationMinutes: 20,
        interventions: 1,
        status: 'failed',
        qualityScore: 60,
        date: '2026-11-22',
        projectTag: 'Auth',
        summary: 's3',
        notes: 'n3',
        isSimulated: true,
      },
    ];

    const overview = computeOverviewMetrics(sample);
    expect(overview.totalTasks).toBe(3);
    expect(overview.simulatedCount).toBe(2);
    expect(overview.customCount).toBe(1);
    expect(overview.passRate).toBe(33.3);
    expect(overview.effectivePassRate).toBe(66.7);
    expect(overview.avgDuration).toBe(20);
    expect(overview.medianDuration).toBe(20);
    expect(overview.avgInterventions).toBe(1);
    expect(overview.zeroInterventionRate).toBe(33.3);
    expect(overview.avgQuality).toBe(76.7);
  });

  it('handles empty record lists safely', () => {
    const overview = computeOverviewMetrics([]);
    expect(overview.totalTasks).toBe(0);
    expect(overview.passRate).toBe(0);
    expect(overview.avgDuration).toBe(0);
    expect(overview.avgInterventions).toBe(0);
    expect(overview.avgQuality).toBe(0);
  });

  it('recomputes task-fit leader dynamically when records change', () => {
    const base = SEED_RECORDS.map((r) => ({ ...r }));
    const extraCustom: BenchmarkRecord = {
      id: 'custom-boost',
      title: '超高性能前端架构重构',
      agent: 'Codex',
      model: 'gpt-5.3-codex',
      taskType: '前端开发',
      durationMinutes: 8,
      interventions: 0,
      status: 'passed',
      qualityScore: 100,
      date: '2026-11-27',
      projectTag: 'Design System',
      summary: 'boost',
      notes: 'boost',
      isSimulated: false,
    };

    const boosted = [
      ...base.filter((r) => !(r.agent === 'Codex' && r.taskType === '前端开发')),
      extraCustom,
      { ...extraCustom, id: 'custom-boost-2' },
    ];
    const matrixBefore = computeTaskFitMatrix(base);
    const matrixAfter = computeTaskFitMatrix(boosted);

    const feBefore = matrixBefore.find((r) => r.taskType === '前端开发');
    const feAfter = matrixAfter.find((r) => r.taskType === '前端开发');

    expect(feBefore?.recommendedAgent).toBe('Antigravity');
    expect(feAfter?.recommendedAgent).toBe('Codex');
  });

  it('computes comparison radar and deltas symmetrically', () => {
    const cmp = computeComparison(SEED_RECORDS, 'Codex', 'Claude Code');
    expect(cmp.radarAxes).toHaveLength(5);
    for (const axis of cmp.radarAxes) {
      expect(axis.scoreA).toBeGreaterThanOrEqual(0);
      expect(axis.scoreA).toBeLessThanOrEqual(100);
      expect(axis.scoreB).toBeGreaterThanOrEqual(0);
      expect(axis.scoreB).toBeLessThanOrEqual(100);
    }
    expect(cmp.kpiDeltas).toHaveLength(5);
    expect(cmp.executiveVerdict.length).toBeGreaterThan(10);

    const stats = computeAgentStats(SEED_RECORDS);
    expect(stats).toHaveLength(3);
  });

  it('filters and sorts records accurately', () => {
    const filtered = filterAndSortRecords(
      SEED_RECORDS,
      {
        search: 'SSRF',
        agent: 'all',
        taskType: 'all',
        status: 'all',
        source: 'all',
      },
      { field: 'date', direction: 'desc' },
    );
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('sim-codex-06');

    const sortedByQuality = filterAndSortRecords(
      SEED_RECORDS,
      {
        search: '',
        agent: 'Claude Code',
        taskType: 'all',
        status: 'all',
        source: 'simulated',
      },
      { field: 'qualityScore', direction: 'desc' },
    );
    expect(sortedByQuality).toHaveLength(7);
    expect(sortedByQuality[0].qualityScore).toBeGreaterThanOrEqual(
      sortedByQuality[sortedByQuality.length - 1].qualityScore,
    );
  });
});

describe('localStorage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('seeds initial records when storage is empty and preserves edits/deletions across reloads', () => {
    const initial = loadRecords();
    expect(initial).toHaveLength(SEED_RECORDS.length);

    const customRecord: BenchmarkRecord = {
      id: 'user-1',
      title: '新增接口压测优化',
      agent: 'Antigravity',
      model: 'Gemini 3.1 Pro',
      taskType: '后端开发',
      durationMinutes: 15,
      interventions: 0,
      status: 'passed',
      qualityScore: 96,
      date: '2026-11-27',
      projectTag: '网关',
      summary: '压测',
      notes: '通过',
      isSimulated: false,
    };

    const updated = [customRecord, ...initial];
    saveRecords(updated);

    const reloaded = loadRecords();
    expect(reloaded).toHaveLength(SEED_RECORDS.length + 1);
    expect(reloaded[0].id).toBe('user-1');

    // Deleting all records persists [] rather than silently re-seeding
    saveRecords([]);
    expect(loadRecords()).toEqual([]);

    // Explicit reset restores seed dataset
    const reset = resetRecordsToSeed();
    expect(reset).toHaveLength(SEED_RECORDS.length);
    expect(JSON.parse(window.localStorage.getItem(RECORDS_STORAGE_KEY) || '[]')).toHaveLength(
      SEED_RECORDS.length,
    );
  });
});
