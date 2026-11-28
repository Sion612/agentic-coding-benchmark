import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function resolveProjectRoot(): string {
  // Walk upward from __dirname until package.json is found
  let dir = __dirname;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, 'package.json'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

export function getDefaultDbPath(): string {
  const root = resolveProjectRoot();
  return path.join(root, 'data', 'portfolio.db');
}

export function openDatabase(customDbPath?: string): DatabaseSync {
  const dbPath = customDbPath ?? process.env.HENGCE_DB_PATH ?? getDefaultDbPath();

  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS portfolios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      base_currency TEXT NOT NULL DEFAULT 'CNY',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      portfolio_id TEXT NOT NULL,
      symbol TEXT NOT NULL,
      name TEXT NOT NULL,
      asset_class TEXT NOT NULL,
      sector TEXT NOT NULL DEFAULT '综合',
      market TEXT NOT NULL DEFAULT 'CN',
      currency TEXT NOT NULL DEFAULT 'CNY',
      current_price REAL NOT NULL DEFAULT 0,
      prev_close REAL NOT NULL DEFAULT 0,
      target_weight REAL NOT NULL DEFAULT 0,
      price_source TEXT NOT NULL DEFAULT 'manual',
      price_updated_at TEXT NOT NULL,
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS target_class_weights (
      portfolio_id TEXT NOT NULL,
      asset_class TEXT NOT NULL,
      target_weight REAL NOT NULL DEFAULT 0,
      PRIMARY KEY (portfolio_id, asset_class),
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      portfolio_id TEXT NOT NULL,
      asset_id TEXT,
      type TEXT NOT NULL,
      date TEXT NOT NULL,
      shares REAL NOT NULL DEFAULT 0,
      price REAL NOT NULL DEFAULT 0,
      amount REAL NOT NULL DEFAULT 0,
      fee REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'CNY',
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
      FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS price_history (
      symbol TEXT NOT NULL,
      date TEXT NOT NULL,
      close REAL NOT NULL,
      PRIMARY KEY (symbol, date)
    );

    CREATE INDEX IF NOT EXISTS idx_tx_portfolio_date ON transactions(portfolio_id, date);
    CREATE INDEX IF NOT EXISTS idx_assets_portfolio ON assets(portfolio_id);
    CREATE INDEX IF NOT EXISTS idx_price_symbol_date ON price_history(symbol, date);
  `);

  return db;
}
