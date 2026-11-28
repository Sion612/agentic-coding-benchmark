import { describe, expect, it } from 'vitest';
import {
  computeCorrelationMatrix,
  computePositions,
  computeRebalancePlan,
  computeStressTest,
  computeTWRAndRisk,
  computeXIRR,
  convertCurrency,
} from '../shared/finance.js';
import type { Asset, FxRates, HoldingSnapshot, Transaction } from '../shared/types.js';

const fxRates: FxRates = { CNY: 1, USD: 7.2, HKD: 0.92 };

describe('shared financial engine', () => {
  it('computes weighted average cost basis, realized P&L, dividends, and multi-currency cash', () => {
    const assets: Asset[] = [
      {
        id: 'a1',
        portfolioId: 'p1',
        symbol: 'AAPL',
        name: 'Apple',
        assetClass: 'EQUITY',
        sector: 'Tech',
        market: 'US',
        currency: 'USD',
        currentPrice: 200,
        prevClose: 198,
        targetWeight: 50,
        priceSource: 'manual',
        priceUpdatedAt: '2026-11-27T00:00:00Z',
      },
    ];

    const txs: Transaction[] = [
      {
        id: 't1',
        portfolioId: 'p1',
        assetId: null,
        type: 'DEPOSIT',
        date: '2026-01-01',
        shares: 0,
        price: 0,
        amount: 10000,
        fee: 0,
        currency: 'USD',
        note: '',
        createdAt: '2026-01-01T09:00:00Z',
      },
      {
        id: 't2',
        portfolioId: 'p1',
        assetId: 'a1',
        type: 'BUY',
        date: '2026-01-02',
        shares: 20,
        price: 100,
        amount: 2000,
        fee: 10,
        currency: 'USD',
        note: '',
        createdAt: '2026-01-02T09:00:00Z',
      },
      {
        id: 't3',
        portfolioId: 'p1',
        assetId: 'a1',
        type: 'BUY',
        date: '2026-02-01',
        shares: 20,
        price: 150,
        amount: 3000,
        fee: 10,
        currency: 'USD',
        note: '',
        createdAt: '2026-02-01T09:00:00Z',
      },
      {
        id: 't4',
        portfolioId: 'p1',
        assetId: 'a1',
        type: 'SELL',
        date: '2026-03-01',
        shares: 10,
        price: 180,
        amount: 1800,
        fee: 10,
        currency: 'USD',
        note: '',
        createdAt: '2026-03-01T09:00:00Z',
      },
      {
        id: 't5',
        portfolioId: 'p1',
        assetId: 'a1',
        type: 'DIVIDEND',
        date: '2026-04-01',
        shares: 0,
        price: 0,
        amount: 100,
        fee: 10,
        currency: 'USD',
        note: '',
        createdAt: '2026-04-01T09:00:00Z',
      },
    ];

    const res = computePositions(assets, txs, fxRates, 'CNY');
    const pos = res.positions.get('a1')!;

    // Total cost of 40 shares = 2010 + 3010 = 5020 -> avgCost = 125.5
    expect(pos.shares).toBeCloseTo(30, 6);
    expect(pos.avgCost).toBeCloseTo(125.5, 4);
    expect(pos.costBasis).toBeCloseTo(3765, 4);
    // Sell proceeds net = 1790; cost removed = 1255; realized = 535 USD
    expect(pos.realizedPnl).toBeCloseTo(535, 4);
    expect(pos.realizedPnlBase).toBeCloseTo(535 * 7.2, 2);
    expect(pos.dividends).toBeCloseTo(90, 4);
    // Cash USD = 10000 - 2010 - 3010 + 1790 + 90 = 6860
    expect(res.cashByCurrency.USD).toBeCloseTo(6860, 4);
    expect(res.totalCashBase).toBeCloseTo(convertCurrency(6860, 'USD', 'CNY', fxRates), 2);
  });

  it('solves XIRR accurately on multi-date cashflows', () => {
    const rate = computeXIRR([
      { date: '2025-01-01', amount: -10000 },
      { date: '2025-07-02', amount: -5000 },
      { date: '2026-01-01', amount: 16800 },
    ]);
    expect(rate).not.toBeNull();
    // Exact check: NPV at solved rate should be near 0
    const r = rate!;
    const npv =
      -10000 +
      -5000 / Math.pow(1 + r, 182 / 365) +
      16800 / Math.pow(1 + r, 365 / 365);
    expect(Math.abs(npv)).toBeLessThan(1e-2);
    expect(r).toBeGreaterThan(0.12);
    expect(r).toBeLessThan(0.18);
  });

  it('keeps Time-Weighted Return invariant to mid-period external cash deposits', () => {
    // Day 0: 100k, Day 1: grows 10% to 110k + 100k deposit = 210k, Day 2: grows 10% to 231k
    // Cumulative TWR must be (1.1 * 1.1) - 1 = 21%
    const { performance, risk } = computeTWRAndRisk(
      [
        { date: '2026-01-01', navBase: 100_000, netFlowBase: 100_000, benchmarkClose: 100 },
        { date: '2026-01-02', navBase: 210_000, netFlowBase: 100_000, benchmarkClose: 105 },
        { date: '2026-01-03', navBase: 231_000, netFlowBase: 0, benchmarkClose: 110 },
      ],
      0.025
    );

    expect(performance[performance.length - 1].twrPct).toBeCloseTo(21.0, 4);
    expect(performance[performance.length - 1].benchmarkPct).toBeCloseTo(10.0, 4);
    expect(risk.maxDrawdownPct).toBeCloseTo(0, 4);
  });

  it('computes max drawdown, volatility, Sharpe, and Sortino accurately', () => {
    const { risk } = computeTWRAndRisk(
      [
        { date: '2026-01-01', navBase: 100, netFlowBase: 0, benchmarkClose: 100 },
        { date: '2026-01-02', navBase: 120, netFlowBase: 0, benchmarkClose: 110 },
        { date: '2026-01-03', navBase: 90, netFlowBase: 0, benchmarkClose: 95 },
        { date: '2026-01-04', navBase: 108, netFlowBase: 0, benchmarkClose: 105 },
      ],
      0.02
    );

    // Peak 120 -> trough 90 is -25% drawdown
    expect(risk.maxDrawdownPct).toBeCloseTo(-25.0, 3);
    expect(risk.maxDrawdownPeakDate).toBe('2026-01-02');
    expect(risk.maxDrawdownTroughDate).toBe('2026-01-03');
    expect(risk.annualVolatilityPct).toBeGreaterThan(0);
    expect(Number.isFinite(risk.sharpeRatio)).toBe(true);
    expect(Number.isFinite(risk.sortinoRatio)).toBe(true);
    expect(risk.beta).toBeNull(); // < 10 paired days returns null

    const longSeries = Array.from({ length: 14 }, (_, i) => ({
      date: `2026-01-${String(i + 1).padStart(2, '0')}`,
      navBase: 100 * Math.pow(1 + (i % 2 === 0 ? 0.015 : -0.008), i),
      netFlowBase: 0,
      benchmarkClose: 100 * Math.pow(1 + (i % 2 === 0 ? 0.01 : -0.005), i),
    }));
    const longRisk = computeTWRAndRisk(longSeries, 0.02).risk;
    expect(longRisk.beta).not.toBeNull();
  });

  it('computes symmetric Pearson correlation matrix bounded in [-1, 1]', () => {
    const corr = computeCorrelationMatrix([
      { symbol: 'A', label: 'A', returns: [0.01, 0.02, -0.01, 0.03, -0.02] },
      { symbol: 'B', label: 'B', returns: [-0.01, -0.02, 0.01, -0.03, 0.02] },
      { symbol: 'C', label: 'C', returns: [0.01, 0.02, -0.01, 0.03, -0.02] },
    ]);

    expect(corr.matrix[0][0]).toBe(1);
    expect(corr.matrix[0][1]).toBe(-1);
    expect(corr.matrix[1][0]).toBe(-1);
    expect(corr.matrix[0][2]).toBe(1);
  });

  it('calculates rebalance actions with incremental cash and tolerance threshold', () => {
    const plan = computeRebalancePlan(
      [
        { key: 'EQ', label: '股票', currentValueBase: 60_000, targetWeightPct: 50, currentPriceBase: null },
        { key: 'BD', label: '债券', currentValueBase: 40_000, targetWeightPct: 50, currentPriceBase: 100 },
      ],
      20_000,
      1.0
    );

    // Total after inflow = 120k -> 60k EQ (delta 0, HOLD) and 60k BD (delta +20k, BUY 200 shares)
    expect(plan[0].deltaBase).toBeCloseTo(0, 2);
    expect(plan[0].action).toBe('HOLD');
    expect(plan[1].deltaBase).toBeCloseTo(20_000, 2);
    expect(plan[1].estimatedShares).toBeCloseTo(200, 2);
    expect(plan[1].action).toBe('BUY');
  });

  it('computes multi-asset stress test including USD FX shock', () => {
    const holdings: HoldingSnapshot[] = [
      {
        asset: {
          id: 'us1',
          portfolioId: 'p1',
          symbol: 'VOO',
          name: 'VOO',
          assetClass: 'ETF',
          sector: 'US',
          market: 'US',
          currency: 'USD',
          currentPrice: 500,
          prevClose: 500,
          targetWeight: 50,
          priceSource: 'seed',
          priceUpdatedAt: '',
        },
        shares: 100,
        avgCost: 450,
        avgCostBase: 3240,
        costBasisBase: 324000,
        marketValue: 50000,
        marketValueBase: 100_000,
        dailyPnlBase: 0,
        dailyPnlPct: 0,
        unrealizedPnlBase: 0,
        unrealizedPnlPct: 0,
        realizedPnlBase: 0,
        dividendsBase: 0,
        totalPnlBase: 0,
        weightPct: 50,
        targetWeightPct: 50,
        driftPct: 0,
        recentPrices: [],
      },
      {
        asset: {
          id: 'cn1',
          portfolioId: 'p1',
          symbol: '511010.SH',
          name: '国债ETF',
          assetClass: 'BOND',
          sector: 'Bond',
          market: 'CN',
          currency: 'CNY',
          currentPrice: 100,
          prevClose: 100,
          targetWeight: 50,
          priceSource: 'seed',
          priceUpdatedAt: '',
        },
        shares: 1000,
        avgCost: 100,
        avgCostBase: 100,
        costBasisBase: 100000,
        marketValue: 100000,
        marketValueBase: 100_000,
        dailyPnlBase: 0,
        dailyPnlPct: 0,
        unrealizedPnlBase: 0,
        unrealizedPnlPct: 0,
        realizedPnlBase: 0,
        dividendsBase: 0,
        totalPnlBase: 0,
        weightPct: 50,
        targetWeightPct: 50,
        driftPct: 0,
        recentPrices: [],
      },
    ];

    const res = computeStressTest(holdings, 50_000, {
      equityPct: 0,
      etfPct: -20,
      bondPct: 5,
      goldPct: 0,
      alternativePct: 0,
      usdFxPct: 10,
    });

    // VOO: 100k * 0.8 * 1.1 = 88k; Bond: 100k * 1.05 = 105k; Cash: 50k -> total 243k (before 250k)
    expect(res.beforeNavBase).toBeCloseTo(250_000, 2);
    expect(res.afterNavBase).toBeCloseTo(243_000, 2);
    expect(res.deltaBase).toBeCloseTo(-7_000, 2);
  });
});
