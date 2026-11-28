import type {
  AllocationSlice,
  Asset,
  AssetClass,
  BenchmarkCode,
  BenchmarkPoint,
  Currency,
  DividendMonthPoint,
  DrawdownPoint,
  EquityPoint,
  HealthAlert,
  HoldingPosition,
  Market,
  MonthlyReturnRow,
  PricePoint,
  RiskMetrics,
  TargetAllocation,
  Transaction,
} from '../types.js';
import { convertCurrency } from './fx.js';
import { type ClosedTradeStats, sortTransactionsChronologically } from './positions.js';

const MS_PER_DAY = 86_400_000;
const EPS = 1e-8;

export const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
  EQUITY: '股票权益',
  ETF: '指数 ETF',
  FUND: '公募/私募基金',
  BOND: '债券固收',
  COMMODITY: '大宗商品/黄金',
  CRYPTO: '数字资产',
  CASH: '现金等价物',
};

export const MARKET_LABELS: Record<Market, string> = {
  CN: 'A股市场',
  HK: '港股市场',
  US: '美股市场',
  GLOBAL: '全球市场',
  CRYPTO: '加密市场',
};

export const ALLOCATION_COLORS: Record<string, string> = {
  EQUITY: '#2563EB',
  ETF: '#0EA5E9',
  FUND: '#6366F1',
  BOND: '#10B981',
  COMMODITY: '#F59E0B',
  CRYPTO: '#8B5CF6',
  CASH: '#64748B',
  CN: '#DC2626',
  HK: '#F97316',
  US: '#2563EB',
  GLOBAL: '#0D9488',
  CRYPTO_MKT: '#8B5CF6',
  CNY: '#E11D48',
  USD: '#2563EB',
  HKD: '#F59E0B',
  EUR: '#10B981',
  JPY: '#6366F1',
};

const PALETTE = ['#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#64748B'];

