import type {
  Asset,
  AssetClass,
  CorrelationMatrix,
  Currency,
  FxRates,
  HoldingSnapshot,
  PerformancePoint,
  RebalanceItem,
  RiskMetrics,
  StressImpactRow,
  StressShockInput,
  StressTestResult,
  Transaction,
} from './types.js';

export const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
  EQUITY: '股票权益',
  ETF: '指数 ETF',
  BOND: '固收债券',
  GOLD: '黄金贵金属',
  ALTERNATIVE: '另类资产',
  CASH: '现金储备',
};

export const ASSET_CLASS_COLORS: Record<AssetClass, string> = {
  EQUITY: '#135D43',
  ETF: '#255C8A',
  BOND: '#2E7D7B',
  GOLD: '#B07D2B',
  ALTERNATIVE: '#6C5280',
  CASH: '#63706B',
};

export function convertCurrency(
  amount: number,
  from: Currency,
  to: Currency,
  fxRates: FxRates
): number {
  if (!Number.isFinite(amount) || from === to) return amount;
  const fromRate = fxRates[from] ?? 1;
  const toRate = fxRates[to] ?? 1;
  if (toRate === 0) return 0;
  return (amount * fromRate) / toRate;
}

export interface ComputedAssetPosition {
  assetId: string;
  shares: number;
  avgCost: number;
  costBasis: number; // in asset currency
  realizedPnl: number; // in asset currency
  dividends: number; // in asset currency
  realizedPnlBase: number;
  dividendsBase: number;
}

export interface ComputedPositionsResult {
  positions: Map<string, ComputedAssetPosition>;
  cashByCurrency: Record<Currency, number>;
  totalCashBase: number;
  netInvestedBase: number;
  realizedPnlBase: number;
  totalDividendsBase: number;
  cashflowsForXirr: Array<{ date: string; amount: number }>;
}

export function sortTransactionsChronological(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    const dateDiff = a.date.localeCompare(b.date);
    if (dateDiff !== 0) return dateDiff;
    const createdDiff = a.createdAt.localeCompare(b.createdAt);
    if (createdDiff !== 0) return createdDiff;
    return a.id.localeCompare(b.id);
  });
}

