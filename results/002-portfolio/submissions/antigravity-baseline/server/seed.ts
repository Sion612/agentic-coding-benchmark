import type { DatabaseSync } from 'node:sqlite';
import { withTransaction } from './db.js';
import type {
  AssetClass,
  BenchmarkCode,
  Currency,
  Market,
  TransactionType,
} from '../shared/types.js';

function daysAgo(days: number, refDate = new Date()): string {
  const d = new Date(Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

// Deterministic pseudo-random generator (Mulberry32)
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generatePriceBridge(params: {
  startDaysAgo: number;
  startPrice: number;
  endPrice: number;
  volatility: number;
  seed: number;
  refDate: Date;
}): Array<{ date: string; close: number }> {
  const { startDaysAgo, startPrice, endPrice, volatility, seed, refDate } = params;
  const rng = createRng(seed);
  const steps = startDaysAgo;
  if (steps <= 0) return [{ date: daysAgo(0, refDate), close: endPrice }];

  // Generate Brownian bridge in log space so start -> end matches cleanly
  const logStart = Math.log(startPrice);
  const logEnd = Math.log(endPrice);
  const rawWalk: number[] = [0];
  let acc = 0;

  for (let i = 1; i <= steps; i++) {
    // Box-Muller approx
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    acc += z * volatility;
    rawWalk.push(acc);
  }

  const endWalk = rawWalk[steps];
  const points: Array<{ date: string; close: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const bridgeNoise = rawWalk[i] - frac * endWalk;
    const logVal = logStart + frac * (logEnd - logStart) + bridgeNoise;
    const price = Number(Math.exp(logVal).toFixed(4));
    points.push({
      date: daysAgo(steps - i, refDate),
      close: Math.max(0.01, price),
    });
  }

  points[points.length - 1].close = endPrice;
  return points;
}

export function ensureSeeded(db: DatabaseSync): void {
  const initFlag = db
    .prepare(`SELECT value FROM settings WHERE key = 'initialized'`)
    .get() as { value: string } | undefined;
  const countRow = db.prepare(`SELECT COUNT(*) as cnt FROM portfolios`).get() as { cnt: number };

  if (!initFlag && countRow.cnt === 0) {
    seedDemoData(db);
  }
}

export function clearToEmptyPortfolio(db: DatabaseSync): void {
  const nowIso = new Date().toISOString();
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

    db.prepare(
      `INSERT INTO portfolios (id, name, description, color, benchmark, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run('p-main', '我的主账户', '个人真实投资组合账户', '#2563EB', 'CSI300', nowIso);

    const fxDefaults: Array<[Currency, number]> = [
      ['CNY', 1],
      ['USD', 7.24],
      ['HKD', 0.93],
      ['EUR', 7.82],
      ['JPY', 0.047],
    ];
    const insertFx = db.prepare(`INSERT INTO fx_rates (currency, rate_to_cny, updated_at) VALUES (?, ?, ?)`);
    for (const [ccy, rate] of fxDefaults) {
      insertFx.run(ccy, rate, nowIso);
    }

    const defaultSettings: Array<[string, string]> = [
      ['initialized', 'true'],
      ['isDemoData', 'false'],
      ['baseCurrency', 'CNY'],
      ['theme', 'light'],
      ['colorConvention', 'cn'],
      ['costBasisMethod', 'WAC'],
      ['riskFreeRate', '2.5'],
      ['driftThreshold', '5'],
      ['privacyMode', 'false'],
    ];
    const insertSetting = db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?)`);
    for (const [k, v] of defaultSettings) {
      insertSetting.run(k, v);
    }
  });
}

