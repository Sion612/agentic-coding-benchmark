import type {
  AppSettings,
  Asset,
  BenchmarkCode,
  ChartRange,
  Currency,
  FxRate,
  OverviewResponse,
  Portfolio,
  TargetAllocation,
  Transaction,
  WatchlistItem,
} from '../../shared/types';
import type { ParsedTransactionCsvRow } from '../../shared/finance/csv';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(data?.error || `请求失败 (${res.status})`);
  }
  return data as T;
}

export const api = {
  getOverview: (params: {
    portfolioId: string;
    range: ChartRange;
    benchmark?: BenchmarkCode;
  }) => {
    const q = new URLSearchParams({
      portfolioId: params.portfolioId,
      range: params.range,
    });
    if (params.benchmark) q.set('benchmark', params.benchmark);
    return request<OverviewResponse>(`/api/overview?${q.toString()}`);
  },

  getPortfolios: () => request<Portfolio[]>('/api/portfolios'),
  createPortfolio: (body: Partial<Portfolio>) =>
    request<Portfolio>('/api/portfolios', { method: 'POST', body: JSON.stringify(body) }),
  updatePortfolio: (id: string, body: Partial<Portfolio>) =>
    request<Portfolio>(`/api/portfolios/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deletePortfolio: (id: string) =>
    request<{ ok: boolean }>(`/api/portfolios/${id}`, { method: 'DELETE' }),

  getAssets: () => request<Asset[]>('/api/assets'),
  createAsset: (body: Partial<Asset>) =>
    request<Asset>('/api/assets', { method: 'POST', body: JSON.stringify(body) }),
  updateAsset: (id: string, body: Partial<Asset>) =>
    request<Asset>(`/api/assets/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  batchUpdatePrices: (
    prices: Array<{ id: string; current_price: number; previous_close?: number }>
  ) =>
    request<{ ok: boolean; assets: Asset[] }>('/api/assets/prices/batch', {
      method: 'PUT',
      body: JSON.stringify({ prices }),
    }),

  getTransactions: (portfolioId = 'ALL') =>
    request<Transaction[]>(`/api/transactions?portfolioId=${encodeURIComponent(portfolioId)}`),
  createTransaction: (body: Partial<Transaction>) =>
    request<Transaction>('/api/transactions', { method: 'POST', body: JSON.stringify(body) }),
  updateTransaction: (id: string, body: Partial<Transaction>) =>
    request<Transaction>(`/api/transactions/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteTransaction: (id: string) =>
    request<{ ok: boolean }>(`/api/transactions/${id}`, { method: 'DELETE' }),
  importTransactions: (rows: ParsedTransactionCsvRow[], defaultPortfolioId?: string) =>
    request<{ ok: boolean; importedCount: number }>('/api/transactions/import', {
      method: 'POST',
      body: JSON.stringify({ rows, defaultPortfolioId }),
    }),

  getFxRates: () => request<FxRate[]>('/api/fx-rates'),
  updateFxRates: (rates: Array<{ currency: Currency; rate_to_cny: number }>) =>
    request<FxRate[]>('/api/fx-rates', { method: 'PUT', body: JSON.stringify({ rates }) }),

  refreshLiveQuotes: () =>
    request<{
      updatedCount: number;
      failedSymbols: string[];
      fxUpdated: boolean;
      offline: boolean;
      message: string;
    }>('/api/quotes/refresh', { method: 'POST' }),

  getTargets: (portfolioId = 'ALL') =>
    request<TargetAllocation[]>(`/api/targets?portfolioId=${encodeURIComponent(portfolioId)}`),
  saveTargets: (
    portfolioId: string,
    targetType: 'ASSET_CLASS' | 'ASSET',
    targets: Array<{ target_key: string; target_weight: number }>
  ) =>
    request<TargetAllocation[]>('/api/targets', {
      method: 'PUT',
      body: JSON.stringify({ portfolioId, targetType, targets }),
    }),

  getWatchlist: () => request<WatchlistItem[]>('/api/watchlist'),
  createWatchlistItem: (body: Partial<WatchlistItem>) =>
    request<WatchlistItem>('/api/watchlist', { method: 'POST', body: JSON.stringify(body) }),
  updateWatchlistItem: (id: string, body: Partial<WatchlistItem>) =>
    request<WatchlistItem>(`/api/watchlist/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteWatchlistItem: (id: string) =>
    request<{ ok: boolean }>(`/api/watchlist/${id}`, { method: 'DELETE' }),

  getSettings: () => request<AppSettings>('/api/settings'),
  updateSettings: (body: Partial<AppSettings>) =>
    request<AppSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(body) }),

  exportBackup: () => request<Record<string, unknown>>('/api/backup/export'),
  restoreBackup: (payload: Record<string, unknown>) =>
    request<{ ok: boolean }>('/api/backup/restore', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetDemo: () => request<{ ok: boolean }>('/api/demo/reset', { method: 'POST' }),
  clearToEmpty: () => request<{ ok: boolean }>('/api/demo/clear', { method: 'POST' }),
};
