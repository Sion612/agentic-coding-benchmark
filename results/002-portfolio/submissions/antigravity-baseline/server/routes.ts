import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import express, { type Express } from 'express';
import { getDbPath, openDatabase, resolveProjectRoot, withTransaction } from './db.js';
import { ensureSeeded, clearToEmptyPortfolio, seedDemoData } from './seed.js';
import { getOverviewPayload, readSettings } from './analytics.js';
import { refreshLiveQuotes } from './quotes.js';
import type {
  Asset,
  AssetClass,
  BenchmarkCode,
  ChartRange,
  Currency,
  Market,
  Portfolio,
  Transaction,
  TransactionType,
  WatchlistItem,
} from '../shared/types.js';

function genId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

const VALID_TX_TYPES = new Set<TransactionType>([
  'BUY',
  'SELL',
  'DIVIDEND',
  'DEPOSIT',
  'WITHDRAW',
  'FEE',
  'SPLIT',
]);
const VALID_CCYS = new Set<Currency>(['CNY', 'USD', 'HKD', 'EUR', 'JPY']);
const VALID_CLASSES = new Set<AssetClass>([
  'EQUITY',
  'ETF',
  'FUND',
  'BOND',
  'CRYPTO',
  'COMMODITY',
  'CASH',
]);
const VALID_MARKETS = new Set<Market>(['CN', 'HK', 'US', 'GLOBAL', 'CRYPTO']);

