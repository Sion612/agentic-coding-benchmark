import type { AssetClass, Currency, Market, TransactionType } from '@shared/types';

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  CNY: '¥',
  USD: '$',
  HKD: 'HK$',
};

export function currencySymbol(currency: Currency): string {
  return CURRENCY_SYMBOLS[currency] ?? currency;
}

export function formatMoney(
  value: number,
  currency: Currency = 'CNY',
  decimals = 2
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${currencySymbol(currency)}${formatted}`;
}

export function formatSignedMoney(
  value: number,
  currency: Currency = 'CNY',
  decimals = 2
): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (Math.abs(safe) < 0.005) return formatMoney(0, currency, decimals);
  const sign = safe > 0 ? '+' : '-';
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${currencySymbol(currency)}${formatted}`;
}

export function formatCompactMoney(value: number, currency: Currency = 'CNY'): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const sym = currencySymbol(currency);
  if (abs >= 100_000_000) {
    return `${sign}${sym}${(abs / 100_000_000).toFixed(2)}亿`;
  }
  if (abs >= 10_000) {
    return `${sign}${sym}${(abs / 10_000).toFixed(2)}万`;
  }
  return `${sign}${sym}${abs.toFixed(0)}`;
}

export function formatSignedPct(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (Math.abs(safe) < 0.005) return `0.00%`;
  const sign = safe > 0 ? '+' : '-';
  return `${sign}${Math.abs(safe).toFixed(decimals)}%`;
}

export function formatPct(value: number, decimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function formatShares(shares: number): string {
  if (!Number.isFinite(shares)) return '0';
  if (Math.abs(shares - Math.round(shares)) < 1e-4) {
    return Math.round(shares).toLocaleString('en-US');
  }
  return shares.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

export function formatPrice(price: number, currency: Currency): string {
  const decimals = price >= 10 ? 2 : 3;
  return formatMoney(price, currency, decimals);
}

export function pnlClass(value: number): string {
  if (value > 1e-6) return 'gain-text';
  if (value < -1e-6) return 'loss-text';
  return 'text-[var(--text-secondary)]';
}

export const ASSET_CLASS_ZH: Record<AssetClass, string> = {
  EQUITY: '股票权益',
  ETF: '指数 ETF',
  BOND: '固收债券',
  GOLD: '黄金贵金属',
  ALTERNATIVE: '另类资产',
  CASH: '现金储备',
};

export const MARKET_ZH: Record<Market, string> = {
  CN: 'A股',
  US: '美股',
  HK: '港股',
  GLOBAL: '全球',
};

export const TX_TYPE_ZH: Record<TransactionType, string> = {
  BUY: '买入',
  SELL: '卖出',
  DIVIDEND: '分红',
  DEPOSIT: '转入',
  WITHDRAW: '转出',
};
