export type Currency = 'CNY' | 'USD' | 'HKD';

export type AssetClass =
  | 'EQUITY'
  | 'ETF'
  | 'BOND'
  | 'GOLD'
  | 'ALTERNATIVE'
  | 'CASH';

export type Market = 'CN' | 'US' | 'HK' | 'GLOBAL';

export type TransactionType = 'BUY' | 'SELL' | 'DIVIDEND' | 'DEPOSIT' | 'WITHDRAW';

export type ColorConvention = 'cn' | 'intl';

export type ThemeMode = 'light' | 'dark';

export type TimeRange = '1M' | '3M' | '6M' | 'YTD' | '1Y' | 'ALL';

export type BenchmarkCode = 'CSI300' | 'SP500' | 'BALANCED6040' | 'NONE';

export type FxRates = Record<Currency, number>; // CNY per 1 unit of currency

export interface AppSettings {
  baseCurrency: Currency;
  colorConvention: ColorConvention;
  theme: ThemeMode;
  riskFreeRate: number; // decimal, e.g., 0.025
  fxRates: FxRates;
}

export interface Portfolio {
  id: string;
  name: string;
  description: string;
  baseCurrency: Currency;
  createdAt: string;
}

export interface Asset {
  id: string;
  portfolioId: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  sector: string;
  market: Market;
  currency: Currency;
  currentPrice: number;
  prevClose: number;
  targetWeight: number; // 0..100
  priceSource: 'seed' | 'manual' | 'yahoo' | 'simulated';
  priceUpdatedAt: string;
}

export interface Transaction {
  id: string;
  portfolioId: string;
  assetId: string | null;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  shares: number;
  price: number;
  amount: number; // gross amount in tx currency
  fee: number; // fee in tx currency
  currency: Currency;
  note: string;
  createdAt: string;
}

export interface PricePoint {
  date: string;
  close: number;
}

export interface HoldingSnapshot {
  asset: Asset;
  shares: number;
  avgCost: number; // in asset currency
  avgCostBase: number; // in portfolio base currency
  costBasisBase: number;
  marketValue: number; // in asset currency
  marketValueBase: number;
  dailyPnlBase: number;
  dailyPnlPct: number;
  unrealizedPnlBase: number;
  unrealizedPnlPct: number;
  realizedPnlBase: number;
  dividendsBase: number;
  totalPnlBase: number;
  weightPct: number;
  targetWeightPct: number;
  driftPct: number;
  recentPrices: PricePoint[];
}

export interface PortfolioSummary {
  totalNavBase: number;
  holdingsValueBase: number;
  cashBase: number;
  cashByCurrency: Record<Currency, number>;
  costBasisBase: number;
  dailyPnlBase: number;
  dailyPnlPct: number;
  unrealizedPnlBase: number;
  unrealizedPnlPct: number;
  realizedPnlBase: number;
  totalDividendsBase: number;
  totalPnlBase: number;
  netInvestedBase: number;
  xirr: number | null;
  twrPct: number;
  benchmarkTwrPct: number;
  excessReturnPct: number;
  lastUpdated: string;
}

export interface PerformancePoint {
  date: string;
  navBase: number;
  twrPct: number;
  benchmarkPct: number;
  drawdownPct: number;
  netFlowBase: number;
}

export interface AllocationSlice {
  key: string;
  label: string;
  valueBase: number;
  weightPct: number;
  color: string;
}

export interface MonthlyCashflow {
  month: string; // YYYY-MM
  dividendsBase: number;
  realizedPnlBase: number;
  netDepositBase: number;
}

export interface RiskMetrics {
  cagrPct: number;
  annualVolatilityPct: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdownPct: number;
  maxDrawdownPeakDate: string;
  maxDrawdownTroughDate: string;
  calmarRatio: number;
  beta: number | null;
  top3ConcentrationPct: number;
  top5ConcentrationPct: number;
  hhi: number; // 0..10000
}

export interface CorrelationMatrix {
  labels: string[];
  symbols: string[];
  matrix: number[][];
}

export interface TargetClassWeight {
  assetClass: AssetClass;
  targetWeight: number; // 0..100
}

export interface RebalanceItem {
  key: string;
  label: string;
  sublabel?: string;
  currentValueBase: number;
  currentWeightPct: number;
  targetWeightPct: number;
  driftPct: number;
  targetValueBase: number;
  deltaBase: number;
  estimatedShares: number | null;
  currentPriceBase: number | null;
  action: 'BUY' | 'SELL' | 'HOLD';
}

export interface PortfolioSnapshot {
  portfolio: Portfolio;
  baseCurrency: Currency;
  range: TimeRange;
  benchmark: BenchmarkCode;
  summary: PortfolioSummary;
  holdings: HoldingSnapshot[];
  performance: PerformancePoint[];
  allocationByClass: AllocationSlice[];
  allocationByMarket: AllocationSlice[];
  allocationBySector: AllocationSlice[];
  monthlyCashflows: MonthlyCashflow[];
  risk: RiskMetrics;
  correlation: CorrelationMatrix;
  targetClassWeights: TargetClassWeight[];
  transactionsCount: number;
}

export interface StressShockInput {
  equityPct: number;
  etfPct: number;
  bondPct: number;
  goldPct: number;
  alternativePct: number;
  usdFxPct: number;
}

export interface StressImpactRow {
  assetClass: AssetClass;
  label: string;
  beforeValueBase: number;
  afterValueBase: number;
  deltaBase: number;
  deltaPct: number;
}

export interface StressTestResult {
  beforeNavBase: number;
  afterNavBase: number;
  deltaBase: number;
  deltaPct: number;
  breakdown: StressImpactRow[];
}

export interface QuoteRefreshResult {
  mode: 'yahoo' | 'simulated' | 'offline';
  updatedCount: number;
  failedSymbols: string[];
  message: string;
  updatedAt: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings: AppSettings;
  portfolios: Portfolio[];
  assets: Asset[];
  targetClassWeights: Array<TargetClassWeight & { portfolioId: string }>;
  transactions: Transaction[];
  priceHistory: Array<{ symbol: string; date: string; close: number }>;
}
