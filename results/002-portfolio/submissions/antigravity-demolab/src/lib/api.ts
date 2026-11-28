import type {
  AppSettings,
  Asset,
  AssetClass,
  BackupPayload,
  BenchmarkCode,
  Currency,
  Market,
  Portfolio,
  PortfolioSnapshot,
  QuoteRefreshResult,
  TargetClassWeight,
  TimeRange,
  Transaction,
  TransactionType,
} from '@shared/types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }
  return data as T;
}

export interface BootstrapResponse {
  settings: AppSettings;
  portfolios: Portfolio[];
  defaultPortfolioId: string | null;
}

export interface CreateTxPayload {
  assetId?: string | null;
  newAsset?: {
    symbol: string;
    name: string;
    assetClass: AssetClass;
    sector?: string;
    market: Market;
    currency: Currency;
    currentPrice?: number;
  };
  type: TransactionType;
  date: string;
  shares?: number;
  price?: number;
  amount?: number;
  fee?: number;
  currency: Currency;
  note?: string;
}

export const api = {
  bootstrap: () => request<BootstrapResponse>('/api/bootstrap'),

  getSnapshot: (
    portfolioId: string,
    range: TimeRange,
    benchmark: BenchmarkCode,
    baseCurrency: Currency
  ) =>
    request<PortfolioSnapshot>(
      `/api/portfolios/${encodeURIComponent(portfolioId)}/snapshot?range=${encodeURIComponent(
        range
      )}&benchmark=${encodeURIComponent(benchmark)}&baseCurrency=${encodeURIComponent(baseCurrency)}`
    ),

  createPortfolio: (input: { name: string; description?: string; baseCurrency?: Currency }) =>
    request<Portfolio>('/api/portfolios', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updatePortfolio: (
    id: string,
    patch: { name?: string; description?: string; baseCurrency?: Currency }
  ) =>
    request<Portfolio>(`/api/portfolios/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deletePortfolio: (id: string) =>
    request<{ deleted: boolean }>(`/api/portfolios/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getAssets: (portfolioId: string) =>
    request<Asset[]>(`/api/portfolios/${encodeURIComponent(portfolioId)}/assets`),

  getTransactions: (portfolioId: string) =>
    request<Transaction[]>(`/api/portfolios/${encodeURIComponent(portfolioId)}/transactions`),

  createTransaction: (portfolioId: string, payload: CreateTxPayload) =>
    request<Transaction>(`/api/portfolios/${encodeURIComponent(portfolioId)}/transactions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTransaction: (txId: string, payload: Partial<CreateTxPayload>) =>
    request<Transaction>(`/api/transactions/${encodeURIComponent(txId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteTransaction: (txId: string) =>
    request<{ deleted: boolean }>(`/api/transactions/${encodeURIComponent(txId)}`, {
      method: 'DELETE',
    }),

  importTransactions: (portfolioId: string, rows: unknown[]) =>
    request<{ importedCount: number; errors: Array<{ row: number; error: string }> }>(
      `/api/portfolios/${encodeURIComponent(portfolioId)}/transactions/import`,
      {
        method: 'POST',
        body: JSON.stringify({ rows }),
      }
    ),

  updateAsset: (
    assetId: string,
    patch: { currentPrice?: number; prevClose?: number; targetWeight?: number; name?: string }
  ) =>
    request<Asset>(`/api/assets/${encodeURIComponent(assetId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  saveTargets: (
    portfolioId: string,
    payload: {
      classWeights?: TargetClassWeight[];
      assetWeights?: Array<{ assetId: string; targetWeight: number }>;
    }
  ) =>
    request<{ ok: boolean }>(`/api/portfolios/${encodeURIComponent(portfolioId)}/targets`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  refreshQuotes: (portfolioId: string, simulate = false) =>
    request<QuoteRefreshResult>(
      `/api/portfolios/${encodeURIComponent(portfolioId)}/refresh-quotes`,
      {
        method: 'POST',
        body: JSON.stringify({ simulate }),
      }
    ),

  updateSettings: (patch: Partial<AppSettings>) =>
    request<AppSettings>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  exportBackup: () => request<BackupPayload>('/api/backup'),

  restoreBackup: (payload: BackupPayload) =>
    request<{ ok: boolean }>('/api/restore', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetDemo: () =>
    request<{ ok: boolean }>('/api/reset-demo', {
      method: 'POST',
    }),
};
