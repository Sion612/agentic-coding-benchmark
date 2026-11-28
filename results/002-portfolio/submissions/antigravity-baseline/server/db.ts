import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function resolveProjectRoot(): string {
  // Works both from server/ (tsx) and dist-server/server/ (compiled JS)
  const candidate = path.resolve(__dirname, '..');
  if (fs.existsSync(path.join(candidate, 'package.json'))) {
    return candidate;
  }
  return path.resolve(__dirname, '..', '..');
}

export function getDbPath(): string {
  if (process.env.FOLIODESK_DB_PATH) {
    return path.resolve(process.env.FOLIODESK_DB_PATH);
  }
  return path.join(resolveProjectRoot(), 'data', 'foliodesk.db');
}

export function openDatabase(customPath?: string): DatabaseSync {
  const dbPath = customPath ?? getDbPath();
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  return db;
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS portfolios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT '#2563EB',
      benchmark TEXT NOT NULL DEFAULT 'CSI300',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      symbol TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      asset_class TEXT NOT NULL,
      market TEXT NOT NULL,
      currency TEXT NOT NULL,
      sector TEXT NOT NULL DEFAULT '其他',
      current_price REAL NOT NULL DEFAULT 0,
      previous_close REAL NOT NULL DEFAULT 0,
      price_updated_at TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      portfolio_id TEXT NOT NULL,
      asset_id TEXT,
      type TEXT NOT NULL,
      trade_date TEXT NOT NULL,
      quantity REAL NOT NULL,
      price REAL NOT NULL,
      fee REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL,
      affects_cash INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
      FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS price_history (
      asset_id TEXT NOT NULL,
      date TEXT NOT NULL,
      close REAL NOT NULL,
      PRIMARY KEY (asset_id, date),
      FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS benchmark_history (
      code TEXT NOT NULL,
      date TEXT NOT NULL,
      close REAL NOT NULL,
      PRIMARY KEY (code, date)
    );

    CREATE TABLE IF NOT EXISTS fx_rates (
      currency TEXT PRIMARY KEY,
      rate_to_cny REAL NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS target_allocations (
      id TEXT PRIMARY KEY,
      portfolio_id TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_key TEXT NOT NULL,
      target_weight REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS watchlist (
      id TEXT PRIMARY KEY,
      symbol TEXT NOT NULL,
      name TEXT NOT NULL,
      asset_class TEXT NOT NULL,
      market TEXT NOT NULL,
      currency TEXT NOT NULL,
      current_price REAL NOT NULL DEFAULT 0,
      target_price REAL NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tx_portfolio_date ON transactions(portfolio_id, trade_date);
    CREATE INDEX IF NOT EXISTS idx_tx_asset ON transactions(asset_id);
    CREATE INDEX IF NOT EXISTS idx_price_asset_date ON price_history(asset_id, date);
  `);
}

export function withTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}
