import type { DatabaseSync } from 'node:sqlite';
import {
  buildAllocations,
  buildEquityAndRiskAnalytics,
  buildFxMap,
  buildHealthAlerts,
  computePositions,
} from '../shared/finance/index.js';
import type {
  AppSettings,
  Asset,
  BenchmarkCode,
  BenchmarkPoint,
  ChartRange,
  ColorConvention,
  CostBasisMethod,
  Currency,
  FxRate,
  OverviewResponse,
  Portfolio,
  PortfolioSummaryRow,
  PricePoint,
  TargetAllocation,
  ThemeMode,
  Transaction,
} from '../shared/types.js';

export function readSettings(db: DatabaseSync): AppSettings {
  const rows = db.prepare(`SELECT key, value FROM settings`).all() as Array<{ key: string; value: string }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    baseCurrency: (map.get('baseCurrency') as Currency) || 'CNY',
    theme: (map.get('theme') as ThemeMode) || 'light',
    colorConvention: (map.get('colorConvention') as ColorConvention) || 'cn',
    costBasisMethod: (map.get('costBasisMethod') as CostBasisMethod) || 'WAC',
    riskFreeRate: Number(map.get('riskFreeRate') ?? '2.5') || 2.5,
    driftThreshold: Number(map.get('driftThreshold') ?? '5') || 5,
    privacyMode: map.get('privacyMode') === 'true',
    isDemoData: map.get('isDemoData') === 'true',
  };
}

function getRangeStartDate(range: ChartRange, latestDate: string): string | null {
  if (range === 'ALL') return null;
  const [y, m, d] = latestDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));

  switch (range) {
    case '1M':
      dt.setUTCMonth(dt.getUTCMonth() - 1);
      break;
    case '3M':
      dt.setUTCMonth(dt.getUTCMonth() - 3);
      break;
    case '6M':
      dt.setUTCMonth(dt.getUTCMonth() - 6);
      break;
    case 'YTD':
      return `${y}-01-01`;
    case '1Y':
      dt.setUTCFullYear(dt.getUTCFullYear() - 1);
      break;
  }
  return dt.toISOString().slice(0, 10);
}