export function computePositions(
  assets: Asset[],
  transactions: Transaction[],
  fxRates: FxRates,
  baseCurrency: Currency
): ComputedPositionsResult {
  const assetMap = new Map(assets.map((a) => [a.id, a]));
  const positions = new Map<string, ComputedAssetPosition>();
  for (const a of assets) {
    positions.set(a.id, {
      assetId: a.id,
      shares: 0,
      avgCost: 0,
      costBasis: 0,
      realizedPnl: 0,
      dividends: 0,
      realizedPnlBase: 0,
      dividendsBase: 0,
    });
  }

  const cashByCurrency: Record<Currency, number> = {
    CNY: 0,
    USD: 0,
    HKD: 0,
  };

  let netInvestedBase = 0;
  let realizedPnlBase = 0;
  let totalDividendsBase = 0;
  const cashflowsForXirr: Array<{ date: string; amount: number }> = [];

  const sorted = sortTransactionsChronological(transactions);

  for (const tx of sorted) {
    const txCurrency = tx.currency;
    const txAmount = Number.isFinite(tx.amount) ? tx.amount : tx.shares * tx.price;
    const txFee = Number.isFinite(tx.fee) ? tx.fee : 0;

    if (tx.type === 'DEPOSIT') {
      cashByCurrency[txCurrency] += txAmount - txFee;
      const netBase = convertCurrency(txAmount - txFee, txCurrency, baseCurrency, fxRates);
      netInvestedBase += netBase;
      cashflowsForXirr.push({ date: tx.date, amount: -netBase });
      continue;
    }

    if (tx.type === 'WITHDRAW') {
      cashByCurrency[txCurrency] -= txAmount + txFee;
      const netBase = convertCurrency(txAmount, txCurrency, baseCurrency, fxRates);
      netInvestedBase -= netBase;
      cashflowsForXirr.push({ date: tx.date, amount: netBase });
      continue;
    }

    if (!tx.assetId) continue;
    const asset = assetMap.get(tx.assetId);
    const pos = positions.get(tx.assetId);
    if (!asset || !pos) continue;

    const assetCurr = asset.currency;

    if (tx.type === 'BUY') {
      const totalOutlayTx = txAmount + txFee;
      cashByCurrency[txCurrency] -= totalOutlayTx;

      const totalCostInAssetCurr = convertCurrency(totalOutlayTx, txCurrency, assetCurr, fxRates);
      const newShares = pos.shares + tx.shares;
      const newCostBasis = pos.costBasis + totalCostInAssetCurr;
      pos.shares = newShares;
      pos.costBasis = newCostBasis;
      pos.avgCost = newShares > 1e-9 ? newCostBasis / newShares : 0;
    } else if (tx.type === 'SELL') {
      const proceedsTx = txAmount - txFee;
      cashByCurrency[txCurrency] += proceedsTx;

      const proceedsAssetCurr = convertCurrency(proceedsTx, txCurrency, assetCurr, fxRates);
      const soldShares = Math.min(tx.shares, pos.shares);
      const costRemoved = pos.shares > 1e-9 ? pos.avgCost * soldShares : 0;
      const gainAssetCurr = proceedsAssetCurr - costRemoved;
      const gainBase = convertCurrency(gainAssetCurr, assetCurr, baseCurrency, fxRates);

      pos.shares = Math.max(0, pos.shares - soldShares);
      pos.costBasis = Math.max(0, pos.costBasis - costRemoved);
      if (pos.shares <= 1e-9) {
        pos.shares = 0;
        pos.costBasis = 0;
        pos.avgCost = 0;
      }
      pos.realizedPnl += gainAssetCurr;
      pos.realizedPnlBase += gainBase;
      realizedPnlBase += gainBase;
    } else if (tx.type === 'DIVIDEND') {
      const netDivTx = txAmount - txFee;
      cashByCurrency[txCurrency] += netDivTx;
      const divAssetCurr = convertCurrency(netDivTx, txCurrency, assetCurr, fxRates);
      const divBase = convertCurrency(netDivTx, txCurrency, baseCurrency, fxRates);
      pos.dividends += divAssetCurr;
      pos.dividendsBase += divBase;
      totalDividendsBase += divBase;
    }
  }

  const totalCashBase =
    convertCurrency(cashByCurrency.CNY, 'CNY', baseCurrency, fxRates) +
    convertCurrency(cashByCurrency.USD, 'USD', baseCurrency, fxRates) +
    convertCurrency(cashByCurrency.HKD, 'HKD', baseCurrency, fxRates);

  return {
    positions,
    cashByCurrency,
    totalCashBase,
    netInvestedBase,
    realizedPnlBase,
    totalDividendsBase,
    cashflowsForXirr,
  };
}

function daysBetween(startDate: string, endDate: string): number {
  const t0 = Date.parse(startDate + 'T00:00:00Z');
  const t1 = Date.parse(endDate + 'T00:00:00Z');
  return (t1 - t0) / 86_400_000;
}

/**
 * Computes annualized XIRR from dated cashflows (negative = investment outflow, positive = return/terminal value).
 * Returns decimal rate (e.g. 0.124 for 12.4%) or null if span < 7 days or invalid sign distribution.
 */
export function computeXIRR(
  cashflows: Array<{ date: string; amount: number }>
): number | null {
  const nonZero = cashflows
    .filter((cf) => Math.abs(cf.amount) > 1e-6)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (nonZero.length < 2) return null;

  const hasNeg = nonZero.some((c) => c.amount < 0);
  const hasPos = nonZero.some((c) => c.amount > 0);
  if (!hasNeg || !hasPos) return null;

  const startDate = nonZero[0].date;
  const endDate = nonZero[nonZero.length - 1].date;
  const spanDays = daysBetween(startDate, endDate);
  if (spanDays < 7) return null;

  const items = nonZero.map((c) => ({
    years: daysBetween(startDate, c.date) / 365.0,
    amount: c.amount,
  }));

  const npv = (rate: number): number => {
    if (rate <= -0.9999) return Number.POSITIVE_INFINITY;
    let sum = 0;
    for (const item of items) {
      sum += item.amount / Math.pow(1 + rate, item.years);
    }
    return sum;
  };

  const dNpv = (rate: number): number => {
    let sum = 0;
    for (const item of items) {
      if (item.years === 0) continue;
      sum -= (item.years * item.amount) / Math.pow(1 + rate, item.years + 1);
    }
    return sum;
  };

  // Damped Newton-Raphson from a few starting guesses
  for (const initial of [0.1, 0.0, 0.25, -0.15]) {
    let r = initial;
    for (let i = 0; i < 60; i++) {
      const f = npv(r);
      if (Math.abs(f) < 1e-5) {
        if (r > -0.95 && r < 20) return r;
        break;
      }
      const df = dNpv(r);
      if (!Number.isFinite(df) || Math.abs(df) < 1e-10) break;
      let next = r - f / df;
      if (next <= -0.99) next = (r - 0.99) / 2;
      if (next > 50) next = 50;
      if (Math.abs(next - r) < 1e-8) {
        if (Math.abs(npv(next)) < 1e-2 && next > -0.95 && next < 20) {
          return next;
        }
        break;
      }
      r = next;
    }
  }

  // Bisection fallback on [-0.95, 5.0]
  let low = -0.95;
  let high = 5.0;
  let fLow = npv(low);
  let fHigh = npv(high);
  if (!Number.isFinite(fLow) || !Number.isFinite(fHigh) || fLow * fHigh > 0) {
    return null;
  }

  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    const fMid = npv(mid);
    if (Math.abs(fMid) < 1e-6 || high - low < 1e-7) {
      return mid;
    }
    if (fLow * fMid <= 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }

  return (low + high) / 2;
}

