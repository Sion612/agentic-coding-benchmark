import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { computePositions } from '../shared/finance.js';
import type {
  AppSettings,
  Asset,
  AssetClass,
  BackupPayload,
  Currency,
  Market,
  Portfolio,
  TargetClassWeight,
  Transaction,
  TransactionType,
} from '../shared/types.js';
import { DEFAULT_SETTINGS, seedDemoDatabase } from './seed.js';

interface PortfolioRow {
  id: string;
  name: string;
  description: string;
  base_currency: string;
  created_at: string;
}

interface AssetRow {
  id: string;
  portfolio_id: string;
  symbol: string;
  name: string;
  asset_class: string;
  sector: string;
  market: string;
  currency: string;
  current_price: number;
  prev_close: number;
  target_weight: number;
  price_source: string;
  price_updated_at: string;
}

interface TxRow {
  id: string;
  portfolio_id: string;
  asset_id: string | null;
  type: string;
  date: string;
  shares: number;
  price: number;
  amount: number;
  fee: number;
  currency: string;
  note: string;
  created_at: string;
}

function mapPortfolio(r: PortfolioRow): Portfolio {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    baseCurrency: r.base_currency as Currency,
    createdAt: r.created_at,
  };
}

function mapAsset(r: AssetRow): Asset {
  return {
    id: r.id,
    portfolioId: r.portfolio_id,
    symbol: r.symbol,
    name: r.name,
    assetClass: r.asset_class as AssetClass,
    sector: r.sector,
    market: r.market as Market,
    currency: r.currency as Currency,
    currentPrice: r.current_price,
    prevClose: r.prev_close,
    targetWeight: r.target_weight,
    priceSource: r.price_source as Asset['priceSource'],
    priceUpdatedAt: r.price_updated_at,
  };
}

function mapTx(r: TxRow): Transaction {
  return {
    id: r.id,
    portfolioId: r.portfolio_id,
    assetId: r.asset_id,
    type: r.type as TransactionType,
    date: r.date,
    shares: r.shares,
    price: r.price,
    amount: r.amount,
    fee: r.fee,
    currency: r.currency as Currency,
    note: r.note,
    createdAt: r.created_at,
  };
}

export function getSettings(db: DatabaseSync): AppSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));

  let fxRates = DEFAULT_SETTINGS.fxRates;
  const rawFx = map.get('fxRates');
  if (rawFx) {
    try {
      const parsed = JSON.parse(rawFx);
      fxRates = {
        CNY: Number(parsed.CNY) || 1,
        USD: Number(parsed.USD) || DEFAULT_SETTINGS.fxRates.USD,
        HKD: Number(parsed.HKD) || DEFAULT_SETTINGS.fxRates.HKD,
      };
    } catch {
      fxRates = DEFAULT_SETTINGS.fxRates;
    }
  }

  return {
    baseCurrency: (map.get('baseCurrency') as Currency) || DEFAULT_SETTINGS.baseCurrency,
    colorConvention:
      (map.get('colorConvention') as AppSettings['colorConvention']) ||
      DEFAULT_SETTINGS.colorConvention,
    theme: (map.get('theme') as AppSettings['theme']) || DEFAULT_SETTINGS.theme,
    riskFreeRate: Number(map.get('riskFreeRate')) || DEFAULT_SETTINGS.riskFreeRate,
    fxRates,
  };
}

export function updateSettings(
  db: DatabaseSync,
  patch: Partial<AppSettings>
): AppSettings {
  const current = getSettings(db);
  const next: AppSettings = {
    baseCurrency: patch.baseCurrency ?? current.baseCurrency,
    colorConvention: patch.colorConvention ?? current.colorConvention,
    theme: patch.theme ?? current.theme,
    riskFreeRate:
      typeof patch.riskFreeRate === 'number' && Number.isFinite(patch.riskFreeRate)
        ? Math.max(0, Math.min(0.2, patch.riskFreeRate))
        : current.riskFreeRate,
    fxRates: patch.fxRates
      ? {
          CNY: 1,
          USD: Number(patch.fxRates.USD) > 0 ? Number(patch.fxRates.USD) : current.fxRates.USD,
          HKD: Number(patch.fxRates.HKD) > 0 ? Number(patch.fxRates.HKD) : current.fxRates.HKD,
        }
      : current.fxRates,
  };

  const upsert = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  upsert.run('baseCurrency', next.baseCurrency);
  upsert.run('colorConvention', next.colorConvention);
  upsert.run('theme', next.theme);
  upsert.run('riskFreeRate', String(next.riskFreeRate));
  upsert.run('fxRates', JSON.stringify(next.fxRates));
  return next;
}

