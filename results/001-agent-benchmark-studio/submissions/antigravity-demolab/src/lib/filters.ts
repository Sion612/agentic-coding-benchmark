import {
  STATUS_META,
  type AcceptanceStatus,
  type BenchmarkRecord,
  type DataSourceFilter,
  type SortDirection,
  type SortField,
  type TaskType,
} from '../types/benchmark';

export interface FilterCriteria {
  search: string;
  agent: string;
  taskType: TaskType | 'all';
  status: AcceptanceStatus | 'all';
  source: DataSourceFilter;
  sortField: SortField;
  sortDirection: SortDirection;
}

export const DEFAULT_FILTER_CRITERIA: FilterCriteria = {
  search: '',
  agent: 'all',
  taskType: 'all',
  status: 'all',
  source: 'all',
  sortField: 'evaluatedAt',
  sortDirection: 'desc',
};

export function filterAndSortRecords(
  records: BenchmarkRecord[],
  criteria: FilterCriteria,
): BenchmarkRecord[] {
  const query = criteria.search.trim().toLowerCase();

  const filtered = records.filter((record) => {
    if (criteria.agent !== 'all' && record.agentName !== criteria.agent) {
      return false;
    }
    if (criteria.taskType !== 'all' && record.taskType !== criteria.taskType) {
      return false;
    }
    if (criteria.status !== 'all' && record.status !== criteria.status) {
      return false;
    }
    if (criteria.source === 'simulated' && !record.isSimulated) {
      return false;
    }
    if (criteria.source === 'real' && record.isSimulated) {
      return false;
    }

    if (query.length > 0) {
      const searchable = [
        record.title,
        record.agentName,
        record.model,
        record.taskType,
        record.techStack,
        record.summary,
        record.interventionNotes,
        record.reviewNotes,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const multiplier = criteria.sortDirection === 'asc' ? 1 : -1;

  return [...filtered].sort((a, b) => {
    let comparison = 0;
    switch (criteria.sortField) {
      case 'evaluatedAt':
        comparison = a.evaluatedAt.localeCompare(b.evaluatedAt);
        if (comparison === 0) {
          comparison = a.createdAt.localeCompare(b.createdAt);
        }
        break;
      case 'qualityScore':
        comparison = a.qualityScore - b.qualityScore;
        break;
      case 'durationMinutes':
        comparison = a.durationMinutes - b.durationMinutes;
        break;
      case 'interventions':
        comparison = a.interventions - b.interventions;
        break;
      case 'status':
        comparison =
          STATUS_META[a.status].order - STATUS_META[b.status].order;
        break;
    }
    return comparison * multiplier;
  });
}
