import type { DatabaseSync } from 'node:sqlite';
import type { QuoteRefreshResult } from '../shared/types.js';
import { listAssets } from './repository.js';

function toYahooSymbol(symbol: string): string {
  const upper = symbol.trim().toUpperCase();
  if (upper.endsWith('.SH')) {
    return upper.slice(0, -3) + '.SS';
  }
  return upper;
}

export async function refreshPortfolioQuotes(
  db: DatabaseSync,
  portfolioId: string,
  options: { simulate?: boolean } = {}
): Promise<QuoteRefreshResult> {
  const assets = listAssets(db, portfolioId);
  const now = new Date().toISOString();

  if (assets.length === 0) {
    return {
      mode: options.simulate ? 'simulated' : 'offline',
      updatedCount: 0,
      failedSymbols: [],
      message: '当前组合暂无持仓标的',
      updatedAt: now,
    };
  }

  if (options.simulate) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      const updAsset = db.prepare(
        `UPDATE assets
         SET prev_close = current_price, current_price = ?, price_source = 'simulated', price_updated_at = ?
         WHERE id = ?`
      );
      const updPrice = db.prepare(
        'INSERT OR REPLACE INTO price_history (symbol, date, close) VALUES (?, ?, ?)'
      );

      for (const a of assets) {
        const maxMove =
          a.assetClass === 'BOND' ? 0.0025 : a.assetClass === 'GOLD' ? 0.011 : 0.018;
        const pct = (Math.random() * 2 - 1) * maxMove;
        const nextPrice = Number(
          Math.max(0.01, a.currentPrice * (1 + pct)).toFixed(a.currentPrice >= 50 ? 2 : 3)
        );
        updAsset.run(nextPrice, now, a.id);
        updPrice.run(a.symbol, '2026-11-27', nextPrice);
      }
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    return {
      mode: 'simulated',
      updatedCount: assets.length,
      failedSymbols: [],
      message: `已生成 ${assets.length} 个标的的模拟盘中行情（演示模式）`,
      updatedAt: now,
    };
  }

  // Attempt online Yahoo Finance v8 chart lookup with graceful offline fallback
  let updatedCount = 0;
  const failedSymbols: string[] = [];

  const updAsset = db.prepare(
    `UPDATE assets
     SET prev_close = ?, current_price = ?, price_source = 'yahoo', price_updated_at = ?
     WHERE id = ?`
  );
  const updPrice = db.prepare(
    'INSERT OR REPLACE INTO price_history (symbol, date, close) VALUES (?, ?, ?)'
  );

  for (const asset of assets) {
    const yahooSym = toYahooSymbol(asset.symbol);
    try {
      const resp = await fetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
          yahooSym
        )}?range=5d&interval=1d`,
        {
          headers: { 'User-Agent': 'HengCePortfolio/1.0' },
          signal: AbortSignal.timeout(3000),
        }
      );
      if (!resp.ok) {
        failedSymbols.push(asset.symbol);
        continue;
      }
      const data = (await resp.json()) as {
        chart?: {
          result?: Array<{
            meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
          }>;
        };
      };
      const meta = data?.chart?.result?.[0]?.meta;
      if (meta?.regularMarketPrice && meta.regularMarketPrice > 0) {
        const nextPrice = Number(meta.regularMarketPrice.toFixed(3));
        const prevClose =
          meta.chartPreviousClose && meta.chartPreviousClose > 0
            ? Number(meta.chartPreviousClose.toFixed(3))
            : asset.currentPrice;
        updAsset.run(prevClose, nextPrice, now, asset.id);
        updPrice.run(asset.symbol, '2026-11-27', nextPrice);
        updatedCount++;
      } else {
        failedSymbols.push(asset.symbol);
      }
    } catch {
      failedSymbols.push(asset.symbol);
    }
  }

  if (updatedCount === 0) {
    return {
      mode: 'offline',
      updatedCount: 0,
      failedSymbols,
      message: '当前处于离线或受限网络环境，无法连接外部行情源；您可手动编辑市价或使用模拟盘中行情。',
      updatedAt: now,
    };
  }

  return {
    mode: 'yahoo',
    updatedCount,
    failedSymbols,
    message: `已同步 ${updatedCount} 个标的的最新网络行情${
      failedSymbols.length > 0 ? `（${failedSymbols.length} 个未更新）` : ''
    }`,
    updatedAt: now,
  };
}