export interface DailyNavInput {
  date: string;
  navBase: number;
  netFlowBase: number;
  benchmarkClose: number | null;
}

export function computeTWRAndRisk(
  series: DailyNavInput[],
  riskFreeRate: number
): {
  performance: PerformancePoint[];
  risk: RiskMetrics;
} {
  if (series.length === 0) {
    return {
      performance: [],
      risk: {
        cagrPct: 0,
        annualVolatilityPct: 0,
        sharpeRatio: 0,
        sortinoRatio: 0,
        maxDrawdownPct: 0,
        maxDrawdownPeakDate: '',
        maxDrawdownTroughDate: '',
        calmarRatio: 0,
        beta: null,
        top3ConcentrationPct: 0,
        top5ConcentrationPct: 0,
        hhi: 0,
      },
    };
  }

  const dailyReturns: number[] = [];
  const benchReturns: Array<number | null> = [];
  const performance: PerformancePoint[] = [];

  let cumFactor = 1;
  let peakFactor = 1;
  let peakDate = series[0].date;
  let maxDrawdown = 0; // negative decimal, e.g., -0.145
  let maxDdPeakDate = series[0].date;
  let maxDdTroughDate = series[0].date;

  let firstBench: number | null = null;
  for (const p of series) {
    if (p.benchmarkClose != null && p.benchmarkClose > 0) {
      firstBench = p.benchmarkClose;
      break;
    }
  }

  for (let i = 0; i < series.length; i++) {
    const curr = series[i];
    let dailyRet = 0;

    if (i > 0) {
      const prev = series[i - 1];
      if (prev.navBase > 1e-6) {
        // Modified Dietz / end-of-day cashflow-adjusted TWR
        dailyRet = (curr.navBase - curr.netFlowBase) / prev.navBase - 1;
        if (!Number.isFinite(dailyRet) || dailyRet <= -1) {
          dailyRet = 0;
        }
      }
      cumFactor *= 1 + dailyRet;
      dailyReturns.push(dailyRet);

      if (
        curr.benchmarkClose != null &&
        prev.benchmarkClose != null &&
        prev.benchmarkClose > 0
      ) {
        benchReturns.push(curr.benchmarkClose / prev.benchmarkClose - 1);
      } else {
        benchReturns.push(null);
      }
    }

    if (cumFactor >= peakFactor) {
      peakFactor = cumFactor;
      peakDate = curr.date;
    }
    const drawdown = peakFactor > 0 ? cumFactor / peakFactor - 1 : 0;
    if (drawdown < maxDrawdown) {
      maxDrawdown = drawdown;
      maxDdPeakDate = peakDate;
      maxDdTroughDate = curr.date;
    }

    const benchmarkPct =
      firstBench != null && curr.benchmarkClose != null
        ? (curr.benchmarkClose / firstBench - 1) * 100
        : 0;

    performance.push({
      date: curr.date,
      navBase: curr.navBase,
      twrPct: (cumFactor - 1) * 100,
      benchmarkPct,
      drawdownPct: drawdown * 100,
      netFlowBase: curr.netFlowBase,
    });
  }

  const n = dailyReturns.length;
  const TRADING_DAYS = 252;
  const spanDays = Math.max(1, daysBetween(series[0].date, series[series.length - 1].date));
  const years = Math.max(spanDays / 365.0, n / TRADING_DAYS);

  const cagr = years > 0 && cumFactor > 0 ? Math.pow(cumFactor, 1 / years) - 1 : 0;

  let meanDaily = 0;
  if (n > 0) {
    meanDaily = dailyReturns.reduce((acc, r) => acc + r, 0) / n;
  }

  let variance = 0;
  let downsideSumSq = 0;
  const dailyRf = riskFreeRate / TRADING_DAYS;

  if (n > 1) {
    for (const r of dailyReturns) {
      const diff = r - meanDaily;
      variance += diff * diff;
      const downside = Math.min(0, r - dailyRf);
      downsideSumSq += downside * downside;
    }
    variance /= n - 1;
  }

  const dailyVol = Math.sqrt(variance);
  const annualVol = dailyVol * Math.sqrt(TRADING_DAYS);
  const downsideDev = n > 1 ? Math.sqrt(downsideSumSq / (n - 1)) * Math.sqrt(TRADING_DAYS) : 0;

  const sharpeRatio = annualVol > 1e-6 ? (cagr - riskFreeRate) / annualVol : 0;
  const sortinoRatio = downsideDev > 1e-6 ? (cagr - riskFreeRate) / downsideDev : 0;
  const absMaxDd = Math.abs(maxDrawdown);
  const calmarRatio = absMaxDd > 1e-6 ? cagr / absMaxDd : 0;

  // Beta vs benchmark
  const pairedPort: number[] = [];
  const pairedBench: number[] = [];
  for (let i = 0; i < dailyReturns.length; i++) {
    const b = benchReturns[i];
    if (b != null) {
      pairedPort.push(dailyReturns[i]);
      pairedBench.push(b);
    }
  }

  let beta: number | null = null;
  if (pairedBench.length >= 10) {
    const meanP = pairedPort.reduce((s, v) => s + v, 0) / pairedPort.length;
    const meanB = pairedBench.reduce((s, v) => s + v, 0) / pairedBench.length;
    let cov = 0;
    let varB = 0;
    for (let i = 0; i < pairedBench.length; i++) {
      cov += (pairedPort[i] - meanP) * (pairedBench[i] - meanB);
      varB += (pairedBench[i] - meanB) * (pairedBench[i] - meanB);
    }
    if (varB > 1e-12) {
      beta = cov / varB;
    }
  }

  return {
    performance,
    risk: {
      cagrPct: cagr * 100,
      annualVolatilityPct: annualVol * 100,
      sharpeRatio,
      sortinoRatio,
      maxDrawdownPct: maxDrawdown * 100,
      maxDrawdownPeakDate: maxDdPeakDate,
      maxDrawdownTroughDate: maxDdTroughDate,
      calmarRatio,
      beta,
      top3ConcentrationPct: 0,
      top5ConcentrationPct: 0,
      hhi: 0,
    },
  };
}

