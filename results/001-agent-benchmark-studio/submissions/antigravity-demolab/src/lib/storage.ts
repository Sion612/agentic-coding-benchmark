import { SEED_RECORDS } from '../data/seedRecords';
import type { BenchmarkRecord } from '../types/benchmark';

export const STORAGE_KEY = 'agent_benchmark_studio_records_v1';

function cloneSeedRecords(): BenchmarkRecord[] {
  return SEED_RECORDS.map((record) => ({ ...record }));
}

function isValidRecord(item: unknown): item is BenchmarkRecord {
  if (typeof item !== 'object' || item === null) return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.title === 'string' &&
    typeof r.agentName === 'string' &&
    typeof r.model === 'string' &&
    typeof r.taskType === 'string' &&
    typeof r.durationMinutes === 'number' &&
    typeof r.interventions === 'number' &&
    typeof r.status === 'string' &&
    typeof r.qualityScore === 'number' &&
    typeof r.evaluatedAt === 'string' &&
    typeof r.isSimulated === 'boolean'
  );
}

export function loadRecords(storage: Storage = window.localStorage): BenchmarkRecord[] {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const initial = cloneSeedRecords();
      storage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const fallback = cloneSeedRecords();
      storage.setItem(STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }

    return parsed.filter(isValidRecord);
  } catch {
    const fallback = cloneSeedRecords();
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(fallback));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
    return fallback;
  }
}

export function saveRecords(
  records: BenchmarkRecord[],
  storage: Storage = window.localStorage,
): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetToSeedRecords(
  storage: Storage = window.localStorage,
): BenchmarkRecord[] {
  const fresh = cloneSeedRecords();
  saveRecords(fresh, storage);
  return fresh;
}

export function exportRecordsJson(records: BenchmarkRecord[]): void {
  const payload = JSON.stringify(records, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  const dateStamp = new Date().toISOString().slice(0, 10);
  anchor.download = `agent-benchmark-records-${dateStamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
