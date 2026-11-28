import { SEED_RECORDS } from '../data/seedRecords';
import { TASK_TYPES, type AcceptanceStatus, type BenchmarkRecord, type TaskType } from '../types/benchmark';

export const RECORDS_STORAGE_KEY = 'agent-benchmark-studio:v1:records';
export const COMPARE_STORAGE_KEY = 'agent-benchmark-studio:v1:compare';

function cloneSeedRecords(): BenchmarkRecord[] {
  return SEED_RECORDS.map((r) => ({ ...r }));
}

function isValidTaskType(value: unknown): value is TaskType {
  return typeof value === 'string' && (TASK_TYPES as readonly string[]).includes(value);
}

function isValidStatus(value: unknown): value is AcceptanceStatus {
  return value === 'passed' || value === 'revised' || value === 'failed';
}

function isValidRecord(item: unknown): item is BenchmarkRecord {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.title === 'string' &&
    typeof r.agent === 'string' &&
    typeof r.model === 'string' &&
    isValidTaskType(r.taskType) &&
    typeof r.durationMinutes === 'number' &&
    Number.isFinite(r.durationMinutes) &&
    typeof r.interventions === 'number' &&
    Number.isFinite(r.interventions) &&
    isValidStatus(r.status) &&
    typeof r.qualityScore === 'number' &&
    Number.isFinite(r.qualityScore) &&
    typeof r.date === 'string' &&
    typeof r.projectTag === 'string' &&
    typeof r.summary === 'string' &&
    typeof r.notes === 'string' &&
    typeof r.isSimulated === 'boolean'
  );
}

export function loadRecords(): BenchmarkRecord[] {
  try {
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);
    if (raw === null) {
      const seed = cloneSeedRecords();
      saveRecords(seed);
      return seed;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seed = cloneSeedRecords();
      saveRecords(seed);
      return seed;
    }

    const valid = parsed.filter(isValidRecord);
    if (parsed.length > 0 && valid.length === 0) {
      const seed = cloneSeedRecords();
      saveRecords(seed);
      return seed;
    }

    return valid;
  } catch {
    return cloneSeedRecords();
  }
}

export function saveRecords(records: BenchmarkRecord[]): void {
  try {
    window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetRecordsToSeed(): BenchmarkRecord[] {
  const seed = cloneSeedRecords();
  saveRecords(seed);
  return seed;
}

export function loadComparePair(availableAgents: string[]): [string, string] {
  const fallbackA = availableAgents[0] ?? 'Codex';
  const fallbackB = availableAgents[1] ?? availableAgents[0] ?? 'Antigravity';

  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [fallbackA, fallbackB];
    const parsed: unknown = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      typeof parsed[0] === 'string' &&
      typeof parsed[1] === 'string'
    ) {
      const [a, b] = parsed;
      if (availableAgents.includes(a) && availableAgents.includes(b) && a !== b) {
        return [a, b];
      }
    }
  } catch {
    // ignore malformed storage
  }

  return [fallbackA, fallbackB];
}

export function saveComparePair(pair: [string, string]): void {
  try {
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(pair));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportRecordsAsJson(records: BenchmarkRecord[]): void {
  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Agent Benchmark Studio',
      totalRecords: records.length,
      records,
    },
    null,
    2,
  );
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `agent-benchmark-records-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
