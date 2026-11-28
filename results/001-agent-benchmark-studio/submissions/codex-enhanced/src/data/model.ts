export const TASK_TYPES = ['Bug 修复', '前端开发', '后端开发', '安全审查', '架构设计'] as const;
export const STATUSES = ['通过', '未通过', '待验收'] as const;

export type TaskType = (typeof TASK_TYPES)[number];
export type Status = (typeof STATUSES)[number];

export interface BenchmarkRecord {
  id: string;
  title: string;
  agent: string;
  model: string;
  type: TaskType;
  duration: number;
  interventions: number;
  status: Status;
  score: number;
  date: string;
  notes: string;
  isSample: boolean;
}

export function formatLocalDate(date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return [year, month, day].join('-');
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function isBenchmarkRecord(value: unknown): value is BenchmarkRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<Record<keyof BenchmarkRecord, unknown>>;
  return hasText(record.id) && hasText(record.title) && hasText(record.agent) && hasText(record.model)
    && TASK_TYPES.some(type => type === record.type)
    && STATUSES.some(status => status === record.status)
    && isNonNegative(record.duration)
    && isNonNegative(record.interventions) && Number.isSafeInteger(record.interventions)
    && isNonNegative(record.score) && record.score <= 100
    && isCalendarDate(record.date) && typeof record.notes === 'string' && typeof record.isSample === 'boolean';
}

export function summarize(records: readonly BenchmarkRecord[]) {
  const count = records.length;
  const passed = records.filter(record => record.status === '通过').length;
  const reviewed = records.filter(record => record.status !== '待验收').length;
  const average = (key: 'duration' | 'interventions' | 'score'): number | null => {
    if (!count) return null;
    const total = records.reduce((sum, record) => sum + record[key], 0);
    if (Number.isFinite(total)) return total / count;
    // A finite duration may be large enough for its sum to overflow.
    return records.reduce((mean, record, i) => mean + (record[key] - mean) / (i + 1), 0);
  };

  return {
    count,
    agentCount: new Set(records.map(record => record.agent)).size,
    passed,
    reviewed,
    passRate: reviewed ? 100 * passed / reviewed : null,
    avgDuration: average('duration'),
    avgInterventions: average('interventions'),
    avgScore: average('score'),
  };
}
