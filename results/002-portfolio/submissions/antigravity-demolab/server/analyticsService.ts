import type { DatabaseSync } from 'node:sqlite';
import {
  ASSET_CLASS_COLORS,
  ASSET_CLASS_LABELS,
  computeCorrelationMatrix,
  computePositions,
  computeTWRAndRisk,
  computeXIRR,
  convertCurrency,
  sortTransactionsChronological,
  type DailyNavInput,
} from '../shared/finance.js';
import type {
  AllocationSlice,
  AssetClass,
  BenchmarkCode,
  Currency,
  HoldingSnapshot,
  Market,
  MonthlyCashflow,
  PortfolioSnapshot,
  PricePoint,
  TimeRange,
} from '../shared/types.js';
import {
  getPortfolio,
  getSettings,
  getTargetClassWeights,
  listAssets,
  listTransactions,
} from './repository.js';

const MARKET_LABELS: Record<Market, string> = {
  CN: 'A股市场 (CNY)',
  US: '美股市场 (USD)',
  HK: '港股市场 (HKD)',
  GLOBAL: '全球综合',
};

const MARKET_COLORS: Record<Market, string> = {
  CN: '#135D43',
  US: '#255C8A',
  HK: '#B07D2B',
  GLOBAL: '#6C5280',
};

const SECTOR_PALETTE = [
  '#135D43',
  '#255C8A',
  '#B07D2B',
  '#6C5280',
  '#2E7D7B',
  '#8C4A3B',
  '#4F6D4A',
  '#63706B',
];

const BENCHMARK_SYMBOL_MAP: Record<BenchmarkCode, string | null> = {
  CSI300: 'BENCH:CSI300',
  SP500: 'BENCH:SP500',
  BALANCED6040: 'BENCH:BALANCED6040',
  NONE: null,
};

