import type { DatabaseSync } from 'node:sqlite';
import type { Asset, Currency } from '../shared/types.js';
import { withTransaction } from './db.js';

interface YahooQuoteResult {
  price: number;
  previousClose: number;
}

async function fetchYahooChartQuote(symbol: string, timeoutMs = 4000): Promise<YahooQuoteResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      symbol
    )}?range=5d&interval=1d`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'FolioDesk/1.0',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            previousClose?: number;
          };
        }>;
      };
    };
    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== 'number' || meta.regularMarketPrice <= 0) {
      return null;
    }
    const prev =
      typeof meta.previousClose === 'number' && meta.previousClose > 0
        ? meta.previousClose
        : typeof meta.chartPreviousClose === 'number' && meta.chartPreviousClose > 0
          ? meta.chartPreviousClose
          : meta.regularMarketPrice;
    return {
      price: meta.regularMarketPrice,
      previousClose: prev,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface RefreshQuotesReport {
  updatedCount: number;
  failedSymbols: string[];
  fxUpdated: boolean;
  offline: boolean;
  message: string;
}

export async function refreshLiveQuotes(db: DatabaseSync): Promise<RefreshQuotesReport> {
  const assets = db.prepare(`SELECT * FROM assets`).all() as unknown as Asset[];
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);

  const fxSymbols: Array<[Currency, string]> = [
    ['USD', 'USDCNY=X'],
    ['HKD', 'HKDCNY=X'],
    ['EUR', 'EURCNY=X'],
    ['JPY', 'JPYCNY=X'],
  ];

  const assetResults = await Promise.all(
    assets.map(async (asset) => {
      const quote = await fetchYahooChartQuote(asset.symbol);
      return { asset, quote };
    })
  );

  const fxResults = await Promise.all(
    fxSymbols.map(async ([ccy, yahooSym]) => {
      const quote = await fetchYahooChartQuote(yahooSym);
      return { ccy, quote };
    })
  );

  let updatedCount = 0;
  const failedSymbols: string[] = [];
  let fxUpdated = false;

  withTransaction(db, () => {
    const updateAssetStmt = db.prepare(
      `UPDATE assets SET current_price = ?, previous_close = ?, price_updated_at = ? WHERE id = ?`
    );
    const upsertPriceStmt = db.prepare(
      `INSERT INTO price_history (asset_id, date, close) VALUES (?, ?, ?)
       ON CONFLICT(asset_id, date) DO UPDATE SET close = excluded.close`
    );

    for (const { asset, quote } of assetResults) {
      if (quote) {
        updateAssetStmt.run(quote.price, quote.previousClose, nowIso, asset.id);
        upsertPriceStmt.run(asset.id, today, quote.price);
        updatedCount += 1;
      } else {
        failedSymbols.push(asset.symbol);
      }
    }

    const upsertFxStmt = db.prepare(
      `INSERT INTO fx_rates (currency, rate_to_cny, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(currency) DO UPDATE SET rate_to_cny = excluded.rate_to_cny, updated_at = excluded.updated_at`
    );

    for (const { ccy, quote } of fxResults) {
      if (quote && quote.price > 0) {
        upsertFxStmt.run(ccy, quote.price, nowIso);
        fxUpdated = true;
      }
    }
  });

  const offline = updatedCount === 0 && !fxUpdated && assets.length > 0;
  const message = offline
    ? '当前处于离线或受限网络环境，未能连接在线行情源；您可直接在“批量调价”中手动更新最新价格。'
    : `已成功同步 ${updatedCount} 只标的最新行情${fxUpdated ? '及实时汇率' : ''}${
        failedSymbols.length > 0 ? `（${failedSymbols.length} 只未匹配）` : '。'
      }`;

  return {
    updatedCount,
    failedSymbols,
    fxUpdated,
    offline,
    message,
  };
}
