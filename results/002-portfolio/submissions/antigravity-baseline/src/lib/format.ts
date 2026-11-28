import type {
  AssetClass,
  BenchmarkCode,
  ColorConvention,
  Currency,
  Market,
  TransactionType,
} from '../../shared/types';
import { CURRENCY_SYMBOLS } from '../../shared/finance/fx';

export const ASSET_CLASS_NAMES: Record<AssetClass, string> = {
  EQUITY: '股票权益',
  ETF: '指数 ETF',
  FUND: '基金',
  BOND: '债券固收',
  COMMODITY: '大宗商品',
  CRYPTO: '数字资产',
  CASH: '现金等价物',
};

export const MARKET_NAMES: Record<Market, string> = {
  CN: 'A股',
  HK: '港股',
  US: '美股',
  GLOBAL: '全球',
  CRYPTO: '加密',
};

export const BENCHMARK_NAMES: Record<BenchmarkCode, string> = {
  CSI300: '沪深300',
  SP500: '标普500',
  HSI: '恒生指数',
  NDX: '纳指100',
};

export const TX_TYPE_NAMES: Record<TransactionType, string> = {
  BUY: '买入',
  SELL: '卖出',
  DIVIDEND: '分红派息',
  DEPOSIT: '入金转入',
  WITHDRAW: '出金提取',
  FEE: '费用扣减',
  SPLIT: '拆股除权',
};

export function formatCurrency(
  value: number,
  currency: Currency,
  options?: { signed?: boolean; privacy?: boolean; decimals?: number }
): string {
  if (options?.privacy) return '••••••';
  const symbol = CURRENCY_SYMBOLS[currency] ?? '';
  const safeVal = Number.isFinite(value) ? value : 0;
  const decimals = options?.decimals ?? (Math.abs(safeVal) >= 100000 ? 0 : 2);
  const absFormatted = Math.abs(safeVal).toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  if (options?.signed) {
    if (safeVal > 0.004) return `+${symbol}${absFormatted}`;
    if (safeVal < -0.004) return `-${symbol}${absFormatted}`;
    return `${symbol}${absFormatted}`;
  }
  return safeVal < -0.004 ? `-${symbol}${absFormatted}` : `${symbol}${absFormatted}`;
}

export function formatCompactCurrency(
  value: number,
  currency: Currency,
  privacy = false
): string {
  if (privacy) return '••••••';
  const symbol = CURRENCY_SYMBOLS[currency] ?? '';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (currency === 'CNY' && abs >= 100_000_000) {
    return `${sign}${symbol}${(abs / 100_000_000).toFixed(2)}亿`;
  }
  if (currency === 'CNY' && abs >= 100_000) {
    return `${sign}${symbol}${(abs / 10_000).toFixed(1)}万`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 10_000) {
    return `${sign}${symbol}${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}${symbol}${abs.toFixed(0)}`;
}

export function formatPrice(value: number, currency: Currency): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? '';
  const safe = Number.isFinite(value) ? value : 0;
  const decimals = safe >= 1000 ? 2 : safe >= 10 ? 2 : 4;
  return `${symbol}${safe.toLocaleString('zh-CN', {
    minimumFractionDigits: Math.min(2, decimals),
    maximumFractionDigits: decimals,
  })}`;
}

export function formatPercent(value: number | null | undefined, signed = true): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const prefix = signed && value > 0.0005 ? '+' : '';
  return `${prefix}${value.toFixed(2)}%`;
}

export function formatShares(shares: number): string {
  if (!Number.isFinite(shares)) return '0';
  if (Math.abs(shares - Math.round(shares)) < 1e-4) {
    return Math.round(shares).toLocaleString('zh-CN');
  }
  return shares.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}

export function getPnlColorClass(value: number, convention: ColorConvention): string {
  if (Math.abs(value) < 1e-6) return 'text-slate-500 dark:text-slate-400';
  const isPositive = value > 0;
  const isRed = (convention === 'cn' && isPositive) || (convention === 'us' && !isPositive);
  return isRed
    ? 'text-[#D9383A] dark:text-[#F05454]'
    : 'text-[#148F64] dark:text-[#2AC78E]';
}

export function getPnlBadgeClass(value: number, convention: ColorConvention): string {
  if (Math.abs(value) < 1e-6) {
    return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  }
  const isPositive = value > 0;
  const isRed = (convention === 'cn' && isPositive) || (convention === 'us' && !isPositive);
  return isRed
    ? 'bg-red-50 text-[#D9383A] border-red-200/70 dark:bg-red-950/40 dark:text-[#F05454] dark:border-red-900/50'
    : 'bg-emerald-50 text-[#148F64] border-emerald-200/70 dark:bg-emerald-950/40 dark:text-[#2AC78E] dark:border-emerald-900/50';
}

export function getHeatmapCellStyle(
  value: number | null,
  convention: ColorConvention,
  isDark: boolean
): { backgroundColor?: string; color?: string } {
  if (value === null || !Number.isFinite(value)) return {};
  const intensity = Math.min(1, Math.abs(value) / 10);
  const alpha = 0.1 + intensity * 0.42;
  const isPos = value >= 0;
  const useRed = (convention === 'cn' && isPos) || (convention === 'us' && !isPos);

  if (useRed) {
    return {
      backgroundColor: `rgba(217, 56, 58, ${alpha.toFixed(2)})`,
      color: intensity > 0.55 && !isDark ? '#7F1D1D' : isDark ? '#FCA5A5' : '#991B1B',
    };
  }
  return {
    backgroundColor: `rgba(20, 143, 100, ${alpha.toFixed(2)})`,
    color: intensity > 0.55 && !isDark ? '#064E3B' : isDark ? '#6EE7B7' : '#065F46',
  };
}
