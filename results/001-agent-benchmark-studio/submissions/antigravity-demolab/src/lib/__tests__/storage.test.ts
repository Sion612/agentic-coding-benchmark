import { beforeEach, describe, expect, it } from 'vitest';
import { SEED_RECORDS } from '../../data/seedRecords';
import {
  STORAGE_KEY,
  loadRecords,
  resetToSeedRecords,
  saveRecords,
} from '../storage';

describe('storage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('seeds initial simulated records on first load when storage key is absent', () => {
    const loaded = loadRecords();
    expect(loaded).toHaveLength(SEED_RECORDS.length);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it('preserves user modifications and empty arrays across reloads', () => {
    const customRecord = {
      ...SEED_RECORDS[0],
      id: 'user-added-1',
      title: '自建 GraphQL 限流测试',
      isSimulated: false,
    };
    saveRecords([customRecord]);
    const reloaded = loadRecords();
    expect(reloaded).toHaveLength(1);
    expect(reloaded[0].id).toBe('user-added-1');
    expect(reloaded[0].isSimulated).toBe(false);

    // Explicitly deleting all records must stay empty on reload
    saveRecords([]);
    const reloadedEmpty = loadRecords();
    expect(reloadedEmpty).toHaveLength(0);
  });

  it('falls back cleanly when JSON is corrupted and supports resetting to seed', () => {
    window.localStorage.setItem(STORAGE_KEY, '{corrupted-json');
    const recovered = loadRecords();
    expect(recovered).toHaveLength(SEED_RECORDS.length);

    saveRecords([]);
    const reset = resetToSeedRecords();
    expect(reset).toHaveLength(SEED_RECORDS.length);
    expect(loadRecords()).toHaveLength(SEED_RECORDS.length);
  });
});
