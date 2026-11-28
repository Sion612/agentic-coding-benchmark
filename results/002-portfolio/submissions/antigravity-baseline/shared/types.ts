export type Currency = 'CNY' | 'USD' | 'HKD' | 'EUR' | 'JPY';
export type AssetClass = 'EQUITY' | 'ETF' | 'FUND' | 'BOND' | 'CRYPTO' | 'COMMODITY' | 'CASH';
export type Market = 'CN' | 'HK' | 'US' | 'GLOBAL' | 'CRYPTO';
export type TransactionType = 'BUY' | 'SELL' | 'DIVIDEND' | 'DEPOSIT' | 'WITHDRAW' | 'FEE' | 'SPLIT';
export type BenchmarkCode = 'CSI300' | 'SP500' | 'HSI' | 'NDX';
export type CostBasisMethod = 'WAC' | 'FIFO';
export type ColorConvention = 'cn' | 'us';
export type ThemeMode = 'light' | 'dark';
export type ChartRange = '1M' | '3M' | '6M' | 'YTD' | '1Y' | 'ALL';

export interface Portfolio {
  id: string;
  name: string;
  description: string;
  color: string;
  benchmark: BenchmarkCode;
  created_at: string;
}

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  asset_class: AssetClass;
  market: Market;
  currency: Currency;
  sector: string;
  current_price: number;
  previous_close: number;
  price_updated_at: string;
  notes: string;
}

export interface Transaction {
  id: string;
  portfolio_id: string;
  asset_id: string | null;
  type: TransactionType;
  trade_date: string;
  quantity: number;
  price: number;
  fee: number;
  currency: Currency;
  affects_cash: number; // 1 or 0
  notes: string;
  created_at: string;
}

export interface PricePoint {
  asset_id: string;
  date: string;
  close: number;
}

export interface BenchmarkPoint {
  code: BenchmarkCode;
  date: string;
  close: number;
}

export interface FxRate {
  currency: Currency;
  rate_to_cny: number;
  updated_at: string;
}

export interface TargetAllocation {
  id: string;
  portfolio_id: string; // 'ALL' or specific portfolio id
  target_type: 'ASSET_CLASS' | 'ASSET';
  target_key: string;
  target_weight: number; // 0..100
}

export interface WatchlistItem {
  id: string;
  symbol: string;
  name: string;
  asset_class: AssetClass;
  market: Market;
  currency: Currency;
  current_price: number;
  target_price: number;
  notes: string;
  created_at: string;
}

export interface AppSettings {
  baseCurrency: Currency;
  theme: ThemeMode;
  colorConvention: ColorConvention;
  costBasisMethod: CostBasisMethod;
  riskFreeRate: number;
  driftThreshold: number;
  privacyMode: boolean;
  isDemoData: boolean;
}

export interface TaxLot {
  id: string;
  date: string;
  originalQuantity: number;
  remainingQuantity: number;
  unitCostNative: number;
  costNative: number;
}

export interface HoldingPosition {
  asset: Asset;
  shares: number;
  avgCostNative: number;
  costBasisNative: number;
  costBasisBase: number;
  marketValueNative: number;
  marketValueBase: number;
  unrealizedPnlNative: number;
  unrealizedPnlBase: number;
  unrealizedPnlPct: number;
  realizedPnlNative: number;
  realizedPnlBase: number;
  dividendsNative: number;
  dividendsBase: number;
  feesBase: number;
  dayChangeBase: number;
  dayChangePct: number;
  weightPct: number;
  yieldOnCostPct: number;
  openLots: TaxLot[];
}

export interface CashBalance {
  currency: Currency;
  amountNative: number;
  fxRateToBase: number;
  valueBase: number;
}

export interface EquityPoint {
  date: string;
  nav: number;
  invested: number;
  cumulativePnl: number;
  twrPct: number;
  benchmarkPct: number;
  dailyReturnPct: number;
}

export interface DrawdownPoint {
  date: string;
  drawdownPct: number;
  peakNav: number;
  nav: number;
}

export interface MonthlyReturnRow {
  year: number;
  months: Array<number | null>; // 12 entries Jan..Dec (%)
  ytd: number | null;
}

export interface DividendMonthPoint {
  month: string; // YYYY-MM
  amountBase: number;
}