export function listPortfolios(db: DatabaseSync): Portfolio[] {
  const rows = db
    .prepare('SELECT id, name, description, base_currency, created_at FROM portfolios ORDER BY created_at ASC')
    .all() as unknown as PortfolioRow[];
  return rows.map(mapPortfolio);
}

export function getPortfolio(db: DatabaseSync, id: string): Portfolio | null {
  const row = db
    .prepare('SELECT id, name, description, base_currency, created_at FROM portfolios WHERE id = ?')
    .get(id) as unknown as PortfolioRow | undefined;
  return row ? mapPortfolio(row) : null;
}

export function createPortfolio(
  db: DatabaseSync,
  input: { name: string; description?: string; baseCurrency?: Currency }
): Portfolio {
  const id = `pf-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const baseCurrency = input.baseCurrency ?? 'CNY';

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(
      'INSERT INTO portfolios (id, name, description, base_currency, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(id, input.name.trim(), (input.description ?? '').trim(), baseCurrency, now);

    const defaults: Array<[AssetClass, number]> = [
      ['EQUITY', 40],
      ['ETF', 30],
      ['BOND', 15],
      ['GOLD', 10],
      ['ALTERNATIVE', 0],
      ['CASH', 5],
    ];
    const insertWeight = db.prepare(
      'INSERT INTO target_class_weights (portfolio_id, asset_class, target_weight) VALUES (?, ?, ?)'
    );
    for (const [cls, w] of defaults) {
      insertWeight.run(id, cls, w);
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  return getPortfolio(db, id)!;
}

export function updatePortfolio(
  db: DatabaseSync,
  id: string,
  patch: { name?: string; description?: string; baseCurrency?: Currency }
): Portfolio | null {
  const existing = getPortfolio(db, id);
  if (!existing) return null;
  const name = patch.name !== undefined ? patch.name.trim() : existing.name;
  const description = patch.description !== undefined ? patch.description.trim() : existing.description;
  const baseCurrency = patch.baseCurrency ?? existing.baseCurrency;

  db.prepare(
    'UPDATE portfolios SET name = ?, description = ?, base_currency = ? WHERE id = ?'
  ).run(name, description, baseCurrency, id);
  return getPortfolio(db, id);
}

export function deletePortfolio(db: DatabaseSync, id: string): boolean {
  const all = listPortfolios(db);
  if (all.length <= 1) {
    throw new Error('至少需要保留一个投资组合');
  }
  const info = db.prepare('DELETE FROM portfolios WHERE id = ?').run(id);
  return info.changes > 0;
}

export function listAssets(db: DatabaseSync, portfolioId: string): Asset[] {
  const rows = db
    .prepare(
      `SELECT id, portfolio_id, symbol, name, asset_class, sector, market, currency,
              current_price, prev_close, target_weight, price_source, price_updated_at
       FROM assets WHERE portfolio_id = ? ORDER BY symbol ASC`
    )
    .all(portfolioId) as unknown as AssetRow[];
  return rows.map(mapAsset);
}

export function getAsset(db: DatabaseSync, assetId: string): Asset | null {
  const row = db
    .prepare(
      `SELECT id, portfolio_id, symbol, name, asset_class, sector, market, currency,
              current_price, prev_close, target_weight, price_source, price_updated_at
       FROM assets WHERE id = ?`
    )
    .get(assetId) as unknown as AssetRow | undefined;
  return row ? mapAsset(row) : null;
}

export function listTransactions(db: DatabaseSync, portfolioId: string): Transaction[] {
  const rows = db
    .prepare(
      `SELECT id, portfolio_id, asset_id, type, date, shares, price, amount, fee, currency, note, created_at
       FROM transactions WHERE portfolio_id = ? ORDER BY date DESC, created_at DESC`
    )
    .all(portfolioId) as unknown as TxRow[];
  return rows.map(mapTx);
}

export function getTargetClassWeights(
  db: DatabaseSync,
  portfolioId: string
): TargetClassWeight[] {
  const rows = db
    .prepare(
      'SELECT asset_class, target_weight FROM target_class_weights WHERE portfolio_id = ?'
    )
    .all(portfolioId) as Array<{ asset_class: string; target_weight: number }>;

  const allClasses: AssetClass[] = ['EQUITY', 'ETF', 'BOND', 'GOLD', 'ALTERNATIVE', 'CASH'];
  const map = new Map(rows.map((r) => [r.asset_class as AssetClass, r.target_weight]));
  return allClasses.map((cls) => ({
    assetClass: cls,
    targetWeight: map.get(cls) ?? 0,
  }));
}

export function saveTargetWeights(
  db: DatabaseSync,
  portfolioId: string,
  payload: {
    classWeights?: TargetClassWeight[];
    assetWeights?: Array<{ assetId: string; targetWeight: number }>;
  }
): void {
  db.exec('BEGIN IMMEDIATE;');
  try {
    if (payload.classWeights) {
      const upsert = db.prepare(
        'INSERT OR REPLACE INTO target_class_weights (portfolio_id, asset_class, target_weight) VALUES (?, ?, ?)'
      );
      for (const cw of payload.classWeights) {
        upsert.run(portfolioId, cw.assetClass, Math.max(0, Math.min(100, cw.targetWeight)));
      }
    }
    if (payload.assetWeights) {
      const upd = db.prepare(
        'UPDATE assets SET target_weight = ? WHERE id = ? AND portfolio_id = ?'
      );
      for (const aw of payload.assetWeights) {
        upd.run(Math.max(0, Math.min(100, aw.targetWeight)), aw.assetId, portfolioId);
      }
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function updateAsset(
  db: DatabaseSync,
  assetId: string,
  patch: {
    currentPrice?: number;
    prevClose?: number;
    targetWeight?: number;
    name?: string;
    sector?: string;
    assetClass?: AssetClass;
  }
): Asset | null {
  const existing = getAsset(db, assetId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextPrice =
    patch.currentPrice !== undefined && patch.currentPrice > 0
      ? patch.currentPrice
      : existing.currentPrice;
  const nextPrevClose =
    patch.prevClose !== undefined && patch.prevClose > 0
      ? patch.prevClose
      : existing.prevClose;
  const nextTarget =
    patch.targetWeight !== undefined
      ? Math.max(0, Math.min(100, patch.targetWeight))
      : existing.targetWeight;
  const nextName = patch.name?.trim() || existing.name;
  const nextSector = patch.sector?.trim() || existing.sector;
  const nextClass = patch.assetClass ?? existing.assetClass;
  const nextSource =
    patch.currentPrice !== undefined ? 'manual' : existing.priceSource;
  const nextUpdatedAt =
    patch.currentPrice !== undefined ? now : existing.priceUpdatedAt;

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(
      `UPDATE assets
       SET current_price = ?, prev_close = ?, target_weight = ?, name = ?, sector = ?, asset_class = ?,
           price_source = ?, price_updated_at = ?
       WHERE id = ?`
    ).run(
      nextPrice,
      nextPrevClose,
      nextTarget,
      nextName,
      nextSector,
      nextClass,
      nextSource,
      nextUpdatedAt,
      assetId
    );

    if (patch.currentPrice !== undefined && patch.currentPrice > 0) {
      const today = '2026-11-27';
      const maxRow = db
        .prepare('SELECT MAX(date) AS maxDate FROM price_history WHERE symbol = ?')
        .get(existing.symbol) as { maxDate: string | null };
      const targetDate = maxRow.maxDate ?? today;
      db.prepare(
        'INSERT OR REPLACE INTO price_history (symbol, date, close) VALUES (?, ?, ?)'
      ).run(existing.symbol, targetDate, nextPrice);
    }

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  return getAsset(db, assetId);
}

export interface CreateTransactionInput {
  assetId?: string | null;
  newAsset?: {
    symbol: string;
    name: string;
    assetClass: AssetClass;
    sector?: string;
    market: Market;
    currency: Currency;
    currentPrice?: number;
  };
  type: TransactionType;
  date: string;
  shares?: number;
  price?: number;
  amount?: number;
  fee?: number;
  currency: Currency;
  note?: string;
}

function validateTransactionHoldings(
  assets: Asset[],
  transactions: Transaction[],
  settings: AppSettings
): void {
  const result = computePositions(assets, transactions, settings.fxRates, settings.baseCurrency);
  // Also validate chronological sell against running shares
  let running = new Map<string, number>();
  const sorted = [...transactions].sort((a, b) => {
    const d = a.date.localeCompare(b.date);
    if (d !== 0) return d;
    return a.createdAt.localeCompare(b.createdAt);
  });

  for (const tx of sorted) {
    if (!tx.assetId) continue;
    const prev = running.get(tx.assetId) ?? 0;
    if (tx.type === 'BUY') {
      running.set(tx.assetId, prev + tx.shares);
    } else if (tx.type === 'SELL') {
      if (tx.shares > prev + 1e-6) {
        const asset = assets.find((a) => a.id === tx.assetId);
        throw new Error(
          `卖出数量 (${tx.shares}) 超出当前持仓 (${prev.toFixed(2)}) · ${asset?.symbol ?? tx.assetId}`
        );
      }
      running.set(tx.assetId, Math.max(0, prev - tx.shares));
    }
  }
  void result;
}

export function createTransaction(
  db: DatabaseSync,
  portfolioId: string,
  input: CreateTransactionInput
): Transaction {
  const portfolio = getPortfolio(db, portfolioId);
  if (!portfolio) {
    throw new Error('投资组合不存在');
  }

  const settings = getSettings(db);
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    let assetId: string | null = input.assetId ?? null;

    if (input.type === 'BUY' || input.type === 'SELL' || input.type === 'DIVIDEND') {
      if (!assetId && input.newAsset) {
        const cleanSym = input.newAsset.symbol.trim().toUpperCase();
        if (!cleanSym || !input.newAsset.name.trim()) {
          throw new Error('新资产代码和名称不能为空');
        }
        const existingAsset = db
          .prepare('SELECT id FROM assets WHERE portfolio_id = ? AND symbol = ?')
          .get(portfolioId, cleanSym) as { id: string } | undefined;

        if (existingAsset) {
          assetId = existingAsset.id;
        } else {
          assetId = `asset-${crypto.randomUUID().slice(0, 8)}`;
          const seedPrice =
            input.newAsset.currentPrice && input.newAsset.currentPrice > 0
              ? input.newAsset.currentPrice
              : input.price && input.price > 0
              ? input.price
              : 10;
          db.prepare(
            `INSERT INTO assets (
              id, portfolio_id, symbol, name, asset_class, sector, market, currency,
              current_price, prev_close, target_weight, price_source, price_updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            assetId,
            portfolioId,
            cleanSym,
            input.newAsset.name.trim(),
            input.newAsset.assetClass,
            (input.newAsset.sector ?? '自选').trim() || '自选',
            input.newAsset.market,
            input.newAsset.currency,
            seedPrice,
            seedPrice,
            0,
            'manual',
            now
          );
          // Seed initial price history points so charts & valuation work seamlessly
          db.prepare(
            'INSERT OR IGNORE INTO price_history (symbol, date, close) VALUES (?, ?, ?)'
          ).run(cleanSym, input.date, seedPrice);
          db.prepare(
            'INSERT OR IGNORE INTO price_history (symbol, date, close) VALUES (?, ?, ?)'
          ).run(cleanSym, '2026-11-27', seedPrice);
        }
      }

      if (!assetId) {
        throw new Error('请选择或新建交易标的');
      }
    } else {
      assetId = null;
    }

    const shares = input.type === 'BUY' || input.type === 'SELL' ? Number(input.shares ?? 0) : 0;
    const price = input.type === 'BUY' || input.type === 'SELL' ? Number(input.price ?? 0) : 0;
    const fee = Math.max(0, Number(input.fee ?? 0));
    const amount =
      input.amount !== undefined && Number.isFinite(input.amount) && input.amount > 0
        ? Number(input.amount)
        : shares * price;

    if ((input.type === 'BUY' || input.type === 'SELL') && (shares <= 0 || price <= 0)) {
      throw new Error('买入/卖出数量和成交价必须大于 0');
    }
    if (
      (input.type === 'DIVIDEND' || input.type === 'DEPOSIT' || input.type === 'WITHDRAW') &&
      amount <= 0
    ) {
      throw new Error('金额必须大于 0');
    }

    const txId = `tx-${crypto.randomUUID().slice(0, 8)}`;
    const newTx: Transaction = {
      id: txId,
      portfolioId,
      assetId,
      type: input.type,
      date: input.date,
      shares,
      price,
      amount,
      fee,
      currency: input.currency,
      note: (input.note ?? '').trim(),
      createdAt: now,
    };

    const assets = listAssets(db, portfolioId);
    const existingTxs = listTransactions(db, portfolioId);
    validateTransactionHoldings(assets, [...existingTxs, newTx], settings);

    db.prepare(
      `INSERT INTO transactions (
        id, portfolio_id, asset_id, type, date, shares, price, amount, fee, currency, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newTx.id,
      newTx.portfolioId,
      newTx.assetId,
      newTx.type,
      newTx.date,
      newTx.shares,
      newTx.price,
      newTx.amount,
      newTx.fee,
      newTx.currency,
      newTx.note,
      newTx.createdAt
    );

    db.exec('COMMIT;');
    return newTx;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function updateTransaction(
  db: DatabaseSync,
  txId: string,
  patch: Partial<CreateTransactionInput>
): Transaction {
  const row = db
    .prepare(
      `SELECT id, portfolio_id, asset_id, type, date, shares, price, amount, fee, currency, note, created_at
       FROM transactions WHERE id = ?`
    )
    .get(txId) as unknown as TxRow | undefined;

  if (!row) {
    throw new Error('交易记录不存在');
  }

  const existing = mapTx(row);
  const nextType = patch.type ?? existing.type;
  const nextAssetId =
    nextType === 'DEPOSIT' || nextType === 'WITHDRAW'
      ? null
      : patch.assetId !== undefined
      ? patch.assetId
      : existing.assetId;
  const nextShares =
    nextType === 'BUY' || nextType === 'SELL'
      ? patch.shares ?? existing.shares
      : 0;
  const nextPrice =
    nextType === 'BUY' || nextType === 'SELL'
      ? patch.price ?? existing.price
      : 0;
  const nextFee = patch.fee !== undefined ? Math.max(0, patch.fee) : existing.fee;
  const nextAmount =
    patch.amount !== undefined
      ? patch.amount
      : nextType === 'BUY' || nextType === 'SELL'
      ? nextShares * nextPrice
      : existing.amount;
  const nextDate = patch.date ?? existing.date;
  const nextCurrency = patch.currency ?? existing.currency;
  const nextNote = patch.note !== undefined ? patch.note.trim() : existing.note;

  const updated: Transaction = {
    ...existing,
    assetId: nextAssetId,
    type: nextType,
    date: nextDate,
    shares: nextShares,
    price: nextPrice,
    amount: nextAmount,
    fee: nextFee,
    currency: nextCurrency,
    note: nextNote,
  };

  const settings = getSettings(db);
  const assets = listAssets(db, existing.portfolioId);
  const otherTxs = listTransactions(db, existing.portfolioId).filter((t) => t.id !== txId);

  validateTransactionHoldings(assets, [...otherTxs, updated], settings);

  db.prepare(
    `UPDATE transactions
     SET asset_id = ?, type = ?, date = ?, shares = ?, price = ?, amount = ?, fee = ?, currency = ?, note = ?
     WHERE id = ?`
  ).run(
    updated.assetId,
    updated.type,
    updated.date,
    updated.shares,
    updated.price,
    updated.amount,
    updated.fee,
    updated.currency,
    updated.note,
    txId
  );

  return updated;
}

export function deleteTransaction(db: DatabaseSync, txId: string): boolean {
  const row = db
    .prepare('SELECT id, portfolio_id FROM transactions WHERE id = ?')
    .get(txId) as { id: string; portfolio_id: string } | undefined;
  if (!row) return false;

  const settings = getSettings(db);
  const assets = listAssets(db, row.portfolio_id);
  const remaining = listTransactions(db, row.portfolio_id).filter((t) => t.id !== txId);
  validateTransactionHoldings(assets, remaining, settings);

  const info = db.prepare('DELETE FROM transactions WHERE id = ?').run(txId);
  return info.changes > 0;
}

export function exportBackup(db: DatabaseSync): BackupPayload {
  const settings = getSettings(db);
  const portfolios = listPortfolios(db);
  const assets = (
    db
      .prepare(
        `SELECT id, portfolio_id, symbol, name, asset_class, sector, market, currency,
                current_price, prev_close, target_weight, price_source, price_updated_at
         FROM assets`
      )
      .all() as unknown as AssetRow[]
  ).map(mapAsset);

  const targetClassWeights = (
    db
      .prepare('SELECT portfolio_id, asset_class, target_weight FROM target_class_weights')
      .all() as Array<{ portfolio_id: string; asset_class: string; target_weight: number }>
  ).map((r) => ({
    portfolioId: r.portfolio_id,
    assetClass: r.asset_class as AssetClass,
    targetWeight: r.target_weight,
  }));

  const transactions = (
    db
      .prepare(
        `SELECT id, portfolio_id, asset_id, type, date, shares, price, amount, fee, currency, note, created_at
         FROM transactions`
      )
      .all() as unknown as TxRow[]
  ).map(mapTx);

  const priceHistory = db
    .prepare('SELECT symbol, date, close FROM price_history ORDER BY symbol, date')
    .all() as Array<{ symbol: string; date: string; close: number }>;

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    portfolios,
    assets,
    targetClassWeights,
    transactions,
    priceHistory,
  };
}

export function restoreBackup(db: DatabaseSync, payload: BackupPayload): void {
  if (!payload || !Array.isArray(payload.portfolios) || payload.portfolios.length === 0) {
    throw new Error('备份文件格式无效：缺少投资组合数据');
  }

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.exec(`
      DELETE FROM transactions;
      DELETE FROM target_class_weights;
      DELETE FROM assets;
      DELETE FROM portfolios;
      DELETE FROM price_history;
      DELETE FROM settings;
    `);

    const upsertSetting = db.prepare(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)'
    );
    const s = payload.settings ?? DEFAULT_SETTINGS;
    upsertSetting.run('baseCurrency', s.baseCurrency ?? 'CNY');
    upsertSetting.run('colorConvention', s.colorConvention ?? 'cn');
    upsertSetting.run('theme', s.theme ?? 'light');
    upsertSetting.run('riskFreeRate', String(s.riskFreeRate ?? 0.025));
    upsertSetting.run('fxRates', JSON.stringify(s.fxRates ?? DEFAULT_SETTINGS.fxRates));

    const insertPf = db.prepare(
      'INSERT INTO portfolios (id, name, description, base_currency, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    for (const pf of payload.portfolios) {
      insertPf.run(pf.id, pf.name, pf.description ?? '', pf.baseCurrency ?? 'CNY', pf.createdAt);
    }

    const insertAsset = db.prepare(`
      INSERT INTO assets (
        id, portfolio_id, symbol, name, asset_class, sector, market, currency,
        current_price, prev_close, target_weight, price_source, price_updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of payload.assets ?? []) {
      insertAsset.run(
        a.id,
        a.portfolioId,
        a.symbol,
        a.name,
        a.assetClass,
        a.sector,
        a.market,
        a.currency,
        a.currentPrice,
        a.prevClose,
        a.targetWeight,
        a.priceSource,
        a.priceUpdatedAt
      );
    }

    const insertWeight = db.prepare(
      'INSERT INTO target_class_weights (portfolio_id, asset_class, target_weight) VALUES (?, ?, ?)'
    );
    for (const w of payload.targetClassWeights ?? []) {
      insertWeight.run(w.portfolioId, w.assetClass, w.targetWeight);
    }

    const insertTx = db.prepare(`
      INSERT INTO transactions (
        id, portfolio_id, asset_id, type, date, shares, price, amount, fee, currency, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of payload.transactions ?? []) {
      insertTx.run(
        t.id,
        t.portfolioId,
        t.assetId,
        t.type,
        t.date,
        t.shares,
        t.price,
        t.amount,
        t.fee,
        t.currency,
        t.note ?? '',
        t.createdAt
      );
    }

    const insertPrice = db.prepare(
      'INSERT OR REPLACE INTO price_history (symbol, date, close) VALUES (?, ?, ?)'
    );
    for (const p of payload.priceHistory ?? []) {
      insertPrice.run(p.symbol, p.date, p.close);
    }

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function resetDemo(db: DatabaseSync): void {
  seedDemoDatabase(db, true);
}
