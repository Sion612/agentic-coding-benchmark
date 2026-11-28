import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AppSettings,
  Asset,
  BenchmarkCode,
  ChartRange,
  FxRate,
  OverviewResponse,
  Portfolio,
  Transaction,
  TransactionType,
  WatchlistItem,
} from '../../shared/types';
import { api } from '../lib/api';

export type NavPage =
  | 'dashboard'
  | 'holdings'
  | 'transactions'
  | 'analytics'
  | 'rebalance'
  | 'simulator'
  | 'settings';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface TransactionModalPrefill {
  transaction?: Transaction;
  portfolio_id?: string;
  asset_id?: string;
  type?: TransactionType;
  symbol?: string;
  name?: string;
  currency?: Asset['currency'];
  price?: number;
}

interface PortfolioContextValue {
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  portfolioId: string;
  setPortfolioId: (id: string) => void;
  range: ChartRange;
  setRange: (range: ChartRange) => void;
  benchmark: BenchmarkCode | undefined;
  setBenchmark: (code: BenchmarkCode | undefined) => void;

  loading: boolean;
  overview: OverviewResponse | null;
  portfolios: Portfolio[];
  assets: Asset[];
  transactions: Transaction[];
  fxRates: FxRate[];
  watchlist: WatchlistItem[];
  settings: AppSettings;

  refreshAll: () => Promise<void>;
  updateSettingsPatch: (patch: Partial<AppSettings>) => Promise<void>;
  toast: (text: string, type?: ToastMessage['type']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;

  // Modals & Drawers
  txModalOpen: boolean;
  txModalPrefill: TransactionModalPrefill | null;
  openTxModal: (prefill?: TransactionModalPrefill) => void;
  closeTxModal: () => void;

  batchPriceOpen: boolean;
  setBatchPriceOpen: (open: boolean) => void;

  csvImportOpen: boolean;
  setCsvImportOpen: (open: boolean) => void;

  portfolioModalTarget: Portfolio | 'NEW' | null;
  setPortfolioModalTarget: (target: Portfolio | 'NEW' | null) => void;

  selectedAssetId: string | null;
  setSelectedAssetId: (id: string | null) => void;

  demoBannerDismissed: boolean;
  setDemoBannerDismissed: (v: boolean) => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  baseCurrency: 'CNY',
  theme: 'light',
  colorConvention: 'cn',
  costBasisMethod: 'WAC',
  riskFreeRate: 2.5,
  driftThreshold: 5,
  privacyMode: false,
  isDemoData: true,
};

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [portfolioId, setPortfolioId] = useState<string>('ALL');
  const [range, setRange] = useState<ChartRange>('ALL');
  const [benchmark, setBenchmark] = useState<BenchmarkCode | undefined>(undefined);

  const [loading, setLoading] = useState<boolean>(true);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [fxRates, setFxRates] = useState<FxRate[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalPrefill, setTxModalPrefill] = useState<TransactionModalPrefill | null>(null);
  const [batchPriceOpen, setBatchPriceOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [portfolioModalTarget, setPortfolioModalTarget] = useState<Portfolio | 'NEW' | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(false);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (text: string, type: ToastMessage['type'] = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const refreshAll = useCallback(async () => {
    try {
      const [ov, pf, as, tx, fx, wl, st] = await Promise.all([
        api.getOverview({ portfolioId, range, benchmark }),
        api.getPortfolios(),
        api.getAssets(),
        api.getTransactions(portfolioId),
        api.getFxRates(),
        api.getWatchlist(),
        api.getSettings(),
      ]);
      setOverview(ov);
      setPortfolios(pf);
      setAssets(as);
      setTransactions(tx);
      setFxRates(fx);
      setWatchlist(wl);
      setSettings(st);
      if (portfolioId !== 'ALL' && !pf.some((p) => p.id === portfolioId)) {
        setPortfolioId('ALL');
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : '数据加载失败', 'error');
    } finally {
      setLoading(false);
    }
  }, [portfolioId, range, benchmark, toast]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const updateSettingsPatch = useCallback(
    async (patch: Partial<AppSettings>) => {
      try {
        const next = await api.updateSettings(patch);
        setSettings(next);
        await refreshAll();
      } catch (err) {
        toast(err instanceof Error ? err.message : '设置保存失败', 'error');
      }
    },
    [refreshAll, toast]
  );

  const openTxModal = useCallback((prefill?: TransactionModalPrefill) => {
    setTxModalPrefill(prefill ?? null);
    setTxModalOpen(true);
  }, []);

  const closeTxModal = useCallback(() => {
    setTxModalOpen(false);
    setTxModalPrefill(null);
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        activePage,
        setActivePage,
        portfolioId,
        setPortfolioId,
        range,
        setRange,
        benchmark,
        setBenchmark,
        loading,
        overview,
        portfolios,
        assets,
        transactions,
        fxRates,
        watchlist,
        settings,
        refreshAll,
        updateSettingsPatch,
        toast,
        toasts,
        dismissToast,
        txModalOpen,
        txModalPrefill,
        openTxModal,
        closeTxModal,
        batchPriceOpen,
        setBatchPriceOpen,
        csvImportOpen,
        setCsvImportOpen,
        portfolioModalTarget,
        setPortfolioModalTarget,
        selectedAssetId,
        setSelectedAssetId,
        demoBannerDismissed,
        setDemoBannerDismissed,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
