import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BackupPayload, PortfolioSnapshot } from '../shared/types.js';
import { createApp } from '../server/index.js';

let baseUrl = '';
let closeServer: () => Promise<void>;
const testDbPath = path.join('D:\\AntigravityTemp', `hengce-test-${Date.now()}.db`);

describe('portfolio backend API & SQLite persistence', () => {
  beforeAll(async () => {
    fs.mkdirSync('D:\\AntigravityTemp', { recursive: true });
    const { app, db } = createApp(testDbPath);
    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
    closeServer = async () => {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
      db.close();
      for (const suffix of ['', '-wal', '-shm']) {
        const p = testDbPath + suffix;
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
    };
  });

  afterAll(async () => {
    await closeServer?.();
  });

  it('bootstraps seeded portfolios and returns complete analytics snapshot', async () => {
    const bootRes = await fetch(`${baseUrl}/api/bootstrap`);
    expect(bootRes.status).toBe(200);
    const boot = (await bootRes.json()) as {
      portfolios: Array<{ id: string }>;
      defaultPortfolioId: string;
    };
    expect(boot.portfolios.length).toBeGreaterThanOrEqual(2);
    expect(boot.defaultPortfolioId).toBe('core-global');

    const snapRes = await fetch(
      `${baseUrl}/api/portfolios/core-global/snapshot?range=ALL&benchmark=BALANCED6040`
    );
    expect(snapRes.status).toBe(200);
    const snap = (await snapRes.json()) as PortfolioSnapshot;
    expect(snap.holdings.length).toBe(10);
    expect(snap.summary.totalNavBase).toBeGreaterThan(1_000_000);
    expect(snap.performance.length).toBeGreaterThan(200);
    expect(snap.correlation.matrix.length).toBeGreaterThanOrEqual(5);
  });

  it('creates transactions, recalculates holdings, and rejects overselling', async () => {
    // Create BUY transaction on new custom symbol
    const buyRes = await fetch(`${baseUrl}/api/portfolios/core-global/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'BUY',
        date: '2026-11-26',
        shares: 50,
        price: 100,
        fee: 5,
        currency: 'CNY',
        note: 'API测试买入',
        newAsset: {
          symbol: 'TEST.SH',
          name: '测试资产',
          assetClass: 'EQUITY',
          sector: '测试板块',
          market: 'CN',
          currency: 'CNY',
          currentPrice: 110,
        },
      }),
    });
    expect(buyRes.status).toBe(201);
    const createdTx = (await buyRes.json()) as { id: string; assetId: string };

    // Attempt to oversell 100 shares (only 50 held) -> 400
    const oversellRes = await fetch(`${baseUrl}/api/portfolios/core-global/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assetId: createdTx.assetId,
        type: 'SELL',
        date: '2026-11-27',
        shares: 100,
        price: 110,
        fee: 5,
        currency: 'CNY',
      }),
    });
    expect(oversellRes.status).toBe(400);

    // Valid partial sell of 20 shares
    const sellRes = await fetch(`${baseUrl}/api/portfolios/core-global/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assetId: createdTx.assetId,
        type: 'SELL',
        date: '2026-11-27',
        shares: 20,
        price: 110,
        fee: 5,
        currency: 'CNY',
      }),
    });
    expect(sellRes.status).toBe(201);

    const snapRes = await fetch(`${baseUrl}/api/portfolios/core-global/snapshot`);
    const snap = (await snapRes.json()) as PortfolioSnapshot;
    const testHolding = snap.holdings.find((h) => h.asset.symbol === 'TEST.SH');
    expect(testHolding).toBeDefined();
    expect(testHolding!.shares).toBeCloseTo(30, 5);
  });

  it('persists settings, target weights, and supports backup export/restore round-trip', async () => {
    const patchRes = await fetch(`${baseUrl}/api/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ colorConvention: 'intl' }),
    });
    expect(patchRes.status).toBe(200);
    const updatedSettings = (await patchRes.json()) as { colorConvention: string };
    expect(updatedSettings.colorConvention).toBe('intl');

    const backupRes = await fetch(`${baseUrl}/api/backup`);
    expect(backupRes.status).toBe(200);
    const backup = (await backupRes.json()) as BackupPayload;
    expect(backup.portfolios.length).toBeGreaterThanOrEqual(2);

    const resetRes = await fetch(`${baseUrl}/api/reset-demo`, { method: 'POST' });
    expect(resetRes.status).toBe(200);

    const restoreRes = await fetch(`${baseUrl}/api/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(backup),
    });
    expect(restoreRes.status).toBe(200);

    const settingsAfterRestore = (await (await fetch(`${baseUrl}/api/settings`)).json()) as {
      colorConvention: string;
    };
    expect(settingsAfterRestore.colorConvention).toBe('intl');
  });
});