function getRangeStartDate(latestDate: string, range: TimeRange): string | null {
  if (range === 'ALL') return null;
  const end = new Date(latestDate + 'T00:00:00Z');
  if (range === 'YTD') {
    return `${end.getUTCFullYear()}-01-01`;
  }
  const d = new Date(end);
  if (range === '1M') d.setUTCMonth(d.getUTCMonth() - 1);
  else if (range === '3M') d.setUTCMonth(d.getUTCMonth() - 3);
  else if (range === '6M') d.setUTCMonth(d.getUTCMonth() - 6);
  else if (range === '1Y') d.setUTCFullYear(d.getUTCFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

export function buildPortfolioSnapshot(
  db: DatabaseSync,
  portfolioId: string,
  range: TimeRange = 'ALL',
  benchmark: BenchmarkCode = 'BALANCED6040',
  baseCurrencyOverride?: Currency
): PortfolioSnapshot {
  const portfolio = getPortfolio(db, portfolioId);
  if (!portfolio) {
    throw new Error(`投资组合不存在: ${portfolioId}`);
  }

  const settings = getSettings(db);
  const baseCurrency = baseCurrencyOverride ?? settings.baseCurrency;
  const fxRates = settings.fxRates;

  const assets = listAssets(db, portfolioId);
  const transactions = listTransactions(db, portfolioId);
  const targetClassWeights = getTargetClassWeights(db, portfolioId);

  const computed = computePositions(assets, transactions, fxRates, baseCurrency);

  // Fetch price history for all portfolio symbols + benchmark
  const benchSymbol = BENCHMARK_SYMBOL_MAP[benchmark];
  const symbols = Array.from(new Set(assets.map((a) => a.symbol)));
  if (benchSymbol) symbols.push(benchSymbol);

  const priceMap = new Map<string, Map<string, number>>();
  const allDatesSet = new Set<string>();

  if (symbols.length > 0) {
    const placeholders = symbols.map(() => '?').join(', ');
    const rows = db
      .prepare(
        `SELECT symbol, date, close FROM price_history WHERE symbol IN (${placeholders}) ORDER BY date ASC`
      )
      .all(...symbols) as Array<{ symbol: string; date: string; close: number }>;

    for (const r of rows) {
      let m = priceMap.get(r.symbol);
      if (!m) {
        m = new Map<string, number>();
        priceMap.set(r.symbol, m);
      }
      m.set(r.date, r.close);
      allDatesSet.add(r.date);
    }
  }

  const allSortedDates = Array.from(allDatesSet).sort();
  const latestPriceDate =
    allSortedDates.length > 0 ? allSortedDates[allSortedDates.length - 1] : '2026-11-27';

  // Current Holdings Snapshots
  let holdingsValueBase = 0;
  let dailyPnlBaseTotal = 0;
  let prevHoldingsValueBase = 0;
  let costBasisBaseTotal = 0;
  let unrealizedPnlBaseTotal = 0;

  const rawHoldings: Array<{
    asset: (typeof assets)[number];
    shares: number;
    avgCost: number;
    avgCostBase: number;
    costBasisBase: number;
    marketValue: number;
    marketValueBase: number;
    dailyPnlBase: number;
    dailyPnlPct: number;
    unrealizedPnlBase: number;
    unrealizedPnlPct: number;
    realizedPnlBase: number;
    dividendsBase: number;
    totalPnlBase: number;
    recentPrices: PricePoint[];
  }> = [];

  for (const asset of assets) {
    const pos = computed.positions.get(asset.id);
    const shares = pos?.shares ?? 0;
    const avgCost = pos?.avgCost ?? 0;
    const costBasisNative = pos?.costBasis ?? 0;
    const marketValue = shares * asset.currentPrice;
    const prevValue = shares * asset.prevClose;

    const marketValueBase = convertCurrency(marketValue, asset.currency, baseCurrency, fxRates);
    const prevValueBase = convertCurrency(prevValue, asset.currency, baseCurrency, fxRates);
    const costBasisBase = convertCurrency(costBasisNative, asset.currency, baseCurrency, fxRates);
    const avgCostBase = convertCurrency(avgCost, asset.currency, baseCurrency, fxRates);

    const dailyPnlBase = marketValueBase - prevValueBase;
    const dailyPnlPct =
      asset.prevClose > 0 ? ((asset.currentPrice - asset.prevClose) / asset.prevClose) * 100 : 0;

    const unrealizedPnlBase = marketValueBase - costBasisBase;
    const unrealizedPnlPct = costBasisBase > 1e-6 ? (unrealizedPnlBase / costBasisBase) * 100 : 0;

    const realizedPnlBase = pos?.realizedPnlBase ?? 0;
    const dividendsBase = pos?.dividendsBase ?? 0;
    const totalPnlBase = unrealizedPnlBase + realizedPnlBase + dividendsBase;

    if (shares > 1e-9 || Math.abs(realizedPnlBase) > 1e-6 || dividendsBase > 1e-6) {
      holdingsValueBase += marketValueBase;
      prevHoldingsValueBase += prevValueBase;
      dailyPnlBaseTotal += dailyPnlBase;
      costBasisBaseTotal += costBasisBase;
      unrealizedPnlBaseTotal += unrealizedPnlBase;

      const histMap = priceMap.get(asset.symbol);
      const recentPrices: PricePoint[] = [];
      if (histMap) {
        const entries = Array.from(histMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
        const slice = entries.slice(-45);
        for (const [d, close] of slice) {
          recentPrices.push({ date: d, close });
        }
      }

      rawHoldings.push({
        asset,
        shares,
        avgCost,
        avgCostBase,
        costBasisBase,
        marketValue,
        marketValueBase,
        dailyPnlBase,
        dailyPnlPct,
        unrealizedPnlBase,
        unrealizedPnlPct,
        realizedPnlBase,
        dividendsBase,
        totalPnlBase,
        recentPrices,
      });
    }
  }

  const cashBase = computed.totalCashBase;
  const totalNavBase = holdingsValueBase + cashBase;
  const prevTotalNavBase = prevHoldingsValueBase + cashBase;
  const dailyPnlPct =
    prevTotalNavBase > 1e-6 ? (dailyPnlBaseTotal / prevTotalNavBase) * 100 : 0;
  const unrealizedPnlPct =
    costBasisBaseTotal > 1e-6 ? (unrealizedPnlBaseTotal / costBasisBaseTotal) * 100 : 0;
  const totalPnlBase =
    unrealizedPnlBaseTotal + computed.realizedPnlBase + computed.totalDividendsBase;

  const holdings: HoldingSnapshot[] = rawHoldings
    .map((h) => {
      const weightPct = totalNavBase > 1e-6 ? (h.marketValueBase / totalNavBase) * 100 : 0;
      const targetWeightPct = h.asset.targetWeight;
      return {
        ...h,
        weightPct,
        targetWeightPct,
        driftPct: weightPct - targetWeightPct,
      };
    })
    .sort((a, b) => b.marketValueBase - a.marketValueBase);

  // XIRR calculation (append terminal portfolio NAV as positive cashflow on latestDate)
  const xirrFlows = [
    ...computed.cashflowsForXirr,
    { date: latestPriceDate, amount: totalNavBase },
  ];
  const xirr = computeXIRR(xirrFlows);

  // Build daily NAV series from earliest transaction date
  const sortedTxs = sortTransactionsChronological(transactions);
  const firstTxDate = sortedTxs.length > 0 ? sortedTxs[0].date : latestPriceDate;

  const timelineDates = allSortedDates.filter((d) => d >= firstTxDate);
  if (timelineDates.length === 0) {
    timelineDates.push(latestPriceDate);
  }

  // Group transactions by effective timeline date (snap tx date to next/same trading date)
  const txByTimelineDate = new Map<string, typeof sortedTxs>();
  for (const tx of sortedTxs) {
    let targetDate = timelineDates.find((d) => d >= tx.date);
    if (!targetDate) targetDate = timelineDates[timelineDates.length - 1];
    const list = txByTimelineDate.get(targetDate) ?? [];
    list.push(tx);
    txByTimelineDate.set(targetDate, list);
  }

  const runningShares = new Map<string, number>();
  const runningCash: Record<Currency, number> = { CNY: 0, USD: 0, HKD: 0 };
  const lastKnownPrice = new Map<string, number>();
  for (const a of assets) {
    runningShares.set(a.id, 0);
    lastKnownPrice.set(a.symbol, a.currentPrice);
  }

  const assetById = new Map(assets.map((a) => [a.id, a]));
  const fullDailySeries: DailyNavInput[] = [];
  let lastBenchClose: number | null = null;

  for (let i = 0; i < timelineDates.length; i++) {
    const d = timelineDates[i];
    let netFlowBase = 0;

    const dayTxs = txByTimelineDate.get(d) ?? [];
    for (const tx of dayTxs) {
      const txAmount = Number.isFinite(tx.amount) ? tx.amount : tx.shares * tx.price;
      const txFee = Number.isFinite(tx.fee) ? tx.fee : 0;

      if (tx.type === 'DEPOSIT') {
        const net = txAmount - txFee;
        runningCash[tx.currency] += net;
        netFlowBase += convertCurrency(net, tx.currency, baseCurrency, fxRates);
      } else if (tx.type === 'WITHDRAW') {
        runningCash[tx.currency] -= txAmount + txFee;
        netFlowBase -= convertCurrency(txAmount, tx.currency, baseCurrency, fxRates);
      } else if (tx.assetId) {
        const asset = assetById.get(tx.assetId);
        if (asset) {
          if (tx.type === 'BUY') {
            runningShares.set(tx.assetId, (runningShares.get(tx.assetId) ?? 0) + tx.shares);
            runningCash[tx.currency] -= txAmount + txFee;
          } else if (tx.type === 'SELL') {
            runningShares.set(
              tx.assetId,
              Math.max(0, (runningShares.get(tx.assetId) ?? 0) - tx.shares)
            );
            runningCash[tx.currency] += txAmount - txFee;
          } else if (tx.type === 'DIVIDEND') {
            runningCash[tx.currency] += txAmount - txFee;
          }
        }
      }
    }

    let dayHoldingsBase = 0;
    const isLastDay = i === timelineDates.length - 1;

    for (const a of assets) {
      const sh = runningShares.get(a.id) ?? 0;
      const symHist = priceMap.get(a.symbol);
      const dayClose = isLastDay
        ? a.currentPrice
        : symHist?.get(d) ?? lastKnownPrice.get(a.symbol) ?? a.currentPrice;
      lastKnownPrice.set(a.symbol, dayClose);
      if (sh > 1e-9) {
        dayHoldingsBase += convertCurrency(sh * dayClose, a.currency, baseCurrency, fxRates);
      }
    }

    const dayCashBase =
      convertCurrency(runningCash.CNY, 'CNY', baseCurrency, fxRates) +
      convertCurrency(runningCash.USD, 'USD', baseCurrency, fxRates) +
      convertCurrency(runningCash.HKD, 'HKD', baseCurrency, fxRates);

    let benchClose: number | null = null;
    if (benchSymbol) {
      const bMap = priceMap.get(benchSymbol);
      const val: number | null = bMap?.get(d) ?? lastBenchClose;
      if (val != null) {
        benchClose = val;
        lastBenchClose = val;
      }
    }

    fullDailySeries.push({
      date: d,
      navBase: dayHoldingsBase + dayCashBase,
      netFlowBase,
      benchmarkClose: benchClose,
    });
  }

  // Slice to selected TimeRange while keeping accurate rebased curves & risk metrics
  const rangeStart = getRangeStartDate(latestPriceDate, range);
  let windowedSeries = fullDailySeries;
  if (rangeStart) {
    const filtered = fullDailySeries.filter((p) => p.date >= rangeStart);
    if (filtered.length >= 2) {
      // Zero out netFlowBase on the very first anchor day of the window so TWR starts cleanly at 0%
      windowedSeries = filtered.map((p, idx) =>
        idx === 0 ? { ...p, netFlowBase: 0 } : p
      );
    }
  }

  const { performance, risk } = computeTWRAndRisk(windowedSeries, settings.riskFreeRate);
  const latestPerf = performance[performance.length - 1];
  const twrPct = latestPerf?.twrPct ?? 0;
  const benchmarkTwrPct = latestPerf?.benchmarkPct ?? 0;

  // Concentration metrics (active holdings only)
  const activeWeights = holdings
    .filter((h) => h.marketValueBase > 0)
    .map((h) => h.weightPct)
    .sort((a, b) => b - a);
  const top3ConcentrationPct = activeWeights.slice(0, 3).reduce((s, v) => s + v, 0);
  const top5ConcentrationPct = activeWeights.slice(0, 5).reduce((s, v) => s + v, 0);
  const hhi = activeWeights.reduce((s, w) => s + w * w, 0);

  risk.top3ConcentrationPct = top3ConcentrationPct;
  risk.top5ConcentrationPct = top5ConcentrationPct;
  risk.hhi = hhi;

  // Allocation Breakdowns
  const classSums = new Map<AssetClass, number>();
  for (const h of holdings) {
    if (h.marketValueBase <= 0) continue;
    classSums.set(
      h.asset.assetClass,
      (classSums.get(h.asset.assetClass) ?? 0) + h.marketValueBase
    );
  }
  if (cashBase > 1) {
    classSums.set('CASH', (classSums.get('CASH') ?? 0) + cashBase);
  }

  const allocationByClass: AllocationSlice[] = Array.from(classSums.entries())
    .map(([cls, val]) => ({
      key: cls,
      label: ASSET_CLASS_LABELS[cls],
      valueBase: val,
      weightPct: totalNavBase > 1e-6 ? (val / totalNavBase) * 100 : 0,
      color: ASSET_CLASS_COLORS[cls],
    }))
    .sort((a, b) => b.valueBase - a.valueBase);

  const marketSums = new Map<Market, number>();
  for (const h of holdings) {
    if (h.marketValueBase <= 0) continue;
    marketSums.set(h.asset.market, (marketSums.get(h.asset.market) ?? 0) + h.marketValueBase);
  }
  const allocationByMarket: AllocationSlice[] = Array.from(marketSums.entries()).map(
    ([mkt, val]) => ({
      key: mkt,
      label: MARKET_LABELS[mkt],
      valueBase: val,
      weightPct: totalNavBase > 1e-6 ? (val / totalNavBase) * 100 : 0,
      color: MARKET_COLORS[mkt],
    })
  );
  if (cashBase > 1) {
    allocationByMarket.push({
      key: 'CASH',
      label: '多币种现金储备',
      valueBase: cashBase,
      weightPct: totalNavBase > 1e-6 ? (cashBase / totalNavBase) * 100 : 0,
      color: ASSET_CLASS_COLORS.CASH,
    });
  }
  allocationByMarket.sort((a, b) => b.valueBase - a.valueBase);

  const sectorSums = new Map<string, number>();
  for (const h of holdings) {
    if (h.marketValueBase <= 0) continue;
    sectorSums.set(h.asset.sector, (sectorSums.get(h.asset.sector) ?? 0) + h.marketValueBase);
  }
  if (cashBase > 1) {
    sectorSums.set('现金储备', cashBase);
  }
  const allocationBySector: AllocationSlice[] = Array.from(sectorSums.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([sec, val], idx) => ({
      key: sec,
      label: sec,
      valueBase: val,
      weightPct: totalNavBase > 1e-6 ? (val / totalNavBase) * 100 : 0,
      color: SECTOR_PALETTE[idx % SECTOR_PALETTE.length],
    }));

  // Monthly cashflows (dividends, realized P&L, net deposits)
  const monthlyMap = new Map<string, MonthlyCashflow>();
  const ensureMonth = (month: string) => {
    let entry = monthlyMap.get(month);
    if (!entry) {
      entry = { month, dividendsBase: 0, realizedPnlBase: 0, netDepositBase: 0 };
      monthlyMap.set(month, entry);
    }
    return entry;
  };

  // Replay cost basis per tx to assign realized P&L to the exact sell month
  const avgCostTracker = new Map<string, { shares: number; costBasis: number }>();
  for (const tx of sortedTxs) {
    const month = tx.date.slice(0, 7);
    const entry = ensureMonth(month);
    const amt = Number.isFinite(tx.amount) ? tx.amount : tx.shares * tx.price;

    if (tx.type === 'DEPOSIT') {
      entry.netDepositBase += convertCurrency(amt - tx.fee, tx.currency, baseCurrency, fxRates);
    } else if (tx.type === 'WITHDRAW') {
      entry.netDepositBase -= convertCurrency(amt, tx.currency, baseCurrency, fxRates);
    } else if (tx.type === 'DIVIDEND') {
      entry.dividendsBase += convertCurrency(amt - tx.fee, tx.currency, baseCurrency, fxRates);
    } else if (tx.assetId) {
      const asset = assetById.get(tx.assetId);
      if (!asset) continue;
      const st = avgCostTracker.get(tx.assetId) ?? { shares: 0, costBasis: 0 };
      if (tx.type === 'BUY') {
        const outlay = convertCurrency(amt + tx.fee, tx.currency, asset.currency, fxRates);
        st.shares += tx.shares;
        st.costBasis += outlay;
      } else if (tx.type === 'SELL') {
        const proceeds = convertCurrency(amt - tx.fee, tx.currency, asset.currency, fxRates);
        const avg = st.shares > 1e-9 ? st.costBasis / st.shares : 0;
        const sold = Math.min(tx.shares, st.shares);
        const removed = avg * sold;
        const gainNative = proceeds - removed;
        st.shares = Math.max(0, st.shares - sold);
        st.costBasis = Math.max(0, st.costBasis - removed);
        entry.realizedPnlBase += convertCurrency(gainNative, asset.currency, baseCurrency, fxRates);
      }
      avgCostTracker.set(tx.assetId, st);
    }
  }

  const monthlyCashflows = Array.from(monthlyMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-12);

  // Correlation matrix across top 8 active holdings (90-day daily returns)
  const topCorrAssets = holdings.filter((h) => h.shares > 0).slice(0, 8);
  const corrInputs = topCorrAssets.map((h) => {
    const symMap = priceMap.get(h.asset.symbol);
    const closes = timelineDates
      .slice(-91)
      .map((d) => symMap?.get(d))
      .filter((v): v is number => typeof v === 'number' && v > 0);
    const rets: number[] = [];
    for (let i = 1; i < closes.length; i++) {
      rets.push(closes[i] / closes[i - 1] - 1);
    }
    return {
      symbol: h.asset.symbol,
      label: h.asset.name,
      returns: rets,
    };
  });

  const correlation = computeCorrelationMatrix(corrInputs);

  return {
    portfolio,
    baseCurrency,
    range,
    benchmark,
    summary: {
      totalNavBase,
      holdingsValueBase,
      cashBase,
      cashByCurrency: computed.cashByCurrency,
      costBasisBase: costBasisBaseTotal,
      dailyPnlBase: dailyPnlBaseTotal,
      dailyPnlPct,
      unrealizedPnlBase: unrealizedPnlBaseTotal,
      unrealizedPnlPct,
      realizedPnlBase: computed.realizedPnlBase,
      totalDividendsBase: computed.totalDividendsBase,
      totalPnlBase,
      netInvestedBase: computed.netInvestedBase,
      xirr,
      twrPct,
      benchmarkTwrPct,
      excessReturnPct: twrPct - benchmarkTwrPct,
      lastUpdated: latestPriceDate,
    },
    holdings,
    performance,
    allocationByClass,
    allocationByMarket,
    allocationBySector,
    monthlyCashflows,
    risk,
    correlation,
    targetClassWeights,
    transactionsCount: transactions.length,
  };
}