export function createApp(customDb?: DatabaseSync): { app: Express; db: DatabaseSync } {
  const db = customDb ?? openDatabase();
  ensureSeeded(db);

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      dbPath: getDbPath(),
      timestamp: new Date().toISOString(),
    });
  });

  // Overview
  app.get('/api/overview', (req, res) => {
    const portfolioId = typeof req.query.portfolioId === 'string' ? req.query.portfolioId : 'ALL';
    const range = (typeof req.query.range === 'string' ? req.query.range : 'ALL') as ChartRange;
    const benchmark =
      typeof req.query.benchmark === 'string' && req.query.benchmark
        ? (req.query.benchmark as BenchmarkCode)
        : undefined;

    const payload = getOverviewPayload(db, { portfolioId, range, benchmark });
    res.json(payload);
  });

  // Portfolios CRUD
  app.get('/api/portfolios', (_req, res) => {
    const rows = db.prepare(`SELECT * FROM portfolios ORDER BY created_at ASC`).all();
    res.json(rows);
  });

  app.post('/api/portfolios', (req, res) => {
    const { name, description = '', color = '#2563EB', benchmark = 'CSI300' } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: '账户名称不能为空' });
      return;
    }
    const id = genId('p');
    const created_at = new Date().toISOString();
    db.prepare(
      `INSERT INTO portfolios (id, name, description, color, benchmark, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, name.trim(), String(description), String(color), String(benchmark), created_at);

    const created = db.prepare(`SELECT * FROM portfolios WHERE id = ?`).get(id);
    res.status(201).json(created);
  });

  app.put('/api/portfolios/:id', (req, res) => {
    const { id } = req.params;
    const existing = db.prepare(`SELECT * FROM portfolios WHERE id = ?`).get(id) as Portfolio | undefined;
    if (!existing) {
      res.status(404).json({ error: '账户不存在' });
      return;
    }
    const {
      name = existing.name,
      description = existing.description,
      color = existing.color,
      benchmark = existing.benchmark,
    } = req.body ?? {};

    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: '账户名称不能为空' });
      return;
    }

    db.prepare(
      `UPDATE portfolios SET name = ?, description = ?, color = ?, benchmark = ? WHERE id = ?`
    ).run(name.trim(), String(description), String(color), String(benchmark), id);

    res.json(db.prepare(`SELECT * FROM portfolios WHERE id = ?`).get(id));
  });

  app.delete('/api/portfolios/:id', (req, res) => {
    const { id } = req.params;
    const countRow = db.prepare(`SELECT COUNT(*) as cnt FROM portfolios`).get() as { cnt: number };
    if (countRow.cnt <= 1) {
      res.status(400).json({ error: '至少保留一个投资账户，无法删除最后一个账户' });
      return;
    }
    const info = db.prepare(`DELETE FROM portfolios WHERE id = ?`).run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: '账户不存在' });
      return;
    }
    res.json({ ok: true });
  });

  // Assets CRUD & Batch Price Update
  app.get('/api/assets', (_req, res) => {
    const rows = db.prepare(`SELECT * FROM assets ORDER BY symbol ASC`).all();
    res.json(rows);
  });

  app.post('/api/assets', (req, res) => {
    const {
      symbol,
      name,
      asset_class = 'EQUITY',
      market = 'CN',
      currency = 'CNY',
      sector = '其他',
      current_price = 0,
      previous_close,
      notes = '',
    } = req.body ?? {};

    if (typeof symbol !== 'string' || !symbol.trim()) {
      res.status(400).json({ error: '标的代码不能为空' });
      return;
    }
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: '标的名称不能为空' });
      return;
    }
    const normSymbol = symbol.trim().toUpperCase();
    const existing = db.prepare(`SELECT * FROM assets WHERE symbol = ?`).get(normSymbol);
    if (existing) {
      res.status(400).json({ error: `标的代码 ${normSymbol} 已存在` });
      return;
    }

    const cls = VALID_CLASSES.has(asset_class) ? asset_class : 'EQUITY';
    const mkt = VALID_MARKETS.has(market) ? market : 'CN';
    const ccy = VALID_CCYS.has(currency) ? currency : 'CNY';
    const px = Number(current_price) || 0;
    const prev = previous_close !== undefined ? Number(previous_close) || px : px;
    const id = genId('a');
    const nowIso = new Date().toISOString();

    db.prepare(
      `INSERT INTO assets (id, symbol, name, asset_class, market, currency, sector, current_price, previous_close, price_updated_at, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, normSymbol, name.trim(), cls, mkt, ccy, String(sector || '其他'), px, prev, nowIso, String(notes));

    if (px > 0) {
      db.prepare(
        `INSERT INTO price_history (asset_id, date, close) VALUES (?, ?, ?)
         ON CONFLICT(asset_id, date) DO UPDATE SET close = excluded.close`
      ).run(id, nowIso.slice(0, 10), px);
    }

    res.status(201).json(db.prepare(`SELECT * FROM assets WHERE id = ?`).get(id));
  });

  app.put('/api/assets/prices/batch', (req, res) => {
    const items = req.body?.prices;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: '请提供待更新的价格列表' });
      return;
    }
    const nowIso = new Date().toISOString();
    const today = nowIso.slice(0, 10);

    withTransaction(db, () => {
      const updateStmt = db.prepare(
        `UPDATE assets SET current_price = ?, previous_close = ?, price_updated_at = ? WHERE id = ?`
      );
      const upsertHist = db.prepare(
        `INSERT INTO price_history (asset_id, date, close) VALUES (?, ?, ?)
         ON CONFLICT(asset_id, date) DO UPDATE SET close = excluded.close`
      );
      const getStmt = db.prepare(`SELECT * FROM assets WHERE id = ?`);

      for (const item of items) {
        const asset = getStmt.get(String(item.id)) as Asset | undefined;
        if (!asset) continue;
        const nextPrice = Number(item.current_price);
        if (!Number.isFinite(nextPrice) || nextPrice <= 0) continue;
        const nextPrev =
          item.previous_close !== undefined && Number.isFinite(Number(item.previous_close)) && Number(item.previous_close) > 0
            ? Number(item.previous_close)
            : asset.previous_close || nextPrice;

        updateStmt.run(nextPrice, nextPrev, nowIso, asset.id);
        upsertHist.run(asset.id, today, nextPrice);
      }
    });

    res.json({ ok: true, assets: db.prepare(`SELECT * FROM assets ORDER BY symbol ASC`).all() });
  });

  app.put('/api/assets/:id', (req, res) => {
    const { id } = req.params;
    const existing = db.prepare(`SELECT * FROM assets WHERE id = ?`).get(id) as Asset | undefined;
    if (!existing) {
      res.status(404).json({ error: '标的不存在' });
      return;
    }

    const {
      name = existing.name,
      asset_class = existing.asset_class,
      market = existing.market,
      currency = existing.currency,
      sector = existing.sector,
      current_price = existing.current_price,
      previous_close = existing.previous_close,
      notes = existing.notes,
    } = req.body ?? {};

    const px = Number(current_price);
    const prev = Number(previous_close);
    const nowIso = new Date().toISOString();

    db.prepare(
      `UPDATE assets SET name = ?, asset_class = ?, market = ?, currency = ?, sector = ?, current_price = ?, previous_close = ?, price_updated_at = ?, notes = ? WHERE id = ?`
    ).run(
      String(name).trim() || existing.name,
      VALID_CLASSES.has(asset_class) ? asset_class : existing.asset_class,
      VALID_MARKETS.has(market) ? market : existing.market,
      VALID_CCYS.has(currency) ? currency : existing.currency,
      String(sector || '其他'),
      Number.isFinite(px) && px >= 0 ? px : existing.current_price,
      Number.isFinite(prev) && prev >= 0 ? prev : existing.previous_close,
      nowIso,
      String(notes ?? ''),
      id
    );

    if (Number.isFinite(px) && px > 0) {
      db.prepare(
        `INSERT INTO price_history (asset_id, date, close) VALUES (?, ?, ?)
         ON CONFLICT(asset_id, date) DO UPDATE SET close = excluded.close`
      ).run(id, nowIso.slice(0, 10), px);
    }

    res.json(db.prepare(`SELECT * FROM assets WHERE id = ?`).get(id));
  });

  app.delete('/api/assets/:id', (req, res) => {
    const { id } = req.params;
    const txCount = db
      .prepare(`SELECT COUNT(*) as cnt FROM transactions WHERE asset_id = ?`)
      .get(id) as { cnt: number };
    if (txCount.cnt > 0) {
      res.status(400).json({ error: '该标的尚有关联交易流水，无法直接删除' });
      return;
    }
    const info = db.prepare(`DELETE FROM assets WHERE id = ?`).run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: '标的不存在' });
      return;
    }
    res.json({ ok: true });
  });

  // Transactions CRUD & Batch CSV Import
  app.get('/api/transactions', (req, res) => {
    const portfolioId = typeof req.query.portfolioId === 'string' ? req.query.portfolioId : 'ALL';
    const rows =
      portfolioId && portfolioId !== 'ALL'
        ? db
            .prepare(`SELECT * FROM transactions WHERE portfolio_id = ? ORDER BY trade_date DESC, created_at DESC`)
            .all(portfolioId)
        : db.prepare(`SELECT * FROM transactions ORDER BY trade_date DESC, created_at DESC`).all();
    res.json(rows);
  });

  app.post('/api/transactions', (req, res) => {
    const {
      portfolio_id,
      asset_id = null,
      type,
      trade_date,
      quantity,
      price = 0,
      fee = 0,
      currency = 'CNY',
      affects_cash = 1,
      notes = '',
    } = req.body ?? {};

    if (!portfolio_id || !db.prepare(`SELECT id FROM portfolios WHERE id = ?`).get(portfolio_id)) {
      res.status(400).json({ error: '请选择有效的投资账户' });
      return;
    }
    if (!VALID_TX_TYPES.has(type)) {
      res.status(400).json({ error: '交易类型无效' });
      return;
    }
    if (typeof trade_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(trade_date)) {
      res.status(400).json({ error: '交易日期格式须为 YYYY-MM-DD' });
      return;
    }
    const qty = Number(quantity);
    const px = Number(price);
    const fe = Number(fee);
    if (!Number.isFinite(qty) || qty <= 0) {
      res.status(400).json({ error: '数量或金额必须大于 0' });
      return;
    }
    if (!Number.isFinite(px) || px < 0) {
      res.status(400).json({ error: '成交价格不能为负数' });
      return;
    }
    if (!Number.isFinite(fe) || fe < 0) {
      res.status(400).json({ error: '手续费不能为负数' });
      return;
    }
    if ((type === 'BUY' || type === 'SELL' || type === 'SPLIT') && !asset_id) {
      res.status(400).json({ error: '买入、卖出或拆股必须关联投资标的' });
      return;
    }
    if (asset_id && !db.prepare(`SELECT id FROM assets WHERE id = ?`).get(asset_id)) {
      res.status(400).json({ error: '关联的标的不存在' });
      return;
    }

    const ccy = VALID_CCYS.has(currency) ? currency : 'CNY';
    const id = genId('tx');
    const created_at = new Date().toISOString();

    db.prepare(
      `INSERT INTO transactions (id, portfolio_id, asset_id, type, trade_date, quantity, price, fee, currency, affects_cash, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      portfolio_id,
      asset_id || null,
      type,
      trade_date,
      qty,
      px,
      fe,
      ccy,
      affects_cash ? 1 : 0,
      String(notes ?? ''),
      created_at
    );

    // If asset has 0 current_price, initialize it from this trade price
    if (asset_id && (type === 'BUY' || type === 'SELL') && px > 0) {
      const asset = db.prepare(`SELECT * FROM assets WHERE id = ?`).get(asset_id) as Asset | undefined;
      if (asset && asset.current_price <= 0) {
        db.prepare(`UPDATE assets SET current_price = ?, previous_close = ? WHERE id = ?`).run(
          px,
          px,
          asset_id
        );
      }
    }

    res.status(201).json(db.prepare(`SELECT * FROM transactions WHERE id = ?`).get(id));
  });

  app.put('/api/transactions/:id', (req, res) => {
    const { id } = req.params;
    const existing = db.prepare(`SELECT * FROM transactions WHERE id = ?`).get(id) as Transaction | undefined;
    if (!existing) {
      res.status(404).json({ error: '交易记录不存在' });
      return;
    }

    const {
      portfolio_id = existing.portfolio_id,
      asset_id = existing.asset_id,
      type = existing.type,
      trade_date = existing.trade_date,
      quantity = existing.quantity,
      price = existing.price,
      fee = existing.fee,
      currency = existing.currency,
      affects_cash = existing.affects_cash,
      notes = existing.notes,
    } = req.body ?? {};

    if (!VALID_TX_TYPES.has(type)) {
      res.status(400).json({ error: '交易类型无效' });
      return;
    }
    const qty = Number(quantity);
    const px = Number(price);
    const fe = Number(fee);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(px) || px < 0 || !Number.isFinite(fe) || fe < 0) {
      res.status(400).json({ error: '数量、价格或手续费数值无效' });
      return;
    }

    db.prepare(
      `UPDATE transactions SET portfolio_id = ?, asset_id = ?, type = ?, trade_date = ?, quantity = ?, price = ?, fee = ?, currency = ?, affects_cash = ?, notes = ? WHERE id = ?`
    ).run(
      portfolio_id,
      asset_id || null,
      type,
      trade_date,
      qty,
      px,
      fe,
      VALID_CCYS.has(currency) ? currency : existing.currency,
      affects_cash ? 1 : 0,
      String(notes ?? ''),
      id
    );

    res.json(db.prepare(`SELECT * FROM transactions WHERE id = ?`).get(id));
  });

  app.delete('/api/transactions/:id', (req, res) => {
    const { id } = req.params;
    const info = db.prepare(`DELETE FROM transactions WHERE id = ?`).run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: '交易记录不存在' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/transactions/import', (req, res) => {
    const rows = req.body?.rows;
    const defaultPortfolioId = req.body?.defaultPortfolioId;
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: '没有可导入的有效记录' });
      return;
    }

    let importedCount = 0;
    const nowIso = new Date().toISOString();

    withTransaction(db, () => {
      const portfolios = db.prepare(`SELECT * FROM portfolios`).all() as unknown as Portfolio[];
      const fallbackPortfolioId =
        defaultPortfolioId && portfolios.some((p) => p.id === defaultPortfolioId)
          ? defaultPortfolioId
          : portfolios[0]?.id;

      if (!fallbackPortfolioId) {
        throw new Error('不存在可用的投资账户');
      }

      const portfolioByName = new Map(portfolios.map((p) => [p.name, p.id]));
      const portfolioById = new Map(portfolios.map((p) => [p.id, p.id]));

      const assets = db.prepare(`SELECT * FROM assets`).all() as unknown as Asset[];
      const assetBySymbol = new Map(assets.map((a) => [a.symbol.toUpperCase(), a]));

      const insertAssetStmt = db.prepare(
        `INSERT INTO assets (id, symbol, name, asset_class, market, currency, sector, current_price, previous_close, price_updated_at, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const insertTxStmt = db.prepare(
        `INSERT INTO transactions (id, portfolio_id, asset_id, type, trade_date, quantity, price, fee, currency, affects_cash, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      for (const r of rows) {
        const type = String(r.type || '').toUpperCase() as TransactionType;
        if (!VALID_TX_TYPES.has(type)) continue;

        const pid =
          portfolioById.get(r.portfolio) ||
          portfolioByName.get(r.portfolio) ||
          fallbackPortfolioId;

        let assetId: string | null = null;
        const sym = String(r.symbol || '').trim().toUpperCase();
        const ccy: Currency = VALID_CCYS.has(r.currency) ? r.currency : 'CNY';

        if (sym) {
          let asset = assetBySymbol.get(sym);
          if (!asset) {
            const newId = genId('a');
            const guessMarket: Market =
              sym.endsWith('.SS') || sym.endsWith('.SZ')
                ? 'CN'
                : sym.endsWith('.HK')
                  ? 'HK'
                  : sym.includes('BTC') || sym.includes('ETH')
                    ? 'CRYPTO'
                    : 'US';
            const px = Number(r.price) > 0 ? Number(r.price) : 0;
            asset = {
              id: newId,
              symbol: sym,
              name: String(r.asset_name || sym),
              asset_class: guessMarket === 'CRYPTO' ? 'CRYPTO' : 'EQUITY',
              market: guessMarket,
              currency: ccy,
              sector: '导入标的',
              current_price: px,
              previous_close: px,
              price_updated_at: nowIso,
              notes: '',
            };
            insertAssetStmt.run(
              asset.id,
              asset.symbol,
              asset.name,
              asset.asset_class,
              asset.market,
              asset.currency,
              asset.sector,
              asset.current_price,
              asset.previous_close,
              asset.price_updated_at,
              asset.notes
            );
            assetBySymbol.set(sym, asset);
          }
          assetId = asset.id;
        }

        const qty = Number(r.quantity);
        const px = Number(r.price) || 0;
        const fee = Number(r.fee) || 0;
        if (!Number.isFinite(qty) || qty <= 0) continue;

        insertTxStmt.run(
          genId('tx'),
          pid,
          assetId,
          type,
          String(r.trade_date),
          qty,
          px,
          fee,
          ccy,
          r.affects_cash === 0 ? 0 : 1,
          String(r.notes ?? ''),
          nowIso
        );
        importedCount += 1;
      }
    });

    res.status(201).json({ ok: true, importedCount });
  });

  // FX Rates
  app.get('/api/fx-rates', (_req, res) => {
    res.json(db.prepare(`SELECT * FROM fx_rates ORDER BY currency ASC`).all());
  });

  app.put('/api/fx-rates', (req, res) => {
    const rates = req.body?.rates;
    if (!Array.isArray(rates)) {
      res.status(400).json({ error: '汇率参数格式无效' });
      return;
    }
    const nowIso = new Date().toISOString();
    withTransaction(db, () => {
      const stmt = db.prepare(
        `INSERT INTO fx_rates (currency, rate_to_cny, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(currency) DO UPDATE SET rate_to_cny = excluded.rate_to_cny, updated_at = excluded.updated_at`
      );
      for (const r of rates) {
        if (!VALID_CCYS.has(r.currency)) continue;
        const val = r.currency === 'CNY' ? 1 : Number(r.rate_to_cny);
        if (!Number.isFinite(val) || val <= 0) continue;
        stmt.run(r.currency, val, nowIso);
      }
    });
    res.json(db.prepare(`SELECT * FROM fx_rates ORDER BY currency ASC`).all());
  });

  // Live quotes refresh
  app.post('/api/quotes/refresh', async (_req, res) => {
    const report = await refreshLiveQuotes(db);
    res.json(report);
  });

  // Target Allocations
  app.get('/api/targets', (req, res) => {
    const portfolioId = typeof req.query.portfolioId === 'string' ? req.query.portfolioId : 'ALL';
    const rows = db
      .prepare(`SELECT * FROM target_allocations WHERE portfolio_id = ?`)
      .all(portfolioId);
    res.json(rows);
  });

  app.put('/api/targets', (req, res) => {
    const { portfolioId = 'ALL', targetType = 'ASSET_CLASS', targets } = req.body ?? {};
    if (!Array.isArray(targets)) {
      res.status(400).json({ error: '目标配置参数无效' });
      return;
    }

    withTransaction(db, () => {
      db.prepare(`DELETE FROM target_allocations WHERE portfolio_id = ? AND target_type = ?`).run(
        portfolioId,
        targetType
      );
      const stmt = db.prepare(
        `INSERT INTO target_allocations (id, portfolio_id, target_type, target_key, target_weight) VALUES (?, ?, ?, ?, ?)`
      );
      for (const t of targets) {
        const w = Number(t.target_weight);
        if (!t.target_key || !Number.isFinite(w) || w < 0) continue;
        stmt.run(genId('t'), portfolioId, targetType, String(t.target_key), w);
      }
    });

    res.json(
      db
        .prepare(`SELECT * FROM target_allocations WHERE portfolio_id = ? AND target_type = ?`)
        .all(portfolioId, targetType)
    );
  });

  // Watchlist CRUD
  app.get('/api/watchlist', (_req, res) => {
    res.json(db.prepare(`SELECT * FROM watchlist ORDER BY created_at DESC`).all());
  });

  app.post('/api/watchlist', (req, res) => {
    const {
      symbol,
      name,
      asset_class = 'EQUITY',
      market = 'US',
      currency = 'USD',
      current_price = 0,
      target_price = 0,
      notes = '',
    } = req.body ?? {};

    if (typeof symbol !== 'string' || !symbol.trim() || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: '代码和名称不能为空' });
      return;
    }

    const id = genId('w');
    const created_at = new Date().toISOString();
    db.prepare(
      `INSERT INTO watchlist (id, symbol, name, asset_class, market, currency, current_price, target_price, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      symbol.trim().toUpperCase(),
      name.trim(),
      VALID_CLASSES.has(asset_class) ? asset_class : 'EQUITY',
      VALID_MARKETS.has(market) ? market : 'US',
      VALID_CCYS.has(currency) ? currency : 'USD',
      Number(current_price) || 0,
      Number(target_price) || 0,
      String(notes ?? ''),
      created_at
    );

    res.status(201).json(db.prepare(`SELECT * FROM watchlist WHERE id = ?`).get(id));
  });

  app.put('/api/watchlist/:id', (req, res) => {
    const { id } = req.params;
    const existing = db.prepare(`SELECT * FROM watchlist WHERE id = ?`).get(id) as WatchlistItem | undefined;
    if (!existing) {
      res.status(404).json({ error: '自选标的不存在' });
      return;
    }
    const {
      symbol = existing.symbol,
      name = existing.name,
      asset_class = existing.asset_class,
      market = existing.market,
      currency = existing.currency,
      current_price = existing.current_price,
      target_price = existing.target_price,
      notes = existing.notes,
    } = req.body ?? {};

    db.prepare(
      `UPDATE watchlist SET symbol = ?, name = ?, asset_class = ?, market = ?, currency = ?, current_price = ?, target_price = ?, notes = ? WHERE id = ?`
    ).run(
      String(symbol).trim().toUpperCase(),
      String(name).trim(),
      VALID_CLASSES.has(asset_class) ? asset_class : existing.asset_class,
      VALID_MARKETS.has(market) ? market : existing.market,
      VALID_CCYS.has(currency) ? currency : existing.currency,
      Number(current_price) || 0,
      Number(target_price) || 0,
      String(notes ?? ''),
      id
    );

    res.json(db.prepare(`SELECT * FROM watchlist WHERE id = ?`).get(id));
  });

  app.delete('/api/watchlist/:id', (req, res) => {
    const { id } = req.params;
    const info = db.prepare(`DELETE FROM watchlist WHERE id = ?`).run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: '自选标的不存在' });
      return;
    }
    res.json({ ok: true });
  });

  // Settings
  app.get('/api/settings', (_req, res) => {
    res.json(readSettings(db));
  });

  app.put('/api/settings', (req, res) => {
    const updates = req.body ?? {};
    const allowedKeys = new Set([
      'baseCurrency',
      'theme',
      'colorConvention',
      'costBasisMethod',
      'riskFreeRate',
      'driftThreshold',
      'privacyMode',
      'isDemoData',
    ]);

    withTransaction(db, () => {
      const stmt = db.prepare(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`
      );
      for (const [k, v] of Object.entries(updates)) {
        if (allowedKeys.has(k) && v !== undefined && v !== null) {
          stmt.run(k, String(v));
        }
      }
    });

    res.json(readSettings(db));
  });

  // Backup Export & Restore
  app.get('/api/backup/export', (_req, res) => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      portfolios: db.prepare(`SELECT * FROM portfolios`).all(),
      assets: db.prepare(`SELECT * FROM assets`).all(),
      transactions: db.prepare(`SELECT * FROM transactions`).all(),
      price_history: db.prepare(`SELECT * FROM price_history`).all(),
      benchmark_history: db.prepare(`SELECT * FROM benchmark_history`).all(),
      fx_rates: db.prepare(`SELECT * FROM fx_rates`).all(),
      target_allocations: db.prepare(`SELECT * FROM target_allocations`).all(),
      watchlist: db.prepare(`SELECT * FROM watchlist`).all(),
      settings: db.prepare(`SELECT * FROM settings`).all(),
    };
    res.json(payload);
  });

  app.post('/api/backup/restore', (req, res) => {
    const data = req.body;
    if (!data || !Array.isArray(data.portfolios) || !Array.isArray(data.transactions)) {
      res.status(400).json({ error: '无效的备份文件格式' });
      return;
    }

    withTransaction(db, () => {
      db.exec(`
        DELETE FROM price_history;
        DELETE FROM benchmark_history;
        DELETE FROM transactions;
        DELETE FROM target_allocations;
        DELETE FROM watchlist;
        DELETE FROM assets;
        DELETE FROM portfolios;
        DELETE FROM fx_rates;
        DELETE FROM settings;
      `);

      const insPortfolio = db.prepare(
        `INSERT INTO portfolios (id, name, description, color, benchmark, created_at) VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const p of data.portfolios) {
        insPortfolio.run(p.id, p.name, p.description ?? '', p.color ?? '#2563EB', p.benchmark ?? 'CSI300', p.created_at ?? new Date().toISOString());
      }

      const insAsset = db.prepare(
        `INSERT INTO assets (id, symbol, name, asset_class, market, currency, sector, current_price, previous_close, price_updated_at, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const a of data.assets ?? []) {
        insAsset.run(
          a.id,
          a.symbol,
          a.name,
          a.asset_class,
          a.market,
          a.currency,
          a.sector ?? '其他',
          Number(a.current_price) || 0,
          Number(a.previous_close) || 0,
          a.price_updated_at ?? new Date().toISOString(),
          a.notes ?? ''
        );
      }

      const insTx = db.prepare(
        `INSERT INTO transactions (id, portfolio_id, asset_id, type, trade_date, quantity, price, fee, currency, affects_cash, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const t of data.transactions ?? []) {
        insTx.run(
          t.id,
          t.portfolio_id,
          t.asset_id ?? null,
          t.type,
          t.trade_date,
          Number(t.quantity),
          Number(t.price) || 0,
          Number(t.fee) || 0,
          t.currency,
          t.affects_cash ?? 1,
          t.notes ?? '',
          t.created_at ?? new Date().toISOString()
        );
      }

      const insPrice = db.prepare(`INSERT INTO price_history (asset_id, date, close) VALUES (?, ?, ?)`);
      for (const ph of data.price_history ?? []) {
        insPrice.run(ph.asset_id, ph.date, Number(ph.close));
      }

      const insBench = db.prepare(`INSERT INTO benchmark_history (code, date, close) VALUES (?, ?, ?)`);
      for (const bh of data.benchmark_history ?? []) {
        insBench.run(bh.code, bh.date, Number(bh.close));
      }

      const insFx = db.prepare(`INSERT INTO fx_rates (currency, rate_to_cny, updated_at) VALUES (?, ?, ?)`);
      for (const fx of data.fx_rates ?? []) {
        insFx.run(fx.currency, Number(fx.rate_to_cny), fx.updated_at ?? new Date().toISOString());
      }

      const insTarget = db.prepare(
        `INSERT INTO target_allocations (id, portfolio_id, target_type, target_key, target_weight) VALUES (?, ?, ?, ?, ?)`
      );
      for (const tg of data.target_allocations ?? []) {
        insTarget.run(tg.id, tg.portfolio_id, tg.target_type, tg.target_key, Number(tg.target_weight));
      }

      const insWatch = db.prepare(
        `INSERT INTO watchlist (id, symbol, name, asset_class, market, currency, current_price, target_price, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      for (const w of data.watchlist ?? []) {
        insWatch.run(
          w.id,
          w.symbol,
          w.name,
          w.asset_class,
          w.market,
          w.currency,
          Number(w.current_price) || 0,
          Number(w.target_price) || 0,
          w.notes ?? '',
          w.created_at ?? new Date().toISOString()
        );
      }

      const insSetting = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`);
      for (const s of data.settings ?? []) {
        insSetting.run(s.key, String(s.value));
      }
      insSetting.run('initialized', 'true');
    });

    res.json({ ok: true });
  });

  // Demo Reset & Clear
  app.post('/api/demo/reset', (_req, res) => {
    seedDemoData(db);
    res.json({ ok: true });
  });

  app.post('/api/demo/clear', (_req, res) => {
    clearToEmptyPortfolio(db);
    res.json({ ok: true });
  });

  // Serve built frontend in production
  const distDir = path.join(resolveProjectRoot(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  if (fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(distIndex);
    });
  }

  return { app, db };
}