export interface RiskMetrics {
  xirrPct: number | null;
  twrPct: number;
  cagrPct: number | null;
  volatilityPct: number;
  sharpeRatio: number | null;
  sortinoRatio: number | null;
  maxDrawdownPct: number;
  maxDrawdownPeakDate: string | null;
  maxDrawdownTroughDate: string | null;
  calmarRatio: number | null;
  winRatePct: number | null;
  profitFactor: number | null;
  closedTradesCount: number;
  hhiIndex: number;
  top5WeightPct: number;
}

export interface AllocationSlice {
  key: string;
  label: string;
  valueBase: number;
  weightPct: number;
  color: string;
}

export interface HealthAlert {
  id: string;
  severity: 'info' | 'warning' | 'danger';
  title: string;
  description: string;
  actionPage?: 'holdings' | 'rebalance' | 'analytics';
}

export interface PortfolioSummaryRow {
  portfolio: Portfolio;
  netWorthBase: number;
  holdingsValueBase: number;
  cashBase: number;
  unrealizedPnlBase: number;
  totalReturnPct: number;
  dayChangeBase: number;
  dayChangePct: number;
}

export interface OverviewResponse {
  portfolioId: string;
  baseCurrency: Currency;
  costBasisMethod: CostBasisMethod;
  range: ChartRange;
  benchmark: BenchmarkCode;
  fxMap: Record<Currency, number>;
  kpis: {
    totalNetWorthBase: number;
    holdingsValueBase: number;
    cashBase: number;
    cashWeightPct: number;
    costBasisBase: number;
    netInvestedBase: number;
    dayChangeBase: number;
    dayChangePct: number;
    unrealizedPnlBase: number;
    unrealizedPnlPct: number;
    realizedPnlBase: number;
    dividendsBase: number;
    feesBase: number;
    totalReturnBase: number;
    totalReturnPct: number;
    xirrPct: number | null;
    twrPct: number;
    maxDrawdownPct: number;
  };
  holdings: HoldingPosition[];
  cashBalances: CashBalance[];
  portfolioSummaries: PortfolioSummaryRow[];
  equitySeries: EquityPoint[];
  drawdownSeries: DrawdownPoint[];
  monthlyReturns: MonthlyReturnRow[];
  dividendSeries: DividendMonthPoint[];
  riskMetrics: RiskMetrics;
  allocations: {
    byAssetClass: AllocationSlice[];
    byMarket: AllocationSlice[];
    byCurrency: AllocationSlice[];
    bySector: AllocationSlice[];
  };
  healthAlerts: HealthAlert[];
}

export interface RebalanceRow {
  key: string;
  label: string;
  assetId?: string;
  symbol?: string;
  currentPriceBase?: number;
  currentValueBase: number;
  currentWeightPct: number;
  targetWeightPct: number;
  driftPct: number;
  status: 'OVERWEIGHT' | 'UNDERWEIGHT' | 'ON_TARGET';
  action: 'BUY' | 'SELL' | 'HOLD';
  tradeAmountBase: number;
  estimatedShares: number | null;
  estimatedFeeBase: number;
  postValueBase: number;
  postWeightPct: number;
}

export interface RebalancePlan {
  mode: 'ASSET_CLASS' | 'ASSET';
  noSellMode: boolean;
  totalNetWorthBase: number;
  newCashBase: number;
  projectedTotalBase: number;
  targetWeightSumPct: number;
  rows: RebalanceRow[];
  totalBuyBase: number;
  totalSellBase: number;
  totalEstimatedFeeBase: number;
}

export interface StressScenario {
  id: string;
  name: string;
  description: string;
  classShocks: Partial<Record<AssetClass, number>>; // percentage e.g. -35
  fxUsdShockPct: number;
}

export interface StressTestResult {
  baselineNavBase: number;
  projectedNavBase: number;
  deltaBase: number;
  deltaPct: number;
  breakdown: Array<{
    assetClass: AssetClass;
    label: string;
    currentValueBase: number;
    projectedValueBase: number;
    deltaBase: number;
  }>;
}

export interface DcaProjectionPoint {
  year: number;
  principal: number;
  conservative: number;
  base: number;
  optimistic: number;
}
