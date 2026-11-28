import type { Currency, FxRate } from '../types.js';

export const DEFAULT_FX_RATES: Record<Currency, number> = {
  CNY: 1,
  USD: 7.24,
  HKD: 0.93,
  EUR: 7.82,
  JPY: 0.047,
};

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  CNY: '¥',
  USD: '$',
  HKD: 'HK$',
  EUR: '€',
  JPY: '¥',
};

export const CURRENCY_LABELS: Record<Currency, string> = {
  CNY: '人民币 (CNY)',
  USD: '美元 (USD)',
  HKD: '港元 (HKD)',
  EUR: '欧元 (EUR)',
  JPY: '日元 (JPY)',
};

export function buildFxMap(rates: FxRate[]): Record<Currency, number> {
  const map: Record<Currency, number> = { ...DEFAULT_FX_RATES };
  for (const r of rates) {
    if (r.rate_to_cny > 0 && Number.isFinite(r.rate_to_cny)) {
      map[r.currency] = r.rate_to_cny;
    }
  }
  map.CNY = 1;
  return map;
}

export function getFxRate(from: Currency, to: Currency, fxMap: Record<Currency, number>): number {
  if (from === to) return 1;
  const fromToCny = fxMap[from] ?? DEFAULT_FX_RATES[from] ?? 1;
  const toToCny = fxMap[to] ?? DEFAULT_FX_RATES[to] ?? 1;
  if (toToCny <= 0) return 1;
  return fromToCny / toToCny;
}

export function convertCurrency(
  amount: number,
  from: Currency,
  to: Currency,
  fxMap: Record<Currency, number>
): number {
  if (!Number.isFinite(amount)) return 0;
  if (from === to) return amount;
  return amount * getFxRate(from, to, fxMap);
}
