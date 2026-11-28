import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openDatabase } from '../server/db.js';
import { createApp } from '../server/routes.js';

const TEMP_DB = path.join('D:\\AntigravityTemp', `foliodesk-api-test-${Date.now()}.db`);

describe('FolioDesk API Integration Lifecycle', () => {
  let baseUrl = '';
  let server: ReturnType<ReturnType<typeof createApp>['app']['listen']>;
  let db: ReturnType<typeof openDatabase>;

  beforeAll(async () => {
    db = openDatabase(TEMP_DB);
    const { app } = createApp(db);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    try {
      db.close();
    } catch {
      // ignore
    }
    for (const suffix of ['', '-wal', '-shm']) {
      try {
        if (fs.existsSync(TEMP_DB + suffix)) fs.unlinkSync(TEMP_DB + suffix);
      } catch {
        // ignore
      }
    }
  });

  it('auto-seeds demo data on first start and serves overview analytics', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);

    const ovRes = await fetch(`${baseUrl}/api/overview?portfolioId=ALL&range=ALL`);
    expect(ovRes.status).toBe(200);
    const ov = await ovRes.json();
    expect(ov.holdings.length).toBeGreaterThanOrEqual(10);
    expect(ov.kpis.totalNetWorthBase).toBeGreaterThan(100000);
    expect(ov.equitySeries.length).toBeGreaterThan(300);
  });

  it('supports full clear -> create transaction -> price update -> backup/restore cycle', async () => {
    // 1. Clear to empty portfolio
    const clearRes = await fetch(`${baseUrl}/api/demo/clear`, { method: 'POST' });
    expect(clearRes.status).toBe(200);

    const emptyOv = await (await fetch(`${baseUrl}/api/overview`)).json();
    expect(emptyOv.holdings).toHaveLength(0);
    expect(emptyOv.kpis.totalNetWorthBase).toBe(0);

    // 2. Create asset & deposit & buy
    const assetRes = await fetch(`${baseUrl}/api/assets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: '600036.SS',
        name: '招商银行',
        asset_class: 'EQUITY',
        market: 'CN',
        currency: 'CNY',
        current_price: 38.0,
      }),
    });
    expect(assetRes.status).toBe(201);
    const asset = await assetRes.json();

    const depRes = await fetch(`${baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        portfolio_id: 'p-main',
        type: 'DEPOSIT',
        trade_date: '2026-01-10',
        quantity: 50000,
        price: 1,
        currency: 'CNY',
        affects_cash: 1,
      }),
    });
    expect(depRes.status).toBe(201);

    const buyRes = await fetch(`${baseUrl}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        portfolio_id: 'p-main',
        asset_id: asset.id,
        type: 'BUY',
        trade_date: '2026-01-12',
        quantity: 1000,
        price: 35.0,
        fee: 10,
        currency: 'CNY',
        affects_cash: 1,
      }),
    });
    expect(buyRes.status).toBe(201);

    // 3. Verify position & P&L
    const ov1 = await (await fetch(`${baseUrl}/api/overview`)).json();
    expect(ov1.holdings).toHaveLength(1);
    expect(ov1.holdings[0].shares).toBe(1000);
    expect(ov1.holdings[0].marketValueBase).toBe(38000);
    expect(ov1.holdings[0].unrealizedPnlBase).toBeCloseTo(2990, 2); // 38000 - 35010
    expect(ov1.kpis.cashBase).toBeCloseTo(14990, 2); // 50000 - 35010

    // 4. Batch update price -> 40.0
    const batchRes = await fetch(`${baseUrl}/api/assets/prices/batch`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prices: [{ id: asset.id, current_price: 40.0 }] }),
    });
    expect(batchRes.status).toBe(200);

    const ov2 = await (await fetch(`${baseUrl}/api/overview`)).json();
    expect(ov2.holdings[0].marketValueBase).toBe(40000);

    // 5. Export JSON backup, clear, and restore
    const backup = await (await fetch(`${baseUrl}/api/backup/export`)).json();
    await fetch(`${baseUrl}/api/demo/clear`, { method: 'POST' });

    const wipedOv = await (await fetch(`${baseUrl}/api/overview`)).json();
    expect(wipedOv.holdings).toHaveLength(0);

    const restoreRes = await fetch(`${baseUrl}/api/backup/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(backup),
    });
    expect(restoreRes.status).toBe(200);

    const restoredOv = await (await fetch(`${baseUrl}/api/overview`)).json();
    expect(restoredOv.holdings).toHaveLength(1);
    expect(restoredOv.holdings[0].marketValueBase).toBe(40000);
  });
});
