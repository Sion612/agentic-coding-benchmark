import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type {
  AssetClass,
  BackupPayload,
  BenchmarkCode,
  Currency,
  TimeRange,
} from '../shared/types.js';
import { buildPortfolioSnapshot } from './analyticsService.js';
import { openDatabase, resolveProjectRoot } from './db.js';
import { refreshPortfolioQuotes } from './quoteService.js';
import {
  createPortfolio,
  createTransaction,
  deletePortfolio,
  deleteTransaction,
  exportBackup,
  getSettings,
  listAssets,
  listPortfolios,
  listTransactions,
  resetDemo,
  restoreBackup,
  saveTargetWeights,
  updateAsset,
  updatePortfolio,
  updateSettings,
  updateTransaction,
  type CreateTransactionInput,
} from './repository.js';
import { seedDemoDatabase } from './seed.js';

export function createApp(customDbPath?: string): {
  app: express.Express;
  db: DatabaseSync;
} {
  const db = openDatabase(customDbPath);
  seedDemoDatabase(db);

  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const settings = getSettings(db);
    const portfolios = listPortfolios(db);
    res.json({
      settings,
      portfolios,
      defaultPortfolioId: portfolios[0]?.id ?? null,
    });
  });

  app.get('/api/settings', (_req: Request, res: Response) => {
    res.json(getSettings(db));
  });

  app.patch('/api/settings', (req: Request, res: Response) => {
    try {
      const updated = updateSettings(db, req.body ?? {});
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/portfolios/:id/snapshot', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const range = (req.query.range as TimeRange) || 'ALL';
      const benchmark = (req.query.benchmark as BenchmarkCode) || 'BALANCED6040';
      const baseCurrency = req.query.baseCurrency as Currency | undefined;
      const snapshot = buildPortfolioSnapshot(db, id, range, benchmark, baseCurrency);
      res.json(snapshot);
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  });

  app.post('/api/portfolios', (req: Request, res: Response) => {
    try {
      const { name, description, baseCurrency } = req.body ?? {};
      if (!name || !String(name).trim()) {
        res.status(400).json({ error: '组合名称不能为空' });
        return;
      }
      const created = createPortfolio(db, {
        name: String(name),
        description: description ? String(description) : '',
        baseCurrency: baseCurrency as Currency | undefined,
      });
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.patch('/api/portfolios/:id', (req: Request, res: Response) => {
    try {
      const updated = updatePortfolio(db, String(req.params.id), req.body ?? {});
      if (!updated) {
        res.status(404).json({ error: '组合不存在' });
        return;
      }
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/portfolios/:id', (req: Request, res: Response) => {
    try {
      const deleted = deletePortfolio(db, String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: '组合不存在' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/portfolios/:id/assets', (req: Request, res: Response) => {
    res.json(listAssets(db, String(req.params.id)));
  });

  app.patch('/api/assets/:assetId', (req: Request, res: Response) => {
    try {
      const updated = updateAsset(db, String(req.params.assetId), req.body ?? {});
      if (!updated) {
        res.status(404).json({ error: '资产标的不存在' });
        return;
      }
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/portfolios/:id/transactions', (req: Request, res: Response) => {
    res.json(listTransactions(db, String(req.params.id)));
  });

  app.post('/api/portfolios/:id/transactions', (req: Request, res: Response) => {
    try {
      const tx = createTransaction(
        db,
        String(req.params.id),
        req.body as CreateTransactionInput
      );
      res.status(201).json(tx);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/transactions/:txId', (req: Request, res: Response) => {
    try {
      const updated = updateTransaction(
        db,
        String(req.params.txId),
        req.body as Partial<CreateTransactionInput>
      );
      res.json(updated);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/transactions/:txId', (req: Request, res: Response) => {
    try {
      const ok = deleteTransaction(db, String(req.params.txId));
      if (!ok) {
        res.status(404).json({ error: '交易记录不存在' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/portfolios/:id/transactions/import', (req: Request, res: Response) => {
    const portfolioId = String(req.params.id);
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (rows.length === 0) {
      res.status(400).json({ error: '未提供可导入的交易记录' });
      return;
    }

    const existingAssets = listAssets(db, portfolioId);
    const symbolToId = new Map(existingAssets.map((a) => [a.symbol.toUpperCase(), a.id]));
    const imported: string[] = [];
    const errors: Array<{ row: number; error: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      try {
        const sym = r.symbol ? String(r.symbol).trim().toUpperCase() : '';
        const assetId = sym ? symbolToId.get(sym) : undefined;

        const created = createTransaction(db, portfolioId, {
          assetId: assetId ?? null,
          newAsset:
            !assetId && sym
              ? {
                  symbol: sym,
                  name: String(r.name || sym),
                  assetClass: (r.assetClass as AssetClass) || 'EQUITY',
                  sector: r.sector ? String(r.sector) : '自选',
                  market: r.market || (sym.endsWith('.HK') ? 'HK' : sym.endsWith('.SH') || sym.endsWith('.SZ') ? 'CN' : 'US'),
                  currency: (r.currency as Currency) || 'CNY',
                  currentPrice: Number(r.price) || 10,
                }
              : undefined,
          type: r.type,
          date: String(r.date),
          shares: Number(r.shares) || 0,
          price: Number(r.price) || 0,
          amount: Number(r.amount) || 0,
          fee: Number(r.fee) || 0,
          currency: (r.currency as Currency) || 'CNY',
          note: r.note ? String(r.note) : '',
        });
        imported.push(created.id);
        if (created.assetId && sym && !symbolToId.has(sym)) {
          symbolToId.set(sym, created.assetId);
        }
      } catch (err) {
        errors.push({ row: i + 1, error: (err as Error).message });
      }
    }

    res.json({ importedCount: imported.length, errors });
  });

  app.put('/api/portfolios/:id/targets', (req: Request, res: Response) => {
    try {
      saveTargetWeights(db, String(req.params.id), req.body ?? {});
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/portfolios/:id/refresh-quotes', async (req: Request, res: Response) => {
    try {
      const simulate = Boolean(req.body?.simulate);
      const result = await refreshPortfolioQuotes(db, String(req.params.id), { simulate });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/backup', (_req: Request, res: Response) => {
    res.json(exportBackup(db));
  });

  app.post('/api/restore', (req: Request, res: Response) => {
    try {
      restoreBackup(db, req.body as BackupPayload);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/reset-demo', (_req: Request, res: Response) => {
    try {
      resetDemo(db);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  // Serve built frontend in production if dist/index.html exists
  const root = resolveProjectRoot();
  const distDir = path.join(root, 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(distIndex);
    });
  }

  return { app, db };
}

const isDirectEntry =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();

if (isDirectEntry) {
  const port = Number(process.env.PORT) || 3001;
  const { app } = createApp();
  app.listen(port, () => {
    console.log(`HengCe Meridian API & Web listening on http://localhost:${port}`);
  });
}