export function getOverviewPayload(
  db: DatabaseSync,
  options: {
    portfolioId?: string;
    range?: ChartRange;
    benchmark?: BenchmarkCode;
  }
): OverviewResponse {
  const settings = readSettings(db);
  const portfolioId = options.portfolioId || 'ALL';
  const range: ChartRange = options.range || 'ALL';

  const portfolios = db.prepare(`SELECT * FROM portfolios ORDER BY created_at ASC`).all() as unknown as Portfolio[];
  const assets = db.prepare(`SELECT * FROM assets ORDER BY symbol ASC`).all() as unknown as Asset[];
  const transactions = db
    .prepare(`SELECT * FROM transactions ORDER BY trade_date DESC, created_at DESC`)
    .all() as unknown as Transaction[];
  const priceHistory = db
    .prepare(`SELECT * FROM price_history ORDER BY date ASC`)
    .all() as unknown as PricePoint[];
  const benchmarkHistory = db
    .prepare(`SELECT * FROM benchmark_history ORDER BY date ASC`)
    .all() as unknown as BenchmarkPoint[];
  const fxRates = db.prepare(`SELECT * FROM fx_rates`).all() as unknown as FxRate[];
  const targets = db.prepare(`SELECT * FROM target_allocations`).all() as unknown as TargetAllocation[];

  const fxMap = buildFxMap(fxRates);

  const selectedPortfolio = portfolios.find((p) => p.id === portfolioId);
  const benchmark: BenchmarkCode = options.benchmark || selectedPortfolio?.benchmark || 'CSI300';

  const pos = computePositions({
    transactions,
    assets,
    fxMap,
    baseCurrency: settings.baseCurrency,
    costBasisMethod: settings.costBasisMethod,
    portfolioId,
  });

  const analytics = buildEquityAndRiskAnalytics({
    transactions,
    assets,
    priceHistory,
    benchmarkHistory,
    benchmarkCode: benchmark,
    fxMap,
    baseCurrency: settings.baseCurrency,
    portfolioId,
    riskFreeRatePct: settings.riskFreeRate,
    closedTradeStats: pos.closedTradeStats,
    holdings: pos.holdings,
    currentNetWorthBase: pos.totalNetWorthBase,
  });

  // Portfolio-level breakdown summaries
  const portfolioSummaries: PortfolioSummaryRow[] = portfolios.map((p) => {
    const pPos = computePositions({
      transactions,
      assets,
      fxMap,
      baseCurrency: settings.baseCurrency,
      costBasisMethod: settings.costBasisMethod,
      portfolioId: p.id,
    });
    const pTotalReturnBase = pPos.totalNetWorthBase - pPos.netInvestedBase;
    const pTotalReturnPct =
      pPos.netInvestedBase > 0.01 ? (pTotalReturnBase / pPos.netInvestedBase) * 100 : 0;

    return {
      portfolio: p,
      netWorthBase: pPos.totalNetWorthBase,
      holdingsValueBase: pPos.totalHoldingsValueBase,
      cashBase: pPos.totalCashBase,
      unrealizedPnlBase: pPos.totalUnrealizedPnlBase,
      totalReturnPct: pTotalReturnPct,
      dayChangeBase: pPos.dayChangeBase,
      dayChangePct: pPos.dayChangePct,
    };
  });

  // Filter equity & drawdown curves by range and rebase TWR/benchmark to start at 0%
  let filteredEquity = analytics.equitySeries;
  let filteredDrawdown = analytics.drawdownSeries;

  if (filteredEquity.length > 0 && range !== 'ALL') {
    const latestDate = filteredEquity[filteredEquity.length - 1].date;
    const startCutoff = getRangeStartDate(range, latestDate);
    if (startCutoff) {
      const sliced = filteredEquity.filter((p) => p.date >= startCutoff);
      if (sliced.length > 0) {
        const baseTwrFactor = 1 + sliced[0].twrPct / 100;
        const baseBenchFactor = 1 + sliced[0].benchmarkPct / 100;
        filteredEquity = sliced.map((p) => ({
          ...p,
          twrPct:
            baseTwrFactor > 0.01 ? (((1 + p.twrPct / 100) / baseTwrFactor) - 1) * 100 : p.twrPct,
          benchmarkPct:
            baseBenchFactor > 0.01
              ? (((1 + p.benchmarkPct / 100) / baseBenchFactor) - 1) * 100
              : p.benchmarkPct,
        }));
      }
      const slicedDd = filteredDrawdown.filter((p) => p.date >= startCutoff);
      if (slicedDd.length > 0) {
        filteredDrawdown = slicedDd;
      }
    }
  }

  const allocations = buildAllocations(pos.holdings, pos.totalCashBase, pos.totalNetWorthBase);
  const relevantTargets = targets.filter(
    (t) => t.portfolio_id === portfolioId || (portfolioId === 'ALL' && t.portfolio_id === 'ALL')
  );

  const healthAlerts = buildHealthAlerts({
    holdings: pos.holdings,
    totalCashBase: pos.totalCashBase,
    totalNetWorthBase: pos.totalNetWorthBase,
    targets: relevantTargets,
    allocationsByClass: allocations.byAssetClass,
    driftThresholdPct: settings.driftThreshold,
  });

  const totalReturnBase = pos.totalNetWorthBase - pos.netInvestedBase;
  const totalReturnPct =
    pos.netInvestedBase > 0.01 ? (totalReturnBase / pos.netInvestedBase) * 100 : 0;
  const unrealizedPnlPct =
    pos.totalCostBasisBase > 0.01 ? (pos.totalUnrealizedPnlBase / pos.totalCostBasisBase) * 100 : 0;
  const cashWeightPct =
    pos.totalNetWorthBase > 0.01 ? (pos.totalCashBase / pos.totalNetWorthBase) * 100 : 0;

  return {
    portfolioId,
    baseCurrency: settings.baseCurrency,
    costBasisMethod: settings.costBasisMethod,
    range,
    benchmark,
    fxMap,
    kpis: {
      totalNetWorthBase: pos.totalNetWorthBase,
      holdingsValueBase: pos.totalHoldingsValueBase,
      cashBase: pos.totalCashBase,
      cashWeightPct,
      costBasisBase: pos.totalCostBasisBase,
      netInvestedBase: pos.netInvestedBase,
      dayChangeBase: pos.dayChangeBase,
      dayChangePct: pos.dayChangePct,
      unrealizedPnlBase: pos.totalUnrealizedPnlBase,
      unrealizedPnlPct,
      realizedPnlBase: pos.totalRealizedPnlBase,
      dividendsBase: pos.totalDividendsBase,
      feesBase: pos.totalFeesBase,
      totalReturnBase,
      totalReturnPct,
      xirrPct: analytics.riskMetrics.xirrPct,
      twrPct: analytics.riskMetrics.twrPct,
      maxDrawdownPct: analytics.riskMetrics.maxDrawdownPct,
    },
    holdings: pos.holdings,
    cashBalances: pos.cashBalances,
    portfolioSummaries,
    equitySeries: filteredEquity,
    drawdownSeries: filteredDrawdown,
    monthlyReturns: analytics.monthlyReturns,
    dividendSeries: analytics.dividendSeries,
    riskMetrics: analytics.riskMetrics,
    allocations,
    healthAlerts,
  };
}