function parseUtcDay(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function formatUtcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Computes annualised XIRR from dated cash flows.
 * Negative cash flow = money put into portfolio; positive = withdrawal / terminal NAV.
 * Uses Newton-Raphson with guaranteed bisection fallback on [-0.95, 10.0].
 */
export function calculateXIRR(cashFlows: Array<{ date: string; amount: number }>): number | null {
  const valid = cashFlows.filter((cf) => Number.isFinite(cf.amount) && Math.abs(cf.amount) > 1e-6);
  if (valid.length < 2) return null;

  const hasPos = valid.some((cf) => cf.amount > 0);
  const hasNeg = valid.some((cf) => cf.amount < 0);
  if (!hasPos || !hasNeg) return null;

  const sorted = [...valid].sort((a, b) => a.date.localeCompare(b.date));
  const t0 = parseUtcDay(sorted[0].date);
  const tEnd = parseUtcDay(sorted[sorted.length - 1].date);
  if (tEnd - t0 < MS_PER_DAY) return null;

  const years = sorted.map((cf) => (parseUtcDay(cf.date) - t0) / (365.0 * MS_PER_DAY));

  const npv = (rate: number): number => {
    const base = 1 + rate;
    if (base <= 0) return Number.POSITIVE_INFINITY;
    let sum = 0;
    for (let i = 0; i < sorted.length; i++) {
      sum += sorted[i].amount / Math.pow(base, years[i]);
    }
    return sum;
  };

  const dNpv = (rate: number): number => {
    const base = 1 + rate;
    if (base <= 0) return Number.NaN;
    let sum = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (years[i] === 0) continue;
      sum -= (years[i] * sorted[i].amount) / Math.pow(base, years[i] + 1);
    }
    return sum;
  };

  // Newton-Raphson from a few sensible guesses
  for (const initialGuess of [0.1, 0.0, -0.15, 0.35]) {
    let r = initialGuess;
    for (let iter = 0; iter < 100; iter++) {
      const f = npv(r);
      if (Math.abs(f) < 1e-7) {
        if (r > -0.99 && r < 50) return r * 100;
        break;
      }
      const df = dNpv(r);
      if (!Number.isFinite(df) || Math.abs(df) < 1e-12) break;
      const next = r - f / df;
      if (!Number.isFinite(next) || next <= -0.99 || next > 50) break;
      if (Math.abs(next - r) < 1e-7) return next * 100;
      r = next;
    }
  }

  // Bisection fallback
  let low = -0.95;
  let high = 10.0;
  let fLow = npv(low);
  let fHigh = npv(high);

  if (fLow * fHigh > 0) return null;

  for (let iter = 0; iter < 120; iter++) {
    const mid = (low + high) / 2;
    const fMid = npv(mid);
    if (Math.abs(fMid) < 1e-7 || (high - low) / 2 < 1e-7) {
      return mid * 100;
    }
    if (fLow * fMid <= 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }

  return null;
}

export function buildAllocations(
  holdings: HoldingPosition[],
  totalCashBase: number,
  totalNetWorthBase: number
): {
  byAssetClass: AllocationSlice[];
  byMarket: AllocationSlice[];
  byCurrency: AllocationSlice[];
  bySector: AllocationSlice[];
} {
  const safeDenom = totalNetWorthBase > EPS ? totalNetWorthBase : 1;

  const groupToSlices = (
    entries: Array<{ key: string; label: string; value: number; color?: string }>
  ): AllocationSlice[] => {
    const map = new Map<string, { label: string; value: number; color?: string }>();
    for (const item of entries) {
      if (item.value <= 0.01) continue;
      const cur = map.get(item.key);
      if (cur) {
        cur.value += item.value;
      } else {
        map.set(item.key, { label: item.label, value: item.value, color: item.color });
      }
    }
    const list = Array.from(map.entries()).map(([key, v], idx) => ({
      key,
      label: v.label,
      valueBase: v.value,
      weightPct: (v.value / safeDenom) * 100,
      color: v.color || ALLOCATION_COLORS[key] || PALETTE[idx % PALETTE.length],
    }));
    return list.sort((a, b) => b.valueBase - a.valueBase);
  };

  const classEntries = holdings.map((h) => ({
    key: h.asset.asset_class,
    label: ASSET_CLASS_LABELS[h.asset.asset_class] ?? h.asset.asset_class,
    value: h.marketValueBase,
    color: ALLOCATION_COLORS[h.asset.asset_class],
  }));
  if (totalCashBase > 0.01) {
    classEntries.push({
      key: 'CASH',
      label: ASSET_CLASS_LABELS.CASH,
      value: totalCashBase,
      color: ALLOCATION_COLORS.CASH,
    });
  }

  const marketEntries: Array<{ key: string; label: string; value: number; color?: string }> = holdings.map((h) => ({
    key: h.asset.market,
    label: MARKET_LABELS[h.asset.market] ?? h.asset.market,
    value: h.marketValueBase,
    color: h.asset.market === 'CRYPTO' ? ALLOCATION_COLORS.CRYPTO_MKT : ALLOCATION_COLORS[h.asset.market],
  }));
  if (totalCashBase > 0.01) {
    marketEntries.push({
      key: 'CASH',
      label: '现金仓位',
      value: totalCashBase,
      color: ALLOCATION_COLORS.CASH,
    });
  }

  const currencyEntries: Array<{ key: string; label: string; value: number; color?: string }> = holdings.map((h) => ({
    key: h.asset.currency,
    label: h.asset.currency,
    value: h.marketValueBase,
    color: ALLOCATION_COLORS[h.asset.currency],
  }));

  const sectorEntries: Array<{ key: string; label: string; value: number; color?: string }> = holdings.map((h) => ({
    key: h.asset.sector || '未分类',
    label: h.asset.sector || '未分类',
    value: h.marketValueBase,
  }));
  if (totalCashBase > 0.01) {
    sectorEntries.push({
      key: '现金及货币基金',
      label: '现金及货币基金',
      value: totalCashBase,
      color: ALLOCATION_COLORS.CASH,
    });
  }

  return {
    byAssetClass: groupToSlices(classEntries),
    byMarket: groupToSlices(marketEntries),
    byCurrency: groupToSlices(currencyEntries),
    bySector: groupToSlices(sectorEntries),
  };
}

export function buildHealthAlerts(params: {
  holdings: HoldingPosition[];
  totalCashBase: number;
  totalNetWorthBase: number;
  targets: TargetAllocation[];
  allocationsByClass: AllocationSlice[];
  driftThresholdPct: number;
}): HealthAlert[] {
  const { holdings, totalCashBase, totalNetWorthBase, targets, allocationsByClass, driftThresholdPct } = params;
  const alerts: HealthAlert[] = [];

  if (totalNetWorthBase <= EPS) {
    alerts.push({
      id: 'empty-portfolio',
      severity: 'info',
      title: '尚未建立持仓记录',
      description: '点击右上角“记录交易”录入第一笔入金或买入，即可开启全景分析。',
      actionPage: 'holdings',
    });
    return alerts;
  }

  if (holdings.length > 0 && holdings[0].weightPct > 25) {
    alerts.push({
      id: 'single-concentration',
      severity: holdings[0].weightPct > 35 ? 'danger' : 'warning',
      title: `单一标的权重偏高：${holdings[0].asset.name}`,
      description: `${holdings[0].asset.symbol} 当前占总资产 ${holdings[0].weightPct.toFixed(1)}%，建议关注个股集中度风险（警戒线 25%）。`,
      actionPage: 'holdings',
    });
  }

  const top3Weight = holdings.slice(0, 3).reduce((s, h) => s + h.weightPct, 0);
  if (holdings.length >= 4 && top3Weight > 65) {
    alerts.push({
      id: 'top3-concentration',
      severity: 'warning',
      title: `前三大持仓占比 ${top3Weight.toFixed(1)}%`,
      description: '组合收益高度集中于头部 3 只标的，可适度通过资产配置分散波动。',
      actionPage: 'rebalance',
    });
  }

  const cashPct = (totalCashBase / totalNetWorthBase) * 100;
  if (cashPct > 25) {
    alerts.push({
      id: 'high-cash',
      severity: 'info',
      title: `现金比例较高（${cashPct.toFixed(1)}%）`,
      description: '较多资金处于低收益现金状态，可借助再平衡助手或定投计划有序部署。',
      actionPage: 'rebalance',
    });
  } else if (cashPct < 2 && totalNetWorthBase > 1000) {
    alerts.push({
      id: 'low-cash',
      severity: 'info',
      title: `现金储备偏紧（${cashPct.toFixed(1)}%）`,
      description: '组合处于高仓位运行状态，建议预留 3%–8% 机动资金应对市场回撤。',
      actionPage: 'rebalance',
    });
  }

  // Target drift check
  const classTargets = targets.filter((t) => t.target_type === 'ASSET_CLASS');
  const classMap = new Map(allocationsByClass.map((a) => [a.key, a.weightPct]));
  for (const t of classTargets) {
    const actual = classMap.get(t.target_key) ?? 0;
    const drift = actual - t.target_weight;
    if (Math.abs(drift) >= driftThresholdPct) {
      const label = ASSET_CLASS_LABELS[t.target_key as AssetClass] ?? t.target_key;
      alerts.push({
        id: `drift-${t.target_key}`,
        severity: Math.abs(drift) >= driftThresholdPct * 1.6 ? 'danger' : 'warning',
        title: `${label}偏离目标 ${drift > 0 ? '+' : ''}${drift.toFixed(1)}%`,
        description: `当前占比 ${actual.toFixed(1)}%，目标配置 ${t.target_weight.toFixed(1)}%，已触发 ±${driftThresholdPct}% 再平衡阈值。`,
        actionPage: 'rebalance',
      });
    }
  }

  if (alerts.length === 0) {
    alerts.push({
      id: 'healthy',
      severity: 'info',
      title: '组合结构健康均衡',
      description: '当前持仓分散度与目标资产配置偏离均控制在安全阈值内。',
      actionPage: 'analytics',
    });
  }

  return alerts.slice(0, 5);
}

export function buildEquityAndRiskAnalytics(params: {
  transactions: Transaction[];
  assets: Asset[];
  priceHistory: PricePoint[];
  benchmarkHistory: BenchmarkPoint[];
  benchmarkCode: BenchmarkCode;
  fxMap: Record<Currency, number>;
  baseCurrency: Currency;
  portfolioId?: string;
  riskFreeRatePct: number;
  closedTradeStats: ClosedTradeStats;
  holdings: HoldingPosition[];
  currentNetWorthBase: number;
  valuationDate?: string;
}): {
  equitySeries: EquityPoint[];
  drawdownSeries: DrawdownPoint[];
  monthlyReturns: MonthlyReturnRow[];
  dividendSeries: DividendMonthPoint[];
  riskMetrics: RiskMetrics;
} {
  const {
    transactions,
    assets,
    priceHistory,
    benchmarkHistory,
    benchmarkCode,
    fxMap,
    baseCurrency,
    portfolioId,
    riskFreeRatePct,
    closedTradeStats,
    holdings,
    currentNetWorthBase,
    valuationDate,
  } = params;

  const filteredTx = sortTransactionsChronologically(
    portfolioId && portfolioId !== 'ALL'
      ? transactions.filter((t) => t.portfolio_id === portfolioId)
      : transactions
  );

  if (filteredTx.length === 0) {
    return {
      equitySeries: [],
      drawdownSeries: [],
      monthlyReturns: [],
      dividendSeries: [],
      riskMetrics: {
        xirrPct: null,
        twrPct: 0,
        cagrPct: null,
        volatilityPct: 0,
        sharpeRatio: null,
        sortinoRatio: null,
        maxDrawdownPct: 0,
        maxDrawdownPeakDate: null,
        maxDrawdownTroughDate: null,
        calmarRatio: null,
        winRatePct: closedTradeStats.winRatePct,
        profitFactor: closedTradeStats.profitFactor,
        closedTradesCount: closedTradeStats.count,
        hhiIndex: 0,
        top5WeightPct: 0,
      },
    };
  }

  const assetMap = new Map<string, Asset>(assets.map((a) => [a.id, a]));
  const todayStr = valuationDate || new Date().toISOString().slice(0, 10);
  const startStr = filteredTx[0].trade_date;
  const endStr = todayStr > filteredTx[filteredTx.length - 1].trade_date ? todayStr : filteredTx[filteredTx.length - 1].trade_date;

  // Index price history by asset_id -> date -> close
  const priceByAsset = new Map<string, Map<string, number>>();
  for (const p of priceHistory) {
    let m = priceByAsset.get(p.asset_id);
    if (!m) {
      m = new Map<string, number>();
      priceByAsset.set(p.asset_id, m);
    }
    m.set(p.date, p.close);
  }

  const benchmarkByDate = new Map<string, number>();
  for (const b of benchmarkHistory) {
    if (b.code === benchmarkCode) {
      benchmarkByDate.set(b.date, b.close);
    }
  }

  // Group transactions by date
  const txByDate = new Map<string, Transaction[]>();
  const xirrFlows: Array<{ date: string; amount: number }> = [];
  const divByMonth = new Map<string, number>();

  for (const tx of filteredTx) {
    const list = txByDate.get(tx.trade_date);
    if (list) list.push(tx);
    else txByDate.set(tx.trade_date, [tx]);

    if (tx.type === 'DIVIDEND') {
      const month = tx.trade_date.slice(0, 7);
      const netDivBase = convertCurrency(
        Math.max(0, tx.quantity * (tx.price > 0 ? tx.price : 1) - (tx.fee || 0)),
        tx.currency,
        baseCurrency,
        fxMap
      );
      divByMonth.set(month, (divByMonth.get(month) ?? 0) + netDivBase);
    }

    // External cashflows for XIRR
    if (tx.type === 'DEPOSIT') {
      const amt = convertCurrency(tx.quantity * (tx.price > 0 ? tx.price : 1), tx.currency, baseCurrency, fxMap);
      xirrFlows.push({ date: tx.trade_date, amount: -amt });
    } else if (tx.type === 'WITHDRAW') {
      const amt = convertCurrency(tx.quantity * (tx.price > 0 ? tx.price : 1), tx.currency, baseCurrency, fxMap);
      xirrFlows.push({ date: tx.trade_date, amount: amt });
    } else if (tx.type === 'BUY' && tx.affects_cash === 0) {
      const amt = convertCurrency(tx.quantity * tx.price + (tx.fee || 0), tx.currency, baseCurrency, fxMap);
      xirrFlows.push({ date: tx.trade_date, amount: -amt });
    } else if (tx.type === 'SELL' && tx.affects_cash === 0) {
      const amt = convertCurrency(tx.quantity * tx.price - (tx.fee || 0), tx.currency, baseCurrency, fxMap);
      xirrFlows.push({ date: tx.trade_date, amount: amt });
    }
  }

  if (currentNetWorthBase > 0.01) {
    xirrFlows.push({ date: endStr, amount: currentNetWorthBase });
  }

  const sharesByAsset = new Map<string, number>();
  const cashByCcy = new Map<Currency, number>();
  const lastKnownPrice = new Map<string, number>();

  // Initialize lastKnownPrice with asset current price as ultimate fallback only when needed,
  // or first transaction price for cleaner history
  for (const tx of filteredTx) {
    if (tx.asset_id && tx.price > 0 && !lastKnownPrice.has(tx.asset_id)) {
      lastKnownPrice.set(tx.asset_id, tx.price);
    }
  }

  let cumulativeInvested = 0;
  let twrMultiplier = 1;
  let prevNav = 0;
  let firstBenchmarkValue: number | null = null;
  let lastBenchmarkValue: number | null = null;

  const equitySeries: EquityPoint[] = [];
  const drawdownSeries: DrawdownPoint[] = [];
  const dailyReturns: number[] = [];

  let peakNav = 0;
  let peakDate: string | null = null;
  let maxDrawdownPct = 0;
  let maxDdPeakDate: string | null = null;
  let maxDdTroughDate: string | null = null;

  const startMs = parseUtcDay(startStr);
  const endMs = parseUtcDay(endStr);

  for (let ms = startMs; ms <= endMs; ms += MS_PER_DAY) {
    const dateStr = formatUtcDay(ms);

    // Update benchmark tracker
    const bVal = benchmarkByDate.get(dateStr);
    if (bVal !== undefined && bVal > 0) {
      if (firstBenchmarkValue === null) firstBenchmarkValue = bVal;
      lastBenchmarkValue = bVal;
    }

    // Update prices from history
    for (const [assetId, assetPriceMap] of priceByAsset.entries()) {
      const close = assetPriceMap.get(dateStr);
      if (close !== undefined && close > 0) {
        lastKnownPrice.set(assetId, close);
      }
    }

    // Apply day's transactions and measure external flow
    let externalFlowBase = 0;
    const dayTxs = txByDate.get(dateStr) ?? [];

    for (const tx of dayTxs) {
      const fee = Math.max(0, tx.fee || 0);
      const qty = Math.max(0, tx.quantity || 0);
      const price = Math.max(0, tx.price || 0);

      if (tx.asset_id && price > 0 && tx.type !== 'SPLIT' && tx.type !== 'DIVIDEND') {
        lastKnownPrice.set(tx.asset_id, price);
      }

      switch (tx.type) {
        case 'DEPOSIT': {
          const amt = qty * (price > 0 ? price : 1) - fee;
          cashByCcy.set(tx.currency, (cashByCcy.get(tx.currency) ?? 0) + amt);
          const flowBase = convertCurrency(qty * (price > 0 ? price : 1), tx.currency, baseCurrency, fxMap);
          externalFlowBase += flowBase;
          cumulativeInvested += flowBase;
          break;
        }
        case 'WITHDRAW': {
          const gross = qty * (price > 0 ? price : 1);
          cashByCcy.set(tx.currency, (cashByCcy.get(tx.currency) ?? 0) - (gross + fee));
          const flowBase = convertCurrency(gross, tx.currency, baseCurrency, fxMap);
          externalFlowBase -= flowBase;
          cumulativeInvested -= flowBase;
          break;
        }
        case 'FEE': {
          const fAmt = fee > 0 ? fee : qty * (price > 0 ? price : 1);
          if (tx.affects_cash === 1) {
            cashByCcy.set(tx.currency, (cashByCcy.get(tx.currency) ?? 0) - fAmt);
          }
          break;
        }
        case 'DIVIDEND': {
          const netDiv = qty * (price > 0 ? price : 1) - fee;
          if (tx.affects_cash === 1) {
            cashByCcy.set(tx.currency, (cashByCcy.get(tx.currency) ?? 0) + netDiv);
          }
          break;
        }
        case 'BUY': {
          if (!tx.asset_id) break;
          sharesByAsset.set(tx.asset_id, (sharesByAsset.get(tx.asset_id) ?? 0) + qty);
          const totalCost = qty * price + fee;
          if (tx.affects_cash === 1) {
            cashByCcy.set(tx.currency, (cashByCcy.get(tx.currency) ?? 0) - totalCost);
          } else {
            const flowBase = convertCurrency(totalCost, tx.currency, baseCurrency, fxMap);
            externalFlowBase += flowBase;
            cumulativeInvested += flowBase;
          }
          break;
        }
        case 'SELL': {
          if (!tx.asset_id) break;
          const prevSh = sharesByAsset.get(tx.asset_id) ?? 0;
          sharesByAsset.set(tx.asset_id, Math.max(0, prevSh - qty));
          const netProceeds = qty * price - fee;
          if (tx.affects_cash === 1) {
            cashByCcy.set(tx.currency, (cashByCcy.get(tx.currency) ?? 0) + netProceeds);
          } else {
            const flowBase = convertCurrency(netProceeds, tx.currency, baseCurrency, fxMap);
            externalFlowBase -= flowBase;
            cumulativeInvested -= flowBase;
          }
          break;
        }
        case 'SPLIT': {
          if (!tx.asset_id || qty <= EPS) break;
          const prevSh = sharesByAsset.get(tx.asset_id) ?? 0;
          sharesByAsset.set(tx.asset_id, prevSh * qty);
          const p = lastKnownPrice.get(tx.asset_id);
          if (p !== undefined) lastKnownPrice.set(tx.asset_id, p / qty);
          break;
        }
      }
    }

    // Compute end-of-day NAV
    let navHoldings = 0;
    for (const [assetId, shares] of sharesByAsset.entries()) {
      if (shares <= 1e-6) continue;
      const asset = assetMap.get(assetId);
      if (!asset) continue;
      const px =
        dateStr === endStr
          ? asset.current_price
          : lastKnownPrice.get(assetId) ?? asset.current_price;
      navHoldings += convertCurrency(shares * px, asset.currency, baseCurrency, fxMap);
    }

    let navCash = 0;
    for (const [ccy, amt] of cashByCcy.entries()) {
      if (Math.abs(amt) < 0.01) continue;
      navCash += convertCurrency(amt, ccy, baseCurrency, fxMap);
    }

    const nav = navHoldings + navCash;

    // Daily return via Modified Dietz (handles external flows cleanly)
    let dailyRet = 0;
    const denom = prevNav + 0.5 * externalFlowBase;
    if (prevNav > 1 && denom > 1) {
      dailyRet = (nav - prevNav - externalFlowBase) / denom;
      // Guard against extreme outliers on very tiny starting balances
      if (dailyRet < -0.6) dailyRet = -0.6;
      if (dailyRet > 1.5) dailyRet = 1.5;
      twrMultiplier *= 1 + dailyRet;
      dailyReturns.push(dailyRet);
    }

    const twrPct = (twrMultiplier - 1) * 100;
    const benchmarkPct =
      firstBenchmarkValue && lastBenchmarkValue
        ? ((lastBenchmarkValue / firstBenchmarkValue) - 1) * 100
        : 0;

    if (nav > peakNav) {
      peakNav = nav;
      peakDate = dateStr;
    }
    const drawdownPct = peakNav > 1 ? ((nav - peakNav) / peakNav) * 100 : 0;
    if (drawdownPct < maxDrawdownPct) {
      maxDrawdownPct = drawdownPct;
      maxDdPeakDate = peakDate;
      maxDdTroughDate = dateStr;
    }

    equitySeries.push({
      date: dateStr,
      nav,
      invested: cumulativeInvested,
      cumulativePnl: nav - cumulativeInvested,
      twrPct,
      benchmarkPct,
      dailyReturnPct: dailyRet * 100,
    });

    drawdownSeries.push({
      date: dateStr,
      drawdownPct,
      peakNav,
      nav,
    });

    prevNav = nav;
  }

  // Monthly returns matrix from daily TWR multipliers
  const monthReturnMap = new Map<string, number>();
  for (const pt of equitySeries) {
    const ym = pt.date.slice(0, 7);
    const prevMult = monthReturnMap.get(ym) ?? 1;
    monthReturnMap.set(ym, prevMult * (1 + pt.dailyReturnPct / 100));
  }

  const yearsSet = Array.from(new Set(equitySeries.map((p) => Number(p.date.slice(0, 4))))).sort((a, b) => b - a);
  const monthlyReturns: MonthlyReturnRow[] = yearsSet.map((year) => {
    const months: Array<number | null> = [];
    let ytdMult = 1;
    let hasAnyMonth = false;
    for (let m = 1; m <= 12; m++) {
      const ym = `${year}-${String(m).padStart(2, '0')}`;
      const mult = monthReturnMap.get(ym);
      if (mult !== undefined) {
        months.push((mult - 1) * 100);
        ytdMult *= mult;
        hasAnyMonth = true;
      } else {
        months.push(null);
      }
    }
    return {
      year,
      months,
      ytd: hasAnyMonth ? (ytdMult - 1) * 100 : null,
    };
  });

  // Dividend monthly series
  const dividendSeries: DividendMonthPoint[] = Array.from(divByMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amountBase]) => ({ month, amountBase }));

  // Risk metrics
  const nDays = Math.max(1, (endMs - startMs) / MS_PER_DAY);
  const yearsElapsed = nDays / 365.0;
  const totalTwrPct = (twrMultiplier - 1) * 100;
  const cagrPct =
    yearsElapsed >= 0.08 && twrMultiplier > 0
      ? (Math.pow(twrMultiplier, 1 / yearsElapsed) - 1) * 100
      : null;

  // Annualized volatility (exclude flat 0 weekend days if > 10 non-zero days, or compute across active calendar days)
  const activeReturns = dailyReturns.filter((r) => Math.abs(r) > 1e-9);
  const sample = activeReturns.length >= 10 ? activeReturns : dailyReturns;
  const tradingDaysPerYear = activeReturns.length >= 10 ? 252 : 365;

  let volatilityPct = 0;
  let sharpeRatio: number | null = null;
  let sortinoRatio: number | null = null;

  if (sample.length >= 5) {
    const mean = sample.reduce((s, r) => s + r, 0) / sample.length;
    const variance = sample.reduce((s, r) => s + (r - mean) ** 2, 0) / Math.max(1, sample.length - 1);
    const stdDaily = Math.sqrt(variance);
    volatilityPct = stdDaily * Math.sqrt(tradingDaysPerYear) * 100;

    const annReturn = cagrPct ?? totalTwrPct;
    if (volatilityPct > 0.01) {
      sharpeRatio = (annReturn - riskFreeRatePct) / volatilityPct;
    }

    const downsideSq = sample.reduce((s, r) => s + (r < 0 ? r ** 2 : 0), 0) / sample.length;
    const downsideDevPct = Math.sqrt(downsideSq) * Math.sqrt(tradingDaysPerYear) * 100;
    if (downsideDevPct > 0.01) {
      sortinoRatio = (annReturn - riskFreeRatePct) / downsideDevPct;
    }
  }

  const calmarRatio =
    cagrPct !== null && Math.abs(maxDrawdownPct) > 0.05
      ? cagrPct / Math.abs(maxDrawdownPct)
      : null;

  const xirrPct = calculateXIRR(xirrFlows);
  const hhiIndex = holdings.reduce((sum, h) => sum + (h.weightPct / 100) ** 2, 0) * 10000;
  const top5WeightPct = holdings.slice(0, 5).reduce((sum, h) => sum + h.weightPct, 0);

  return {
    equitySeries,
    drawdownSeries,
    monthlyReturns,
    dividendSeries,
    riskMetrics: {
      xirrPct,
      twrPct: totalTwrPct,
      cagrPct,
      volatilityPct,
      sharpeRatio,
      sortinoRatio,
      maxDrawdownPct,
      maxDrawdownPeakDate: maxDdPeakDate,
      maxDrawdownTroughDate: maxDdTroughDate,
      calmarRatio,
      winRatePct: closedTradeStats.winRatePct,
      profitFactor: closedTradeStats.profitFactor,
      closedTradesCount: closedTradeStats.count,
      hhiIndex,
      top5WeightPct,
    },
  };
}