export function seedDemoData(db: DatabaseSync, refDate = new Date()): void {
  const nowIso = refDate.toISOString();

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

    // 1. Portfolios
    const portfolios: Array<[string, string, string, string, BenchmarkCode]> = [
      ['p-core', '核心稳健账户', 'A股蓝筹、国债与宽基 ETF 底仓', '#2563EB', 'CSI300'],
      ['p-growth', '全球科技成长', '美股与港股头部科技龙头配置', '#0EA5E9', 'NDX'],
      ['p-alt', '另类与现金防守', '黄金 ETF、比特币及现金蓄水池', '#F59E0B', 'SP500'],
    ];
    const insertPortfolio = db.prepare(
      `INSERT INTO portfolios (id, name, description, color, benchmark, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const p of portfolios) {
      insertPortfolio.run(...p, nowIso);
    }

    // 2. FX Rates
    const fxDefaults: Array<[Currency, number]> = [
      ['CNY', 1],
      ['USD', 7.24],
      ['HKD', 0.93],
      ['EUR', 7.82],
      ['JPY', 0.047],
    ];
    const insertFx = db.prepare(`INSERT INTO fx_rates (currency, rate_to_cny, updated_at) VALUES (?, ?, ?)`);
    for (const [ccy, rate] of fxDefaults) {
      insertFx.run(ccy, rate, nowIso);
    }

    // 3. Assets (13 realistic multi-market holdings)
    interface SeedAssetSpec {
      id: string;
      symbol: string;
      name: string;
      asset_class: AssetClass;
      market: Market;
      currency: Currency;
      sector: string;
      startPrice: number;
      currentPrice: number;
      volatility: number;
      seed: number;
      notes: string;
    }

    const assetSpecs: SeedAssetSpec[] = [
      {
        id: 'a-510300',
        symbol: '510300.SS',
        name: '沪深300ETF',
        asset_class: 'ETF',
        market: 'CN',
        currency: 'CNY',
        sector: '宽基指数',
        startPrice: 3.45,
        currentPrice: 4.18,
        volatility: 0.011,
        seed: 101,
        notes: 'A股核心宽基配置，作为长期贝塔底仓，逢低分批定投。',
      },
      {
        id: 'a-600519',
        symbol: '600519.SS',
        name: '贵州茅台',
        asset_class: 'EQUITY',
        market: 'CN',
        currency: 'CNY',
        sector: '消费品',
        startPrice: 1620,
        currentPrice: 1585,
        volatility: 0.013,
        seed: 102,
        notes: '强品牌护城河与高自由现金流，长期股息率具吸引力。',
      },
      {
        id: 'a-511010',
        symbol: '511010.SS',
        name: '国债ETF',
        asset_class: 'BOND',
        market: 'CN',
        currency: 'CNY',
        sector: '利率债',
        startPrice: 132.4,
        currentPrice: 139.8,
        volatility: 0.0022,
        seed: 103,
        notes: '组合压舱石，降低权益剧烈波动时的整体回撤。',
      },
      {
        id: 'a-0700',
        symbol: '0700.HK',
        name: '腾讯控股',
        asset_class: 'EQUITY',
        market: 'HK',
        currency: 'HKD',
        sector: '互联网与科技',
        startPrice: 312,
        currentPrice: 428,
        volatility: 0.017,
        seed: 104,
        notes: '微信生态视频号变现加速，回购力度大，估值处于合理区间。',
      },
      {
        id: 'a-9988',
        symbol: '9988.HK',
        name: '阿里巴巴-W',
        asset_class: 'EQUITY',
        market: 'HK',
        currency: 'HKD',
        sector: '互联网与科技',
        startPrice: 74.5,
        currentPrice: 92.6,
        volatility: 0.019,
        seed: 105,
        notes: '云智能与电商现金流双轮驱动，纳入港股通后流动性改善。',
      },
      {
        id: 'a-voo',
        symbol: 'VOO',
        name: '标普500指数ETF',
        asset_class: 'ETF',
        market: 'US',
        currency: 'USD',
        sector: '宽基指数',
        startPrice: 462,
        currentPrice: 548.5,
        volatility: 0.009,
        seed: 106,
        notes: '低费率追踪美股500强企业，全球核心权益底座。',
      },
      {
        id: 'a-qqq',
        symbol: 'QQQ',
        name: '纳斯达克100ETF',
        asset_class: 'ETF',
        market: 'US',
        currency: 'USD',
        sector: '科技指数',
        startPrice: 428,
        currentPrice: 516.2,
        volatility: 0.013,
        seed: 107,
        notes: '集中配置全球科技与AI基础设施龙头。',
      },
      {
        id: 'a-nvda',
        symbol: 'NVDA',
        name: '英伟达',
        asset_class: 'EQUITY',
        market: 'US',
        currency: 'USD',
        sector: '半导体与AI',
        startPrice: 88, // post-split adjusted equivalent ~88 -> 142
        currentPrice: 142.5,
        volatility: 0.024,
        seed: 108,
        notes: 'AI算力绝对核心，需关注单票权重上限并在高位分批止盈。',
      },
      {
        id: 'a-aapl',
        symbol: 'AAPL',
        name: '苹果',
        asset_class: 'EQUITY',
        market: 'US',
        currency: 'USD',
        sector: '消费电子',
        startPrice: 186,
        currentPrice: 234.8,
        volatility: 0.012,
        seed: 109,
        notes: '服务业务利润率稳步提升，持续回购支撑每股收益。',
      },
      {
        id: 'a-msft',
        symbol: 'MSFT',
        name: '微软',
        asset_class: 'EQUITY',
        market: 'US',
        currency: 'USD',
        sector: '企业软件与云',
        startPrice: 396,
        currentPrice: 446.0,
        volatility: 0.011,
        seed: 110,
        notes: 'Azure 与 Copilot 企业级付费渗透率持续提升。',
      },
      {
        id: 'a-518880',
        symbol: '518880.SS',
        name: '黄金ETF',
        asset_class: 'COMMODITY',
        market: 'CN',
        currency: 'CNY',
        sector: '贵金属',
        startPrice: 4.92,
        currentPrice: 6.18,
        volatility: 0.0085,
        seed: 111,
        notes: '对冲地缘政治与长期货币超发风险，与权益相关性较低。',
      },
      {
        id: 'a-btc',
        symbol: 'BTC-USD',
        name: '比特币',
        asset_class: 'CRYPTO',
        market: 'CRYPTO',
        currency: 'USD',
        sector: '数字资产',
        startPrice: 54000,
        currentPrice: 91500,
        volatility: 0.028,
        seed: 112,
        notes: '高波动卫星仓位，严格控制权重在 8% 以内。',
      },
      {
        id: 'a-511990',
        symbol: '511990.SS',
        name: '华宝添益货币ETF',
        asset_class: 'FUND',
        market: 'CN',
        currency: 'CNY',
        sector: '现金管理',
        startPrice: 100.0,
        currentPrice: 100.12,
        volatility: 0.0002,
        seed: 113,
        notes: '场内T+0现金管理工具，随时可作为股市暴跌时的补仓弹药。',
      },
    ];

    const insertAsset = db.prepare(
      `INSERT INTO assets (id, symbol, name, asset_class, market, currency, sector, current_price, previous_close, price_updated_at, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertPrice = db.prepare(
      `INSERT INTO price_history (asset_id, date, close) VALUES (?, ?, ?)`
    );

    const historyDays = 540;
    const priceCurves = new Map<string, Array<{ date: string; close: number }>>();

    for (const spec of assetSpecs) {
      const curve = generatePriceBridge({
        startDaysAgo: historyDays,
        startPrice: spec.startPrice,
        endPrice: spec.currentPrice,
        volatility: spec.volatility,
        seed: spec.seed,
        refDate,
      });
      priceCurves.set(spec.id, curve);
      const prevClose = curve.length >= 2 ? curve[curve.length - 2].close : spec.currentPrice;

      insertAsset.run(
        spec.id,
        spec.symbol,
        spec.name,
        spec.asset_class,
        spec.market,
        spec.currency,
        spec.sector,
        spec.currentPrice,
        prevClose,
        nowIso,
        spec.notes
      );

      for (const pt of curve) {
        insertPrice.run(spec.id, pt.date, pt.close);
      }
    }

    // 4. Benchmarks (CSI300, SP500, HSI, NDX)
    const benchmarkSpecs: Array<[BenchmarkCode, number, number, number, number]> = [
      ['CSI300', 3480, 4040, 0.011, 201],
      ['SP500', 5020, 5980, 0.0085, 202],
      ['HSI', 16600, 19850, 0.014, 203],
      ['NDX', 17600, 21100, 0.012, 204],
    ];
    const insertBenchmark = db.prepare(
      `INSERT INTO benchmark_history (code, date, close) VALUES (?, ?, ?)`
    );
    for (const [code, sPx, ePx, vol, seed] of benchmarkSpecs) {
      const curve = generatePriceBridge({
        startDaysAgo: historyDays,
        startPrice: sPx,
        endPrice: ePx,
        volatility: vol,
        seed,
        refDate,
      });
      for (const pt of curve) {
        insertBenchmark.run(code, pt.date, pt.close);
      }
    }

    // 5. Realistic Multi-Lot Transactions across 3 portfolios (spanning 535 days to recent)
    interface SeedTx {
      id: string;
      portfolio_id: string;
      asset_id: string | null;
      type: TransactionType;
      daysAgo: number;
      quantity: number;
      price: number;
      fee: number;
      currency: Currency;
      affects_cash: number;
      notes: string;
    }

    const txs: SeedTx[] = [
      // Core Portfolio Deposits & Buys
      { id: 'tx-01', portfolio_id: 'p-core', asset_id: null, type: 'DEPOSIT', daysAgo: 535, quantity: 380000, price: 1, fee: 0, currency: 'CNY', affects_cash: 1, notes: '初始转入人民币投资本金' },
      { id: 'tx-02', portfolio_id: 'p-core', asset_id: null, type: 'DEPOSIT', daysAgo: 530, quantity: 140000, price: 1, fee: 0, currency: 'HKD', affects_cash: 1, notes: '港股通初始资金划转' },
      { id: 'tx-03', portfolio_id: 'p-core', asset_id: 'a-510300', type: 'BUY', daysAgo: 525, quantity: 26000, price: 3.46, fee: 22.5, currency: 'CNY', affects_cash: 1, notes: '建仓沪深300核心底仓' },
      { id: 'tx-04', portfolio_id: 'p-core', asset_id: 'a-600519', type: 'BUY', daysAgo: 510, quantity: 60, price: 1640, fee: 24.6, currency: 'CNY', affects_cash: 1, notes: '首次买入贵州茅台' },
      { id: 'tx-05', portfolio_id: 'p-core', asset_id: 'a-511010', type: 'BUY', daysAgo: 500, quantity: 650, price: 132.5, fee: 12.0, currency: 'CNY', affects_cash: 1, notes: '配置国债ETF对冲股票波动' },
      { id: 'tx-06', portfolio_id: 'p-core', asset_id: 'a-0700', type: 'BUY', daysAgo: 495, quantity: 220, price: 315, fee: 85.0, currency: 'HKD', affects_cash: 1, notes: '港股低估区间建仓腾讯' },
      { id: 'tx-07', portfolio_id: 'p-core', asset_id: 'a-9988', type: 'BUY', daysAgo: 470, quantity: 500, price: 75.2, fee: 48.0, currency: 'HKD', affects_cash: 1, notes: '建仓阿里巴巴-W' },

      // Growth Portfolio Deposits & Buys (USD)
      { id: 'tx-08', portfolio_id: 'p-growth', asset_id: null, type: 'DEPOSIT', daysAgo: 520, quantity: 56000, price: 1, fee: 0, currency: 'USD', affects_cash: 1, notes: '美股成长账户初始入金' },
      { id: 'tx-09', portfolio_id: 'p-growth', asset_id: 'a-voo', type: 'BUY', daysAgo: 512, quantity: 42, price: 464, fee: 1.5, currency: 'USD', affects_cash: 1, notes: '定投标普500底仓' },
      { id: 'tx-10', portfolio_id: 'p-growth', asset_id: 'a-qqq', type: 'BUY', daysAgo: 505, quantity: 28, price: 430, fee: 1.2, currency: 'USD', affects_cash: 1, notes: '配置纳指100科技指数' },
      { id: 'tx-11', portfolio_id: 'p-growth', asset_id: 'a-nvda', type: 'BUY', daysAgo: 485, quantity: 10, price: 860, fee: 2.0, currency: 'USD', affects_cash: 1, notes: '拆股前首次买入英伟达' },
      { id: 'tx-12', portfolio_id: 'p-growth', asset_id: 'a-aapl', type: 'BUY', daysAgo: 460, quantity: 45, price: 188, fee: 1.5, currency: 'USD', affects_cash: 1, notes: '建仓苹果' },
      { id: 'tx-13', portfolio_id: 'p-growth', asset_id: 'a-msft', type: 'BUY', daysAgo: 440, quantity: 18, price: 398, fee: 1.5, currency: 'USD', affects_cash: 1, notes: '建仓微软云计算龙头' },

      // Alt Portfolio Deposits & Buys
      { id: 'tx-14', portfolio_id: 'p-alt', asset_id: null, type: 'DEPOSIT', daysAgo: 500, quantity: 120000, price: 1, fee: 0, currency: 'CNY', affects_cash: 1, notes: '另类与防守账户初始入金' },
      { id: 'tx-15', portfolio_id: 'p-alt', asset_id: null, type: 'DEPOSIT', daysAgo: 495, quantity: 8500, price: 1, fee: 0, currency: 'USD', affects_cash: 1, notes: '美元加密资产配额入金' },
      { id: 'tx-16', portfolio_id: 'p-alt', asset_id: 'a-518880', type: 'BUY', daysAgo: 480, quantity: 9500, price: 4.98, fee: 11.8, currency: 'CNY', affects_cash: 1, notes: '建仓黄金ETF作为危机对冲' },
      { id: 'tx-17', portfolio_id: 'p-alt', asset_id: 'a-btc', type: 'BUY', daysAgo: 475, quantity: 0.12, price: 54500, fee: 15.0, currency: 'USD', affects_cash: 1, notes: '小仓位配置比特币' },
      { id: 'tx-18', portfolio_id: 'p-alt', asset_id: 'a-511990', type: 'BUY', daysAgo: 450, quantity: 420, price: 100.01, fee: 0, currency: 'CNY', affects_cash: 1, notes: '闲置资金买入货币ETF吃息' },

      // Mid-period additions & NVDA 10-for-1 split
      { id: 'tx-19', portfolio_id: 'p-growth', asset_id: 'a-nvda', type: 'SPLIT', daysAgo: 410, quantity: 10, price: 0, fee: 0, currency: 'USD', affects_cash: 0, notes: '英伟达 1拆10 拆股除权' },
      { id: 'tx-20', portfolio_id: 'p-core', asset_id: null, type: 'DEPOSIT', daysAgo: 350, quantity: 60000, price: 1, fee: 0, currency: 'CNY', affects_cash: 1, notes: '年终奖金追加定投' },
      { id: 'tx-21', portfolio_id: 'p-core', asset_id: 'a-510300', type: 'BUY', daysAgo: 345, quantity: 10000, price: 3.68, fee: 10.0, currency: 'CNY', affects_cash: 1, notes: '回调加仓沪深300ETF' },
      { id: 'tx-22', portfolio_id: 'p-core', asset_id: 'a-600519', type: 'BUY', daysAgo: 310, quantity: 25, price: 1510, fee: 12.0, currency: 'CNY', affects_cash: 1, notes: '低位摊薄茅台持仓成本' },
      { id: 'tx-23', portfolio_id: 'p-growth', asset_id: null, type: 'DEPOSIT', daysAgo: 290, quantity: 12000, price: 1, fee: 0, currency: 'USD', affects_cash: 1, notes: '追加美元投资本金' },
      { id: 'tx-24', portfolio_id: 'p-growth', asset_id: 'a-nvda', type: 'BUY', daysAgo: 280, quantity: 40, price: 118.5, fee: 1.5, currency: 'USD', affects_cash: 1, notes: '拆股后分批加仓英伟达' },
      { id: 'tx-25', portfolio_id: 'p-growth', asset_id: 'a-voo', type: 'BUY', daysAgo: 240, quantity: 12, price: 505, fee: 1.2, currency: 'USD', affects_cash: 1, notes: '定期定额买入VOO' },

      // Dividends across quarters
      { id: 'tx-26', portfolio_id: 'p-core', asset_id: 'a-600519', type: 'DIVIDEND', daysAgo: 360, quantity: 1, price: 1852, fee: 0, currency: 'CNY', affects_cash: 1, notes: '贵州茅台年度现金分红' },
      { id: 'tx-27', portfolio_id: 'p-core', asset_id: 'a-0700', type: 'DIVIDEND', daysAgo: 320, quantity: 1, price: 748, fee: 74.8, currency: 'HKD', affects_cash: 1, notes: '腾讯控股年度派息（扣10%股息税）' },
      { id: 'tx-28', portfolio_id: 'p-growth', asset_id: 'a-voo', type: 'DIVIDEND', daysAgo: 270, quantity: 1, price: 96.4, fee: 9.64, currency: 'USD', affects_cash: 1, notes: 'VOO 季度股息派发' },
      { id: 'tx-29', portfolio_id: 'p-growth', asset_id: 'a-aapl', type: 'DIVIDEND', daysAgo: 210, quantity: 1, price: 45.0, fee: 4.5, currency: 'USD', affects_cash: 1, notes: 'AAPL 季度股息' },
      { id: 'tx-30', portfolio_id: 'p-core', asset_id: 'a-600519', type: 'DIVIDEND', daysAgo: 150, quantity: 1, price: 2430, fee: 0, currency: 'CNY', affects_cash: 1, notes: '贵州茅台年中特别分红' },
      { id: 'tx-31', portfolio_id: 'p-growth', asset_id: 'a-msft', type: 'DIVIDEND', daysAgo: 120, quantity: 1, price: 54.0, fee: 5.4, currency: 'USD', affects_cash: 1, notes: 'MSFT 季度股息' },
      { id: 'tx-32', portfolio_id: 'p-growth', asset_id: 'a-voo', type: 'DIVIDEND', daysAgo: 60, quantity: 1, price: 112.5, fee: 11.25, currency: 'USD', affects_cash: 1, notes: 'VOO 三季度股息' },

      // Partial Profit-Taking Sells (so Realized P&L and WAC vs FIFO visibly differ!)
      { id: 'tx-33', portfolio_id: 'p-growth', asset_id: 'a-nvda', type: 'SELL', daysAgo: 95, quantity: 30, price: 136.0, fee: 2.0, currency: 'USD', affects_cash: 1, notes: '英伟达大涨后部分止盈锁定利润' },
      { id: 'tx-34', portfolio_id: 'p-core', asset_id: 'a-0700', type: 'SELL', daysAgo: 70, quantity: 40, price: 418.0, fee: 22.0, currency: 'HKD', affects_cash: 1, notes: '腾讯反弹后减持部分仓位控制权重' },
      { id: 'tx-35', portfolio_id: 'p-alt', asset_id: 'a-btc', type: 'SELL', daysAgo: 45, quantity: 0.02, price: 86000, fee: 8.5, currency: 'USD', affects_cash: 1, notes: '比特币新高后兑现部分收益' },

      // Recent DCA & Fee
      { id: 'tx-36', portfolio_id: 'p-core', asset_id: 'a-510300', type: 'BUY', daysAgo: 28, quantity: 4000, price: 4.02, fee: 5.0, currency: 'CNY', affects_cash: 1, notes: '月度定投沪深300ETF' },
      { id: 'tx-37', portfolio_id: 'p-alt', asset_id: 'a-518880', type: 'BUY', daysAgo: 18, quantity: 2000, price: 6.04, fee: 5.0, currency: 'CNY', affects_cash: 1, notes: '增持黄金ETF至目标权重' },
      { id: 'tx-38', portfolio_id: 'p-growth', asset_id: null, type: 'FEE', daysAgo: 10, quantity: 1, price: 18.5, fee: 18.5, currency: 'USD', affects_cash: 1, notes: '美股券商年度行情数据与平台管理费' },
    ];

    const insertTx = db.prepare(
      `INSERT INTO transactions (id, portfolio_id, asset_id, type, trade_date, quantity, price, fee, currency, affects_cash, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (let i = 0; i < txs.length; i++) {
      const tx = txs[i];
      const dateStr = daysAgo(tx.daysAgo, refDate);
      const created = `${dateStr}T10:${String(i).padStart(2, '0')}:00.000Z`;
      insertTx.run(
        tx.id,
        tx.portfolio_id,
        tx.asset_id,
        tx.type,
        dateStr,
        tx.quantity,
        tx.price,
        tx.fee,
        tx.currency,
        tx.affects_cash,
        tx.notes,
        created
      );
    }

    // 6. Default Target Allocations (ALL)
    const targets: Array<[string, string, string, string, number]> = [
      ['t-cls-equity', 'ALL', 'ASSET_CLASS', 'EQUITY', 40],
      ['t-cls-etf', 'ALL', 'ASSET_CLASS', 'ETF', 30],
      ['t-cls-bond', 'ALL', 'ASSET_CLASS', 'BOND', 10],
      ['t-cls-commodity', 'ALL', 'ASSET_CLASS', 'COMMODITY', 8],
      ['t-cls-crypto', 'ALL', 'ASSET_CLASS', 'CRYPTO', 6],
      ['t-cls-cash', 'ALL', 'ASSET_CLASS', 'CASH', 6],
    ];
    const insertTarget = db.prepare(
      `INSERT INTO target_allocations (id, portfolio_id, target_type, target_key, target_weight) VALUES (?, ?, ?, ?, ?)`
    );
    for (const t of targets) {
      insertTarget.run(...t);
    }

    // 7. Watchlist
    const watchlistItems: Array<[string, string, string, AssetClass, Market, Currency, number, number, string]> = [
      ['w-tsm', 'TSM', '台积电 ADR', 'EQUITY', 'US', 'USD', 184.5, 170.0, '全球先进制程晶圆代工垄断地位，回调至 170 美元以下考虑建仓。'],
      ['w-catl', '300750.SZ', '宁德时代', 'EQUITY', 'CN', 'CNY', 248.2, 225.0, '全球动力电池与储能龙头，海外盈利弹性大。'],
      ['w-tlt', 'TLT', '20年期以上美债ETF', 'BOND', 'US', 'USD', 91.8, 89.0, '长久期美元无风险收益工具，观察美联储降息节奏。'],
      ['w-brkb', 'BRK-B', '伯克希尔·哈撒韦 B', 'EQUITY', 'US', 'USD', 468.0, 440.0, '现金储备充裕的复合价值标杆，适合作为防御型美股底仓。'],
      ['w-0941', '0941.HK', '中国移动', 'EQUITY', 'HK', 'HKD', 73.4, 74.0, '高股息央企红利代表，股息率超 6%，已接近击球区。'],
    ];
    const insertWatch = db.prepare(
      `INSERT INTO watchlist (id, symbol, name, asset_class, market, currency, current_price, target_price, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const w of watchlistItems) {
      insertWatch.run(...w, nowIso);
    }

    // 8. Default Settings
    const defaultSettings: Array<[string, string]> = [
      ['initialized', 'true'],
      ['isDemoData', 'true'],
      ['baseCurrency', 'CNY'],
      ['theme', 'light'],
      ['colorConvention', 'cn'],
      ['costBasisMethod', 'WAC'],
      ['riskFreeRate', '2.5'],
      ['driftThreshold', '5'],
      ['privacyMode', 'false'],
    ];
    const insertSetting = db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?)`);
    for (const [k, v] of defaultSettings) {
      insertSetting.run(k, v);
    }
  });
}