export function computeCorrelationMatrix(
  assetSeries: Array<{ symbol: string; label: string; returns: number[] }>
): CorrelationMatrix {
  const n = assetSeries.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    matrix[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const a = assetSeries[i].returns;
      const b = assetSeries[j].returns;
      const len = Math.min(a.length, b.length);
      if (len < 3) {
        matrix[i][j] = 0;
        matrix[j][i] = 0;
        continue;
      }
      const sliceA = a.slice(a.length - len);
      const sliceB = b.slice(b.length - len);
      const meanA = sliceA.reduce((s, v) => s + v, 0) / len;
      const meanB = sliceB.reduce((s, v) => s + v, 0) / len;

      let num = 0;
      let denA = 0;
      let denB = 0;
      for (let k = 0; k < len; k++) {
        const da = sliceA[k] - meanA;
        const db = sliceB[k] - meanB;
        num += da * db;
        denA += da * da;
        denB += db * db;
      }
      const denom = Math.sqrt(denA * denB);
      const corr = denom > 1e-12 ? Math.max(-1, Math.min(1, num / denom)) : 0;
      const rounded = Math.round(corr * 100) / 100;
      matrix[i][j] = rounded;
      matrix[j][i] = rounded;
    }
  }

  return {
    labels: assetSeries.map((s) => s.label),
    symbols: assetSeries.map((s) => s.symbol),
    matrix,
  };
}

export interface RebalanceInputItem {
  key: string;
  label: string;
  sublabel?: string;
  currentValueBase: number;
  targetWeightPct: number;
  currentPriceBase: number | null;
}

