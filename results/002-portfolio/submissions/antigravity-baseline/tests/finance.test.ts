import { describe, expect, it } from 'vitest';
import {
  buildEquityAndRiskAnalytics,
  buildFxMap,
  calculateXIRR,
  computePositions,
  computeRebalancePlan,
  convertCurrency,
  holdingsToCsv,
  parseTransactionCsvRows,
  transactionsToCsv,
} from '../shared/finance/index.js';
import type { Asset, BenchmarkPoint, Portfolio, PricePoint, TargetAllocation, Transaction } from '../shared/types.js';

const FX_MAP = buildFxMap([
  { currency: 'CNY', rate_to_cny: 1, updated_at: '2026-01-01' },
  { currency: 'USD', rate_to_cny: 7.2, updated_at: '2026-01-01' },
  { currency: 'HKD', rate_to_cny: 0.92, updated_at: '2026-01-01' },
]);

const SAMPLE_ASSETS: Asset[] = [
  {
    id: 'a1',
    symbol: 'AAPL',
    name: '苹果',
    asset_class: 'EQUITY',
    market: 'US',
    currency: 'USD',
    sector: '科技',
    current_price: 200,
    previous_close: 195,
    price_updated_at: '2026-06-01',
    notes: '',
  },
  {
    id: 'a2',
    symbol: '510300.SS',
    name: '沪深300ETF',
    asset_class: 'ETF',
    market: 'CN',
    currency: 'CNY',
    sector: '宽基',
    current_price: 4.0,
    previous_close: 3.9,
    price_updated_at: '2026-06-01',
    notes: '',
  },
];

