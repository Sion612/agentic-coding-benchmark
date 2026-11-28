import { describe, expect, it } from 'vitest';
import { SEED_RECORDS } from '../../data/seedRecords';
import {
  computeAgentSummaries,
  computeCapabilityMatrix,
  computeComparison,
  computeDynamicInsights,
  computeOverviewMetrics,
  getUniqueAgents,
} from '../analytics';
import { DEFAULT_FILTER_CRITERIA, filterAndSortRecords } from '../filters';
import type { BenchmarkRecord } from '../../types/benchmark';

describe('analytics', () => {
  it('computes overview metrics dynamically without NaN on empty array', () => {
    const empty = computeOverviewMetrics([]);
    expect(empty.totalCount).toBe(0);
    expect(empty.passRate).toBe(0);
    expect(empty.avgDuration).toBe(0);
    expect(empty.avgInterventions).toBe(0);
    expect(empty.avgQualityScore).toBe(0);
    expect(Number.isNaN(empty.passRate)).toBe(false);
  });

  it('seed records include at least 18 explicitly simulated entries covering 3 agents and all 5 task types', () => {
    expect(SEED_RECORDS.length).toBeGreaterThanOrEqual(18);
    expect(SEED_RECORDS.every((r) => r.isSimulated)).toBe(true);

    const agents = getUniqueAgents(SEED_RECORDS);
    expect(agents).toEqual(['Codex', 'Antigravity', 'Claude Code']);

    const matrix = computeCapabilityMatrix(SEED_RECORDS, agents);
    expect(matrix).toHaveLength(5);
    for (const row of matrix) {
      expect(row.recommendedAgent).not.toBeNull();
      for (const cell of row.cells) {
        expect(cell.count).toBeGreaterThan(0);
      }
    }
  });

  it('recomputes metrics dynamically when records are added', () => {
    const base = computeOverviewMetrics(SEED_RECORDS);
    const extra: BenchmarkRecord = {
      ...SEED_RECORDS[0],
      id: 'custom-1',
      status: 'passed',
      durationMinutes: 10,
      interventions: 0,
      qualityScore: 100,
      isSimulated: false,
    };
    const updated = computeOverviewMetrics([...SEED_RECORDS, extra]);
    expect(updated.totalCount).toBe(base.totalCount + 1);
    expect(updated.realCount).toBe(1);
    expect(updated.simulatedCount).toBe(base.simulatedCount);
    expect(updated.avgQualityScore).not.toBe(base.avgQualityScore);
  });

  it('keeps radar axes within [0, 100] and handles zero-sample comparison safely', () => {
    const comparison = computeComparison(
      SEED_RECORDS,
      'Codex',
      'NonExistentAgent',
      'all',
    );
    expect(comparison.summaryA.count).toBeGreaterThan(0);
    expect(comparison.summaryB.count).toBe(0);
    for (const axis of comparison.radarAxes) {
      expect(axis.valueA).toBeGreaterThanOrEqual(0);
      expect(axis.valueA).toBeLessThanOrEqual(100);
      expect(axis.valueB).toBe(0);
      expect(Number.isNaN(axis.valueA)).toBe(false);
    }
  });

  it('produces agent summaries and dynamic insights for all task types', () => {
    const summaries = computeAgentSummaries(SEED_RECORDS);
    expect(summaries).toHaveLength(3);
    const insights = computeDynamicInsights(SEED_RECORDS);
    expect(insights).toHaveLength(5);
  });

  it('filters and sorts records accurately across search, facets, and sort order', () => {
    const oauth = filterAndSortRecords(SEED_RECORDS, {
      ...DEFAULT_FILTER_CRITERIA,
      search: 'OAuth2',
    });
    expect(oauth).toHaveLength(1);
    expect(oauth[0].agentName).toBe('Codex');

    const sortedByScoreAsc = filterAndSortRecords(SEED_RECORDS, {
      ...DEFAULT_FILTER_CRITERIA,
      sortField: 'qualityScore',
      sortDirection: 'asc',
    });
    for (let i = 1; i < sortedByScoreAsc.length; i += 1) {
      expect(sortedByScoreAsc[i].qualityScore).toBeGreaterThanOrEqual(
        sortedByScoreAsc[i - 1].qualityScore,
      );
    }
  });
});
