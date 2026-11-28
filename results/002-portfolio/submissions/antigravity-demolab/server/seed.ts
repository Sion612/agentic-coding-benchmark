import type { DatabaseSync } from 'node:sqlite';
import type { AppSettings, AssetClass, Currency, Market } from '../shared/types.js';

export const DEFAULT_SETTINGS: AppSettings = {
  baseCurrency: 'CNY',
  colorConvention: 'cn',
  theme: 'light',
  riskFreeRate: 0.025,
  fxRates: {
    CNY: 1,
    USD: 7.24,
    HKD: 0.93,
  },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u1 = Math.max(1e-9, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function generateTradingDates(endDateStr: string, count: number): string[] {
  const dates: string[] = [];
  const cursor = new Date(endDateStr + 'T00:00:00Z');
  while (dates.length < count) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return dates.reverse();
}

interface SeedAssetSpec {
  id: string;
  portfolioId: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  sector: string;
  market: Market;
  currency: Currency;
  endPrice: number;
  targetWeight: number;
  annualDrift: number;
  annualVol: number;
  betaCn: number;
  betaUs: number;
  betaGold: number;
  betaBond: number;
}

function generatePriceSeries(
  dates: string[],
  factors: Array<{ cn: number; us: number; gold: number; bond: number }>,
  spec: {
    endPrice: number;
    annualDrift: number;
    annualVol: number;
    betaCn: number;
    betaUs: number;
    betaGold: number;
    betaBond: number;
  },
  rand: () => number
): number[] {
  const n = dates.length;
  const raw: number[] = new Array(n).fill(100);
  const dt = 1 / 252;
  const dailyDrift = (spec.annualDrift - 0.5 * spec.annualVol * spec.annualVol) * dt;
  const dailyVol = spec.annualVol * Math.sqrt(dt);

  for (let i = 1; i < n; i++) {
    const f = factors[i];
    const idio = gaussian(rand);
    const shock =
      spec.betaCn * f.cn +
      spec.betaUs * f.us +
      spec.betaGold * f.gold +
      spec.betaBond * f.bond +
      0.55 * idio;
    const ret = Math.max(-0.085, Math.min(0.085, dailyDrift + dailyVol * shock));
    raw[i] = raw[i - 1] * Math.exp(ret);
  }

  const lastRaw = raw[n - 1] || 1;
  const scale = spec.endPrice / lastRaw;
  return raw.map((p) => Number((p * scale).toFixed(spec.endPrice >= 50 ? 2 : 3)));
}

export function seedDemoDatabase(db: DatabaseSync, force = false): void {
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM portfolios').get() as { cnt: number };
  if (countRow.cnt > 0 && !force) {
    return;
  }

  db.exec('BEGIN IMMEDIATE;');
  try {
    if (force) {
      db.exec(`
        DELETE FROM transactions;
        DELETE FROM target_class_weights;
        DELETE FROM assets;
        DELETE FROM portfolios;
        DELETE FROM price_history;
        DELETE FROM settings;
      `);
    }

    const insertSetting = db.prepare(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)'
    );
    insertSetting.run('baseCurrency', DEFAULT_SETTINGS.baseCurrency);
    insertSetting.run('colorConvention', DEFAULT_SETTINGS.colorConvention);
    insertSetting.run('theme', DEFAULT_SETTINGS.theme);
    insertSetting.run('riskFreeRate', String(DEFAULT_SETTINGS.riskFreeRate));
    insertSetting.run('fxRates', JSON.stringify(DEFAULT_SETTINGS.fxRates));

    const insertPortfolio = db.prepare(
      'INSERT INTO portfolios (id, name, description, base_currency, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    insertPortfolio.run(
      'core-global',
      '核心全球配置组合',
      '覆盖 A 股核心资产、港股科技、美股宽基与算力龙头，并以利率债与黄金 ETF 对冲波动的全球均衡账户。',
      'CNY',
      '2025-06-10T09:00:00.000Z'
    );
    insertPortfolio.run(
      'dividend-income',
      '稳健红利组合',
      '聚焦高股息公用事业、红利低波指数与中短久期国债的现金流防守组合。',
      'CNY',
      '2025-07-01T09:00:00.000Z'
    );

    const tradingDates = generateTradingDates('2026-11-27', 380);
    const rand = mulberry32(20261127);

    // Build shared macro daily factors so asset & benchmark series correlate naturally
    const factors = tradingDates.map((_, idx) => {
      // Inject realistic mild regime dip in spring 2026 & autumn recovery
      const regimeBias =
        idx > 180 && idx < 225 ? -0.18 : idx >= 225 && idx < 280 ? 0.16 : 0.02;
      return {
        cn: gaussian(rand) + regimeBias,
        us: gaussian(rand) + regimeBias * 0.7,
        gold: gaussian(rand) + (regimeBias < 0 ? 0.14 : 0.03),
        bond: gaussian(rand) * 0.6 - regimeBias * 0.15,
      };
    });

    const coreSpecs: SeedAssetSpec[] = [
      {
        id: 'asset-510300',
        portfolioId: 'core-global',
        symbol: '510300.SH',
        name: '沪深300ETF',
        assetClass: 'ETF',
        sector: 'A股宽基',
        market: 'CN',
        currency: 'CNY',
        endPrice: 4.18,
        targetWeight: 18,
        annualDrift: 0.11,
        annualVol: 0.17,
        betaCn: 0.78,
        betaUs: 0.15,
        betaGold: -0.05,
        betaBond: 0.05,
      },
      {
        id: 'asset-600519',
        portfolioId: 'core-global',
        symbol: '600519.SH',
        name: '贵州茅台',
        assetClass: 'EQUITY',
        sector: '消费龙头',
        market: 'CN',
        currency: 'CNY',
        endPrice: 1586.0,
        targetWeight: 9,
        annualDrift: 0.08,
        annualVol: 0.21,
        betaCn: 0.65,
        betaUs: 0.1,
        betaGold: 0.0,
        betaBond: 0.05,
      },
      {
        id: 'asset-300750',
        portfolioId: 'core-global',
        symbol: '300750.SZ',
        name: '宁德时代',
        assetClass: 'EQUITY',
        sector: '新能源科技',
        market: 'CN',
        currency: 'CNY',
        endPrice: 268.4,
        targetWeight: 8,
        annualDrift: 0.17,
        annualVol: 0.28,
        betaCn: 0.7,
        betaUs: 0.22,
        betaGold: -0.04,
        betaBond: -0.05,
      },
      {
        id: 'asset-600900',
        portfolioId: 'core-global',
        symbol: '600900.SH',
        name: '长江电力',
        assetClass: 'EQUITY',
        sector: '公用事业',
        market: 'CN',
        currency: 'CNY',
        endPrice: 29.85,
        targetWeight: 8,
        annualDrift: 0.1,
        annualVol: 0.12,
        betaCn: 0.35,
        betaUs: 0.05,
        betaGold: 0.05,
        betaBond: 0.25,
      },
      {
        id: 'asset-0700',
        portfolioId: 'core-global',
        symbol: '0700.HK',
        name: '腾讯控股',
        assetClass: 'EQUITY',
        sector: '互联网科技',
        market: 'HK',
        currency: 'HKD',
        endPrice: 438.6,
        targetWeight: 9,
        annualDrift: 0.19,
        annualVol: 0.26,
        betaCn: 0.52,
        betaUs: 0.34,
        betaGold: -0.05,
        betaBond: 0.0,
      },
      {
        id: 'asset-voo',
        portfolioId: 'core-global',
        symbol: 'VOO',
        name: '标普500ETF',
        assetClass: 'ETF',
        sector: '美股宽基',
        market: 'US',
        currency: 'USD',
        endPrice: 546.8,
        targetWeight: 16,
        annualDrift: 0.16,
        annualVol: 0.15,
        betaCn: 0.14,
        betaUs: 0.82,
        betaGold: 0.0,
        betaBond: 0.04,
      },
      {
        id: 'asset-nvda',
        portfolioId: 'core-global',
        symbol: 'NVDA',
        name: '英伟达',
        assetClass: 'EQUITY',
        sector: '半导体算力',
        market: 'US',
        currency: 'USD',
        endPrice: 146.2,
        targetWeight: 6,
        annualDrift: 0.31,
        annualVol: 0.36,
        betaCn: 0.12,
        betaUs: 0.78,
        betaGold: -0.06,
        betaBond: -0.08,
      },
      {
        id: 'asset-msft',
        portfolioId: 'core-global',
        symbol: 'MSFT',
        name: '微软',
        assetClass: 'EQUITY',
        sector: '云计算软件',
        market: 'US',
        currency: 'USD',
        endPrice: 448.5,
        targetWeight: 6,
        annualDrift: 0.18,
        annualVol: 0.2,
        betaCn: 0.1,
        betaUs: 0.76,
        betaGold: 0.0,
        betaBond: 0.02,
      },
      {
        id: 'asset-511010',
        portfolioId: 'core-global',
        symbol: '511010.SH',
        name: '国债ETF',
        assetClass: 'BOND',
        sector: '利率债',
        market: 'CN',
        currency: 'CNY',
        endPrice: 112.45,
        targetWeight: 8,
        annualDrift: 0.042,
        annualVol: 0.035,
        betaCn: -0.15,
        betaUs: -0.05,
        betaGold: 0.12,
        betaBond: 0.8,
      },
      {
        id: 'asset-518880',
        portfolioId: 'core-global',
        symbol: '518880.SH',
        name: '黄金ETF',
        assetClass: 'GOLD',
        sector: '贵金属',
        market: 'CN',
        currency: 'CNY',
        endPrice: 6.18,
        targetWeight: 7,
        annualDrift: 0.15,
        annualVol: 0.13,
        betaCn: -0.05,
        betaUs: 0.02,
        betaGold: 0.85,
        betaBond: 0.15,
      },
    ];

    const divSpecs: SeedAssetSpec[] = [
      {
        id: 'div-600900',
        portfolioId: 'dividend-income',
        symbol: '600900.SH',
        name: '长江电力',
        assetClass: 'EQUITY',
        sector: '公用事业',
        market: 'CN',
        currency: 'CNY',
        endPrice: 29.85,
        targetWeight: 25,
        annualDrift: 0.1,
        annualVol: 0.12,
        betaCn: 0.35,
        betaUs: 0.05,
        betaGold: 0.05,
        betaBond: 0.25,
      },
      {
        id: 'div-512890',
        portfolioId: 'dividend-income',
        symbol: '512890.SH',
        name: '红利低波ETF',
        assetClass: 'ETF',
        sector: '高股息策略',
        market: 'CN',
        currency: 'CNY',
        endPrice: 1.16,
        targetWeight: 30,
        annualDrift: 0.11,
        annualVol: 0.13,
        betaCn: 0.55,
        betaUs: 0.08,
        betaGold: 0.05,
        betaBond: 0.15,
      },
      {
        id: 'div-511010',
        portfolioId: 'dividend-income',
        symbol: '511010.SH',
        name: '国债ETF',
        assetClass: 'BOND',
        sector: '利率债',
        market: 'CN',
        currency: 'CNY',
        endPrice: 112.45,
        targetWeight: 25,
        annualDrift: 0.042,
        annualVol: 0.035,
        betaCn: -0.15,
        betaUs: -0.05,
        betaGold: 0.12,
        betaBond: 0.8,
      },
      {
        id: 'div-518880',
        portfolioId: 'dividend-income',
        symbol: '518880.SH',
        name: '黄金ETF',
        assetClass: 'GOLD',
        sector: '贵金属',
        market: 'CN',
        currency: 'CNY',
        endPrice: 6.18,
        targetWeight: 10,
        annualDrift: 0.15,
        annualVol: 0.13,
        betaCn: -0.05,
        betaUs: 0.02,
        betaGold: 0.85,
        betaBond: 0.15,
      },
      {
        id: 'div-sgov',
        portfolioId: 'dividend-income',
        symbol: 'SGOV',
        name: '短期美债ETF',
        assetClass: 'BOND',
        sector: '美元现金债',
        market: 'US',
        currency: 'USD',
        endPrice: 100.42,
        targetWeight: 10,
        annualDrift: 0.048,
        annualVol: 0.012,
        betaCn: 0.0,
        betaUs: 0.02,
        betaGold: 0.02,
        betaBond: 0.45,
      },
    ];

    const allSpecs = [...coreSpecs, ...divSpecs];
    const seriesBySymbol = new Map<string, number[]>();

    const insertPrice = db.prepare(
      'INSERT OR IGNORE INTO price_history (symbol, date, close) VALUES (?, ?, ?)'
    );

    for (const spec of allSpecs) {
      if (!seriesBySymbol.has(spec.symbol)) {
        const prices = generatePriceSeries(tradingDates, factors, spec, rand);
        seriesBySymbol.set(spec.symbol, prices);
        for (let i = 0; i < tradingDates.length; i++) {
          insertPrice.run(spec.symbol, tradingDates[i], prices[i]);
        }
      }
    }

    // Seed benchmarks
    const benchSpecs = [
      {
        symbol: 'BENCH:CSI300',
        endPrice: 3980,
        annualDrift: 0.1,
        annualVol: 0.17,
        betaCn: 0.82,
        betaUs: 0.12,
        betaGold: -0.04,
        betaBond: 0.04,
      },
      {
        symbol: 'BENCH:SP500',
        endPrice: 5980,
        annualDrift: 0.15,
        annualVol: 0.15,
        betaCn: 0.12,
        betaUs: 0.84,
        betaGold: 0.0,
        betaBond: 0.03,
      },
      {
        symbol: 'BENCH:BALANCED6040',
        endPrice: 124.5,
        annualDrift: 0.095,
        annualVol: 0.095,
        betaCn: 0.34,
        betaUs: 0.36,
        betaGold: 0.08,
        betaBond: 0.38,
      },
    ];

    for (const b of benchSpecs) {
      const prices = generatePriceSeries(tradingDates, factors, b, rand);
      for (let i = 0; i < tradingDates.length; i++) {
        insertPrice.run(b.symbol, tradingDates[i], prices[i]);
      }
    }

    const insertAsset = db.prepare(`
      INSERT INTO assets (
        id, portfolio_id, symbol, name, asset_class, sector, market, currency,
        current_price, prev_close, target_weight, price_source, price_updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const lastIdx = tradingDates.length - 1;
    const prevIdx = tradingDates.length - 2;
    const updatedTimestamp = '2026-11-27T15:00:00.000Z';

    for (const spec of allSpecs) {
      const prices = seriesBySymbol.get(spec.symbol)!;
      insertAsset.run(
        spec.id,
        spec.portfolioId,
        spec.symbol,
        spec.name,
        spec.assetClass,
        spec.sector,
        spec.market,
        spec.currency,
        prices[lastIdx],
        prices[prevIdx],
        spec.targetWeight,
        'seed',
        updatedTimestamp
      );
    }

    // Target asset class weights
    const insertTargetClass = db.prepare(
      'INSERT INTO target_class_weights (portfolio_id, asset_class, target_weight) VALUES (?, ?, ?)'
    );
    const coreClassTargets: Array<[AssetClass, number]> = [
      ['EQUITY', 46],
      ['ETF', 34],
      ['BOND', 8],
      ['GOLD', 7],
      ['ALTERNATIVE', 0],
      ['CASH', 5],
    ];
    for (const [cls, w] of coreClassTargets) {
      insertTargetClass.run('core-global', cls, w);
    }

    const divClassTargets: Array<[AssetClass, number]> = [
      ['EQUITY', 25],
      ['ETF', 30],
      ['BOND', 35],
      ['GOLD', 10],
      ['ALTERNATIVE', 0],
      ['CASH', 0],
    ];
    for (const [cls, w] of divClassTargets) {
      insertTargetClass.run('dividend-income', cls, w);
    }

    // Helper to look up historical close on a trading index
    const priceAt = (symbol: string, idx: number): { date: string; price: number } => {
      const series = seriesBySymbol.get(symbol)!;
      return {
        date: tradingDates[idx],
        price: series[idx],
      };
    };

    const insertTx = db.prepare(`
      INSERT INTO transactions (
        id, portfolio_id, asset_id, type, date, shares, price, amount, fee, currency, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let txSeq = 1;
    const addTx = (
      portfolioId: string,
      assetId: string | null,
      type: 'BUY' | 'SELL' | 'DIVIDEND' | 'DEPOSIT' | 'WITHDRAW',
      date: string,
      shares: number,
      price: number,
      amount: number,
      fee: number,
      currency: Currency,
      note: string
    ) => {
      const id = `tx-${String(txSeq++).padStart(3, '0')}`;
      insertTx.run(
        id,
        portfolioId,
        assetId,
        type,
        date,
        shares,
        price,
        Number(amount.toFixed(2)),
        Number(fee.toFixed(2)),
        currency,
        note,
        `${date}T10:${String((txSeq % 50) + 10).padStart(2, '0')}:00.000Z`
      );
    };

    // --- Core Global Portfolio Transactions (~32 rows, realistic 2025-2026 history) ---
    // Initial capital injections (CNY, USD, HKD) on index 18 (~mid 2025)
    addTx('core-global', null, 'DEPOSIT', tradingDates[18], 0, 0, 960000, 0, 'CNY', '初始人民币账户入金');
    addTx('core-global', null, 'DEPOSIT', tradingDates[18], 0, 0, 64000, 0, 'USD', '美元券商账户初始入金');
    addTx('core-global', null, 'DEPOSIT', tradingDates[18], 0, 0, 195000, 0, 'HKD', '港股通初始资金划转');

    const buyAt = (
      portfolioId: string,
      assetId: string,
      symbol: string,
      idx: number,
      shares: number,
      currency: Currency,
      feeRate: number,
      note: string
    ) => {
      const p = priceAt(symbol, idx);
      const amt = shares * p.price;
      const fee = Math.max(5, amt * feeRate);
      addTx(portfolioId, assetId, 'BUY', p.date, shares, p.price, amt, fee, currency, note);
    };

    // Round 1 initial建仓 (idx 22-31)
    buyAt('core-global', 'asset-510300', '510300.SH', 22, 50000, 'CNY', 0.00025, '核心宽基首笔建仓');
    buyAt('core-global', 'asset-600519', '600519.SH', 23, 100, 'CNY', 0.0003, '消费龙头底仓配置');
    buyAt('core-global', 'asset-300750', '300750.SZ', 24, 350, 'CNY', 0.0003, '新能源电池核心仓位');
    buyAt('core-global', 'asset-600900', '600900.SH', 25, 3400, 'CNY', 0.0003, '高股息水电防守配置');
    buyAt('core-global', 'asset-511010', '511010.SH', 26, 1100, 'CNY', 0.0001, '利率债压舱石建仓');
    buyAt('core-global', 'asset-518880', '518880.SH', 27, 15000, 'CNY', 0.0002, '黄金对冲仓位建立');
    buyAt('core-global', 'asset-0700', '0700.HK', 28, 300, 'HKD', 0.0008, '港股互联网龙头建仓');
    buyAt('core-global', 'asset-voo', 'VOO', 29, 55, 'USD', 0.0002, '美股标普500核心配置');
    buyAt('core-global', 'asset-nvda', 'NVDA', 30, 140, 'USD', 0.0003, 'AI 算力龙头建仓');
    buyAt('core-global', 'asset-msft', 'MSFT', 31, 28, 'USD', 0.0003, '企业级软件配置');

    // Mid-period cash deposit + dip buying (idx 120-212)
    addTx('core-global', null, 'DEPOSIT', tradingDates[120], 0, 0, 180000, 0, 'CNY', '年度奖金追加定投');
    addTx('core-global', null, 'DEPOSIT', tradingDates[145], 0, 0, 14000, 0, 'USD', '季度美元定投划转');

    buyAt('core-global', 'asset-510300', '510300.SH', 124, 25000, 'CNY', 0.00025, '定投加仓沪深300');
    buyAt('core-global', 'asset-300750', '300750.SZ', 196, 200, 'CNY', 0.0003, '春季回调逢低加仓');
    buyAt('core-global', 'asset-600900', '600900.SH', 202, 1600, 'CNY', 0.0003, '增配高股息电力');
    buyAt('core-global', 'asset-518880', '518880.SH', 205, 6000, 'CNY', 0.0002, '增配黄金对冲通胀');
    buyAt('core-global', 'asset-0700', '0700.HK', 208, 100, 'HKD', 0.0008, '港股低估区间补仓');
    buyAt('core-global', 'asset-voo', 'VOO', 150, 20, 'USD', 0.0002, '标普500季度定投');
    buyAt('core-global', 'asset-msft', 'MSFT', 212, 7, 'USD', 0.0003, '回调加仓微软');

    // Partial profit-taking sell on NVDA (idx 285)
    {
      const p = priceAt('NVDA', 285);
      const shares = 35;
      const amt = shares * p.price;
      addTx('core-global', 'asset-nvda', 'SELL', p.date, shares, p.price, amt, 6.5, 'USD', '高位部分止盈锁定收益');
    }

    // Reinvest partial CNY cash at idx 310
    buyAt('core-global', 'asset-510300', '510300.SH', 310, 5000, 'CNY', 0.00025, '三季度再平衡补仓');
    buyAt('core-global', 'asset-511010', '511010.SH', 320, 200, 'CNY', 0.0001, '增持国债降低组合波动');

    // Realistic dividend payouts across 2025-2026
    addTx('core-global', 'asset-600900', 'DIVIDEND', tradingDates[95], 0, 0, 2880, 0, 'CNY', '长江电力年度分红');
    addTx('core-global', 'asset-600519', 'DIVIDEND', tradingDates[112], 0, 0, 3260, 0, 'CNY', '贵州茅台现金分红');
    addTx('core-global', 'asset-voo', 'DIVIDEND', tradingDates[130], 0, 0, 240, 24, 'USD', 'VOO 季度股息派发');
    addTx('core-global', 'asset-msft', 'DIVIDEND', tradingDates[165], 0, 0, 95, 9.5, 'USD', 'MSFT 季度股息');
    addTx('core-global', 'asset-0700', 'DIVIDEND', tradingDates[220], 0, 0, 1420, 0, 'HKD', '腾讯控股年度派息');
    addTx('core-global', 'asset-600900', 'DIVIDEND', tradingDates[275], 0, 0, 4410, 0, 'CNY', '长江电力2026分红');
    addTx('core-global', 'asset-600519', 'DIVIDEND', tradingDates[295], 0, 0, 3480, 0, 'CNY', '贵州茅台中期派息');
    addTx('core-global', 'asset-voo', 'DIVIDEND', tradingDates[330], 0, 0, 290, 29, 'USD', 'VOO 三季度股息');
    addTx('core-global', 'asset-510300', 'DIVIDEND', tradingDates[345], 0, 0, 4200, 0, 'CNY', '沪深300ETF年度分红');

    // --- Dividend Income Portfolio Transactions ---
    addTx('dividend-income', null, 'DEPOSIT', tradingDates[35], 0, 0, 560000, 0, 'CNY', '稳健红利账户初始本金');
    addTx('dividend-income', null, 'DEPOSIT', tradingDates[35], 0, 0, 66000, 0, 'USD', '美元短期国债配置资金');
    buyAt('dividend-income', 'div-600900', '600900.SH', 38, 5200, 'CNY', 0.0003, '建仓高股息水电资产');
    buyAt('dividend-income', 'div-512890', '512890.SH', 39, 155000, 'CNY', 0.00025, '建仓红利低波ETF');
    buyAt('dividend-income', 'div-511010', '511010.SH', 40, 1300, 'CNY', 0.0001, '建仓中长久期国债');
    buyAt('dividend-income', 'div-518880', '518880.SH', 41, 9500, 'CNY', 0.0002, '配置黄金对冲');
    buyAt('dividend-income', 'div-sgov', 'SGOV', 42, 620, 'USD', 0.0001, '配置美元短债现金流');
    addTx('dividend-income', 'div-600900', 'DIVIDEND', tradingDates[140], 0, 0, 4680, 0, 'CNY', '长江电力现金分红');
    addTx('dividend-income', 'div-512890', 'DIVIDEND', tradingDates[210], 0, 0, 6820, 0, 'CNY', '红利低波ETF分红');
    addTx('dividend-income', 'div-sgov', 'DIVIDEND', tradingDates[270], 0, 0, 265, 0, 'USD', 'SGOV 季度派息');
    addTx('dividend-income', 'div-600900', 'DIVIDEND', tradingDates[335], 0, 0, 4940, 0, 'CNY', '长江电力年度分红');

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