describe('Shared Financial Engine', () => {
  it('computes WAC vs FIFO realized P&L accurately on multi-lot sells', () => {
    const txs: Transaction[] = [
      {
        id: 't1',
        portfolio_id: 'p1',
        asset_id: null,
        type: 'DEPOSIT',
        trade_date: '2026-01-01',
        quantity: 5000,
        price: 1,
        fee: 0,
        currency: 'USD',
        affects_cash: 1,
        notes: '',
        created_at: '2026-01-01T00:00:00Z',
      },
      {
        id: 't2',
        portfolio_id: 'p1',
        asset_id: 'a1',
        type: 'BUY',
        trade_date: '2026-01-02',
        quantity: 10,
        price: 100,
        fee: 0,
        currency: 'USD',
        affects_cash: 1,
        notes: 'Lot 1',
        created_at: '2026-01-02T00:00:00Z',
      },
      {
        id: 't3',
        portfolio_id: 'p1',
        asset_id: 'a1',
        type: 'BUY',
        trade_date: '2026-02-01',
        quantity: 10,
        price: 150,
        fee: 0,
        currency: 'USD',
        affects_cash: 1,
        notes: 'Lot 2',
        created_at: '2026-02-01T00:00:00Z',
      },
      {
        id: 't4',
        portfolio_id: 'p1',
        asset_id: 'a1',
        type: 'SELL',
        trade_date: '2026-03-01',
        quantity: 10,
        price: 180,
        fee: 0,
        currency: 'USD',
        affects_cash: 1,
        notes: 'Partial sell',
        created_at: '2026-03-01T00:00:00Z',
      },
    ];

    const wac = computePositions({
      transactions: txs,
      assets: SAMPLE_ASSETS,
      fxMap: FX_MAP,
      baseCurrency: 'USD',
      costBasisMethod: 'WAC',
    });

    const fifo = computePositions({
      transactions: txs,
      assets: SAMPLE_ASSETS,
      fxMap: FX_MAP,
      baseCurrency: 'USD',
      costBasisMethod: 'FIFO',
    });

    // WAC: avg cost = 125 -> realized = (180 - 125) * 10 = 550; remaining cost = 1250
    expect(wac.holdings[0].shares).toBeCloseTo(10, 6);
    expect(wac.holdings[0].avgCostNative).toBeCloseTo(125, 6);
    expect(wac.totalRealizedPnlBase).toBeCloseTo(550, 6);

    // FIFO: sold lot 1 (cost 100) -> realized = (180 - 100) * 10 = 800; remaining lot 2 cost = 1500
    expect(fifo.holdings[0].shares).toBeCloseTo(10, 6);
    expect(fifo.holdings[0].avgCostNative).toBeCloseTo(150, 6);
    expect(fifo.totalRealizedPnlBase).toBeCloseTo(800, 6);

    // Cash: 5000 - 1000 - 1500 + 1800 = 4300 USD
    expect(fifo.totalCashBase).toBeCloseTo(4300, 6);
  });

  it('handles stock splits with zero fake P&L and exact cost preservation', () => {
    const txs: Transaction[] = [
      {
        id: 't1',
        portfolio_id: 'p1',
        asset_id: 'a1',
        type: 'BUY',
        trade_date: '2026-01-02',
        quantity: 10,
        price: 1000,
        fee: 0,
        currency: 'USD',
        affects_cash: 0,
        notes: '',
        created_at: '2026-01-02T00:00:00Z',
      },
      {
        id: 't2',
        portfolio_id: 'p1',
        asset_id: 'a1',
        type: 'SPLIT',
        trade_date: '2026-02-01',
        quantity: 10,
        price: 0,
        fee: 0,
        currency: 'USD',
        affects_cash: 0,
        notes: '10-for-1 split',
        created_at: '2026-02-01T00:00:00Z',
      },
    ];

    const res = computePositions({
      transactions: txs,
      assets: SAMPLE_ASSETS,
      fxMap: FX_MAP,
      baseCurrency: 'CNY',
      costBasisMethod: 'FIFO',
    });

    expect(res.holdings[0].shares).toBeCloseTo(100, 6);
    expect(res.holdings[0].avgCostNative).toBeCloseTo(100, 6);
    expect(res.totalCostBasisBase).toBeCloseTo(convertCurrency(10000, 'USD', 'CNY', FX_MAP), 4);
    expect(res.totalRealizedPnlBase).toBe(0);
  });

  it('computes XIRR accurately for standard annual cash flows', () => {
    // Invest 1000 on 2025-01-01, get 1100 on 2026-01-01 -> exactly 10.00% XIRR
    const xirr = calculateXIRR([
      { date: '2025-01-01', amount: -1000 },
      { date: '2026-01-01', amount: 1100 },
    ]);
    expect(xirr).not.toBeNull();
    expect(xirr!).toBeCloseTo(10.0, 1);

    // Multi-flow negative return test
    const xirrNeg = calculateXIRR([
      { date: '2025-01-01', amount: -1000 },
      { date: '2025-07-01', amount: -500 },
      { date: '2026-01-01', amount: 1200 },
    ]);
    expect(xirrNeg).not.toBeNull();
    expect(xirrNeg!).toBeLessThan(0);
  });

  it('keeps TWR neutral to mid-period external cash deposits', () => {
    const asset: Asset = { ...SAMPLE_ASSETS[1], current_price: 2.0, previous_close: 2.0 };
    const txs: Transaction[] = [
      {
        id: 't1',
        portfolio_id: 'p1',
        asset_id: null,
        type: 'DEPOSIT',
        trade_date: '2026-01-01',
        quantity: 1000,
        price: 1,
        fee: 0,
        currency: 'CNY',
        affects_cash: 1,
        notes: '',
        created_at: '2026-01-01T00:00:00Z',
      },
      {
        id: 't2',
        portfolio_id: 'p1',
        asset_id: 'a2',
        type: 'BUY',
        trade_date: '2026-01-01',
        quantity: 1000,
        price: 1.0,
        fee: 0,
        currency: 'CNY',
        affects_cash: 1,
        notes: '',
        created_at: '2026-01-01T01:00:00Z',
      },
      // Huge deposit on day 2 when price is unchanged at 1.0 (0% market return)
      {
        id: 't3',
        portfolio_id: 'p1',
        asset_id: null,
        type: 'DEPOSIT',
        trade_date: '2026-01-02',
        quantity: 9000,
        price: 1,
        fee: 0,
        currency: 'CNY',
        affects_cash: 1,
        notes: '',
        created_at: '2026-01-02T00:00:00Z',
      },
      {
        id: 't4',
        portfolio_id: 'p1',
        asset_id: 'a2',
        type: 'BUY',
        trade_date: '2026-01-02',
        quantity: 9000,
        price: 1.0,
        fee: 0,
        currency: 'CNY',
        affects_cash: 1,
        notes: '',
        created_at: '2026-01-02T01:00:00Z',
      },
    ];
    const priceHistory: PricePoint[] = [
      { asset_id: 'a2', date: '2026-01-01', close: 1.0 },
      { asset_id: 'a2', date: '2026-01-02', close: 1.0 },
      { asset_id: 'a2', date: '2026-01-03', close: 2.0 },
    ];
    const bench: BenchmarkPoint[] = [
      { code: 'CSI300', date: '2026-01-01', close: 100 },
      { code: 'CSI300', date: '2026-01-02', close: 100 },
      { code: 'CSI300', date: '2026-01-03', close: 105 },
    ];

    const pos = computePositions({
      transactions: txs,
      assets: [asset],
      fxMap: FX_MAP,
      baseCurrency: 'CNY',
      costBasisMethod: 'WAC',
    });

    const analytics = buildEquityAndRiskAnalytics({
      transactions: txs,
      assets: [asset],
      priceHistory,
      benchmarkHistory: bench,
      benchmarkCode: 'CSI300',
      fxMap: FX_MAP,
      baseCurrency: 'CNY',
      riskFreeRatePct: 2.5,
      closedTradeStats: pos.closedTradeStats,
      holdings: pos.holdings,
      currentNetWorthBase: pos.totalNetWorthBase,
      valuationDate: '2026-01-03',
    });

    // Price doubled from 1.0 to 2.0 -> TWR should be ~100% regardless of the 9000 deposit on day 2
    expect(analytics.riskMetrics.twrPct).toBeCloseTo(100, 1);
  });

  it('allocates new cash strictly with zero sells in cash-inflow-only rebalance mode', () => {
    const pos = computePositions({
      transactions: [
        {
          id: 't1',
          portfolio_id: 'p1',
          asset_id: 'a2',
          type: 'BUY',
          trade_date: '2026-01-01',
          quantity: 10000,
          price: 4.0,
          fee: 0,
          currency: 'CNY',
          affects_cash: 0,
          notes: '',
          created_at: '2026-01-01T00:00:00Z',
        },
      ],
      assets: SAMPLE_ASSETS,
      fxMap: FX_MAP,
      baseCurrency: 'CNY',
      costBasisMethod: 'WAC',
    });

    const targets: TargetAllocation[] = [
      { id: '1', portfolio_id: 'ALL', target_type: 'ASSET_CLASS', target_key: 'EQUITY', target_weight: 50 },
      { id: '2', portfolio_id: 'ALL', target_type: 'ASSET_CLASS', target_key: 'ETF', target_weight: 30 },
      { id: '3', portfolio_id: 'ALL', target_type: 'ASSET_CLASS', target_key: 'BOND', target_weight: 20 },
    ];

    const plan = computeRebalancePlan({
      holdings: pos.holdings,
      cashTotalBase: 0,
      totalNetWorthBase: pos.totalNetWorthBase,
      targets,
      mode: 'ASSET_CLASS',
      noSellMode: true,
      newCashBase: 20000,
      driftThresholdPct: 5,
      fxMap: FX_MAP,
      baseCurrency: 'CNY',
    });

    expect(plan.totalSellBase).toBe(0);
    expect(plan.totalBuyBase).toBeCloseTo(20000, 4);
    expect(plan.rows.every((r) => r.action !== 'SELL')).toBe(true);
  });

  it('round-trips Chinese CSV export and import cleanly with quoted notes and BOM', () => {
    const portfolios: Portfolio[] = [
      {
        id: 'p1',
        name: '核心稳健账户',
        description: '',
        color: '#2563EB',
        benchmark: 'CSI300',
        created_at: '2026-01-01',
      },
    ];
    const txs: Transaction[] = [
      {
        id: 'tx1',
        portfolio_id: 'p1',
        asset_id: 'a2',
        type: 'BUY',
        trade_date: '2026-05-12',
        quantity: 1000,
        price: 3.98,
        fee: 5,
        currency: 'CNY',
        affects_cash: 1,
        notes: '震荡回调, 分批买入 "核心底仓"',
        created_at: '2026-05-12T00:00:00Z',
      },
    ];

    const csv = transactionsToCsv(txs, SAMPLE_ASSETS, portfolios);
    expect(csv.startsWith('\uFEFF')).toBe(true);

    const parsed = parseTransactionCsvRows(csv);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].error).toBeUndefined();
    expect(parsed[0].symbol).toBe('510300.SS');
    expect(parsed[0].notes).toBe('震荡回调, 分批买入 "核心底仓"');

    const pos = computePositions({
      transactions: txs,
      assets: SAMPLE_ASSETS,
      fxMap: FX_MAP,
      baseCurrency: 'CNY',
      costBasisMethod: 'WAC',
    });
    const holdCsv = holdingsToCsv(pos.holdings, 'CNY');
    expect(holdCsv).toContain('沪深300ETF');
  });
});
