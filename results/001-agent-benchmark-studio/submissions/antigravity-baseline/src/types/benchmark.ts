export const TASK_TYPES = [
  'Bug 修复',
  '前端开发',
  '后端开发',
  '安全审查',
  '架构设计',
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export type AcceptanceStatus = 'passed' | 'revised' | 'failed';
export type DataSourceFilter = 'all' | 'simulated' | 'custom';
export type SortField =
  | 'date'
  | 'qualityScore'
  | 'durationMinutes'
  | 'interventions'
  | 'status'
  | 'agent';
export type SortDirection = 'asc' | 'desc';

export type NavTab = 'overview' | 'records' | 'compare';

export interface BenchmarkRecord {
  id: string;
  title: string;
  agent: string;
  model: string;
  taskType: TaskType;
  durationMinutes: number;
  interventions: number;
  status: AcceptanceStatus;
  qualityScore: number;
  date: string;
  projectTag: string;
  summary: string;
  notes: string;
  isSimulated: boolean;
  isModified?: boolean;
}

export interface RecordFilters {
  search: string;
  agent: string;
  taskType: string;
  status: string;
  source: DataSourceFilter;
}

export interface SortConfig {
  field: SortField;
  direction: SortDirection;
}