export function computeRebalancePlan(
  items: RebalanceInputItem[],
  additionalCashBase: number,
  tolerancePct: number
): RebalanceItem[] {
  const currentTotal = items.reduce((s, it) => s + it.currentValueBase, 0);
  const projectedTotal = Math.max(0, currentTotal + additionalCashBase);

  return items.map((item) => {
    const currentWeightPct =
      currentTotal > 1e-6 ? (item.currentValueBase / currentTotal) * 100 : 0;
    const targetValueBase = (projectedTotal * item.targetWeightPct) / 100;
    const deltaBase = targetValueBase - item.currentValueBase;
    const driftPct = currentWeightPct - item.targetWeightPct;

    let action: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
    // Check tolerance against projected weight drift or absolute threshold
    const projectedWeightWithCurrent =
      projectedTotal > 1e-6 ? (item.currentValueBase / projectedTotal) * 100 : 0;
    const effectiveDrift = Math.abs(projectedWeightWithCurrent - item.targetWeightPct);

    if (effectiveDrift > tolerancePct && Math.abs(deltaBase) >= 50) {
      action = deltaBase > 0 ? 'BUY' : 'SELL';
    } else if (additionalCashBase !== 0 && Math.abs(deltaBase) >= 50 && Math.abs(driftPct) > tolerancePct) {
      action = deltaBase > 0 ? 'BUY' : 'SELL';
    }

    const estimatedShares =
      item.currentPriceBase && item.currentPriceBase > 0
        ? deltaBase / item.currentPriceBase
        : null;

    return {
      key: item.key,
      label: item.label,
      sublabel: item.sublabel,
      currentValueBase: item.currentValueBase,
      currentWeightPct,
      targetWeightPct: item.targetWeightPct,
      driftPct,
      targetValueBase,
      deltaBase,
      estimatedShares,
      currentPriceBase: item.currentPriceBase,
      action,
    };
  });
}

export function computeStressTest(
  holdings: HoldingSnapshot[],
  cashBase: number,
  shocks: StressShockInput
): StressTestResult {
  const shockMap: Record<AssetClass, number> = {
    EQUITY: shocks.equityPct,
    ETF: shocks.etfPct,
    BOND: shocks.bondPct,
    GOLD: shocks.goldPct,
    ALTERNATIVE: shocks.alternativePct,
    CASH: 0,
  };

  const classTotals = new Map<AssetClass, { before: number; after: number }>();
  const classes: AssetClass[] = ['EQUITY', 'ETF', 'BOND', 'GOLD', 'ALTERNATIVE', 'CASH'];
  for (const c of classes) {
    classTotals.set(c, { before: 0, after: 0 });
  }

  for (const h of holdings) {
    if (h.marketValueBase <= 0) continue;
    const entry = classTotals.get(h.asset.assetClass) ?? { before: 0, after: 0 };
    const priceFactor = 1 + (shockMap[h.asset.assetClass] ?? 0) / 100;
    const fxFactor = h.asset.currency === 'USD' ? 1 + shocks.usdFxPct / 100 : 1;
    const afterVal = h.marketValueBase * Math.max(0, priceFactor) * Math.max(0, fxFactor);

    entry.before += h.marketValueBase;
    entry.after += afterVal;
    classTotals.set(h.asset.assetClass, entry);
  }

  const cashEntry = classTotals.get('CASH')!;
  cashEntry.before += cashBase;
  cashEntry.after += cashBase;

  let beforeNavBase = 0;
  let afterNavBase = 0;
  const breakdown: StressImpactRow[] = [];

  for (const c of classes) {
    const t = classTotals.get(c)!;
    if (t.before <= 0 && c !== 'CASH') continue;
    beforeNavBase += t.before;
    afterNavBase += t.after;
    const deltaBase = t.after - t.before;
    const deltaPct = t.before > 1e-6 ? (deltaBase / t.before) * 100 : 0;
    breakdown.push({
      assetClass: c,
      label: ASSET_CLASS_LABELS[c],
      beforeValueBase: t.before,
      afterValueBase: t.after,
      deltaBase,
      deltaPct,
    });
  }

  const deltaBase = afterNavBase - beforeNavBase;
  const deltaPct = beforeNavBase > 1e-6 ? (deltaBase / beforeNavBase) * 100 : 0;

  return {
    beforeNavBase,
    afterNavBase,
    deltaBase,
    deltaPct,
    breakdown,
  };
}
