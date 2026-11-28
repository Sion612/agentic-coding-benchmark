import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  Asset,
  BackupPayload,
  BenchmarkCode,
  Currency,
  HoldingSnapshot,
  Portfolio,
  PortfolioSnapshot,
  TargetClassWeight,
  TimeRange,
  Transaction,
} from '@shared/types';
import { api, type CreateTxPayload } from './lib/api';
import { buildCsvContent, downloadTextFile } from './lib/csv';
import { ASSET_CLASS_ZH, MARKET_ZH } from './lib/format';
import { AssetDetailDrawer } from './components/AssetDetailDrawer';
import { Header, type WorkspaceTab } from './components/Header';
import { ImportCsvModal } from './components/ImportCsvModal';
import { QuoteUpdateModal } from './components/QuoteUpdateModal';
import { SettingsModal } from './components/SettingsModal';
import { TransactionModal } from './components/TransactionModal';
import { HoldingsView } from './views/HoldingsView';
import { OverviewView } from './views/OverviewView';
import { RebalanceView } from './views/RebalanceView';
import { RiskView } from './views/RiskView';
import { TransactionsView } from './views/TransactionsView';

export const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [activePortfolioId, setActivePortfolioId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [range, setRange] = useState<TimeRange>('ALL');
  const [benchmark, setBenchmark] = useState<BenchmarkCode>('BALANCED6040');

  const [snapshot, setSnapshot] = useState<PortfolioSnapshot | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txDefaultAssetId, setTxDefaultAssetId] = useState<string | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  const loadBootstrap = useCallback(async () => {
    const data = await api.bootstrap();
    setSettings(data.settings);
    setPortfolios(data.portfolios);
    setActivePortfolioId((prev) =>
      prev && data.portfolios.some((p) => p.id === prev)
        ? prev
        : data.defaultPortfolioId || data.portfolios[0]?.id || ''
    );
  }, []);

  const loadPortfolioData = useCallback(
    async (pfId: string, curRange: TimeRange, curBench: BenchmarkCode, baseCurr: Currency) => {
      if (!pfId) return;
      const [snap, assetList, txList] = await Promise.all([
        api.getSnapshot(pfId, curRange, curBench, baseCurr),
        api.getAssets(pfId),
        api.getTransactions(pfId),
      ]);
      setSnapshot(snap);
      setAssets(assetList);
      setTransactions(txList);
    },
    []
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await loadBootstrap();
      } catch (err) {
        if (active) setError((err as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadBootstrap]);

  useEffect(() => {
    if (!settings) return;
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute('data-market-color', settings.colorConvention);
  }, [settings]);

  useEffect(() => {
    if (!activePortfolioId || !settings) return;
    let active = true;
    (async () => {
      try {
        await loadPortfolioData(activePortfolioId, range, benchmark, settings.baseCurrency);
      } catch (err) {
        if (active) setError((err as Error).message);
      }
    })();
    return () => {
      active = false;
    };
  }, [activePortfolioId, range, benchmark, settings, loadPortfolioData]);

  const refreshActive = useCallback(async () => {
    if (!activePortfolioId || !settings) return;
    await loadPortfolioData(activePortfolioId, range, benchmark, settings.baseCurrency);
  }, [activePortfolioId, range, benchmark, settings, loadPortfolioData]);

  const selectedHolding: HoldingSnapshot | null = useMemo(() => {
    if (!selectedAssetId || !snapshot) return null;
    return snapshot.holdings.find((h) => h.asset.id === selectedAssetId) ?? null;
  }, [selectedAssetId, snapshot]);

  const activePortfolio = useMemo(
    () => portfolios.find((p) => p.id === activePortfolioId) ?? portfolios[0] ?? null,
    [portfolios, activePortfolioId]
  );

  const handleSaveSettings = async (patch: Partial<AppSettings>) => {
    const next = await api.updateSettings(patch);
    setSettings(next);
  };

  const handleToggleTheme = async () => {
    if (!settings) return;
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    await handleSaveSettings({ theme: nextTheme });
  };

  const handleChangeCurrency = async (c: Currency) => {
    await handleSaveSettings({ baseCurrency: c });
  };

  const handleSubmitTx = async (payload: CreateTxPayload, txId?: string) => {
    if (!activePortfolioId) return;
    if (txId) {
      await api.updateTransaction(txId, payload);
    } else {
      await api.createTransaction(activePortfolioId, payload);
    }
    await refreshActive();
  };

  const handleDeleteTx = async (txId: string) => {
    await api.deleteTransaction(txId);
    await refreshActive();
  };

  const handleUpdatePrice = async (assetId: string, nextPrice: number) => {
    await api.updateAsset(assetId, { currentPrice: nextPrice });
    await refreshActive();
  };

  const handleBatchManualSave = async (updates: Array<{ assetId: string; price: number }>) => {
    await Promise.all(
      updates.map((u) => api.updateAsset(u.assetId, { currentPrice: u.price }))
    );
    await refreshActive();
  };

  const handleRefreshQuotes = async (simulate: boolean) => {
    const res = await api.refreshQuotes(activePortfolioId, simulate);
    if (res.updatedCount > 0) {
      await refreshActive();
    }
    return res;
  };

  const handleSaveTargets = async (payload: {
    classWeights?: TargetClassWeight[];
    assetWeights?: Array<{ assetId: string; targetWeight: number }>;
  }) => {
    await api.saveTargets(activePortfolioId, payload);
    await refreshActive();
  };

  const handleCreatePortfolio = async (input: {
    name: string;
    description: string;
    baseCurrency: Currency;
  }) => {
    const created = await api.createPortfolio(input);
    const list = await api.bootstrap();
    setPortfolios(list.portfolios);
    setActivePortfolioId(created.id);
  };

  const handleRenamePortfolio = async (id: string, name: string) => {
    await api.updatePortfolio(id, { name });
    const list = await api.bootstrap();
    setPortfolios(list.portfolios);
    await refreshActive();
  };

  const handleDeletePortfolio = async (id: string) => {
    await api.deletePortfolio(id);
    const list = await api.bootstrap();
    setPortfolios(list.portfolios);
    setActivePortfolioId(list.defaultPortfolioId || list.portfolios[0]?.id || '');
  };

  const handleExportBackup = async () => {
    const payload = await api.exportBackup();
    downloadTextFile(
      `hengce-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleRestoreBackup = async (payload: BackupPayload) => {
    await api.restoreBackup(payload);
    await loadBootstrap();
    await refreshActive();
  };

  const handleResetDemo = async () => {
    await api.resetDemo();
    await loadBootstrap();
    await refreshActive();
  };

  const handleExportHoldingsCsv = () => {
    if (!snapshot) return;
    const csv = buildCsvContent(
      ['代码', '名称', '类别', '市场', '币种', '份额', '成本', '现价', '市值', '权重(%)'],
      snapshot.holdings.map((h) => [
        h.asset.symbol,
        h.asset.name,
        ASSET_CLASS_ZH[h.asset.assetClass],
        MARKET_ZH[h.asset.market],
        h.asset.currency,
        h.shares.toFixed(4),
        h.avgCost.toFixed(3),
        h.asset.currentPrice.toFixed(3),
        h.marketValueBase.toFixed(2),
        h.weightPct.toFixed(2),
      ])
    );
    downloadTextFile(`${snapshot.portfolio.name}-持仓.csv`, csv);
  };

  const handleExportTransactionsCsv = () => {
    if (!snapshot) return;
    const assetMap = new Map(assets.map((a) => [a.id, a]));
    const csv = buildCsvContent(
      ['日期', '类型', '代码', '名称', '数量', '成交价', '金额', '手续费', '币种', '备注'],
      transactions.map((tx) => {
        const asset = tx.assetId ? assetMap.get(tx.assetId) : null;
        return [
          tx.date,
          tx.type,
          asset?.symbol ?? '',
          asset?.name ?? '现金账户',
          tx.shares,
          tx.price,
          tx.amount,
          tx.fee,
          tx.currency,
          tx.note,
        ];
      })
    );
    downloadTextFile(`${snapshot.portfolio.name}-交易流水.csv`, csv);
  };

  if (loading && !snapshot) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[var(--text-secondary)]">
        正在加载投资组合工作台...
      </div>
    );
  }

  if (error && !snapshot) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="surface-card p-6 max-w-md text-center">
          <h1 className="section-heading mb-2">无法连接到本地服务</h1>
          <p className="text-[14px] text-[var(--text-muted)] mb-4">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  if (!settings || !snapshot || !activePortfolio) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        portfolios={portfolios}
        activePortfolioId={activePortfolioId}
        onSelectPortfolio={(id) => {
          setSelectedAssetId(null);
          setActivePortfolioId(id);
        }}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        baseCurrency={settings.baseCurrency}
        onChangeCurrency={handleChangeCurrency}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenAddTransaction={() => {
          setEditingTx(null);
          setTxDefaultAssetId(null);
          setTxModalOpen(true);
        }}
      />

      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-6">
        {activeTab === 'overview' && (
          <OverviewView
            snapshot={snapshot}
            range={range}
            onChangeRange={setRange}
            benchmark={benchmark}
            onChangeBenchmark={setBenchmark}
            onSelectHolding={(h) => setSelectedAssetId(h.asset.id)}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'holdings' && (
          <HoldingsView
            snapshot={snapshot}
            onSelectHolding={(h) => setSelectedAssetId(h.asset.id)}
            onOpenQuoteModal={() => setQuoteModalOpen(true)}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsView
            snapshot={snapshot}
            assets={assets}
            transactions={transactions}
            onAddTransaction={() => {
              setEditingTx(null);
              setTxDefaultAssetId(null);
              setTxModalOpen(true);
            }}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setTxDefaultAssetId(tx.assetId);
              setTxModalOpen(true);
            }}
            onDeleteTransaction={handleDeleteTx}
            onOpenImportCsv={() => setImportModalOpen(true)}
          />
        )}

        {activeTab === 'rebalance' && (
          <RebalanceView
            snapshot={snapshot}
            settings={settings}
            onSaveTargets={handleSaveTargets}
          />
        )}

        {activeTab === 'risk' && <RiskView snapshot={snapshot} />}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--bg-surface)] py-4 px-4 sm:px-6 mt-8">
        <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--text-muted)]">
          <span>衡策 Meridian · 个人投资组合分析工作台</span>
          <span>本地 SQLite 持久化 · 数据仅保存在本机 · 仅供投资记录与量化分析，不构成投资建议</span>
        </div>
      </footer>

      <AssetDetailDrawer
        holding={selectedHolding}
        transactions={transactions}
        baseCurrency={settings.baseCurrency}
        onClose={() => setSelectedAssetId(null)}
        onUpdatePrice={handleUpdatePrice}
        onQuickTrade={(assetId) => {
          setEditingTx(null);
          setTxDefaultAssetId(assetId);
          setTxModalOpen(true);
        }}
      />

      <TransactionModal
        open={txModalOpen}
        assets={assets}
        editingTx={editingTx}
        defaultAssetId={txDefaultAssetId}
        defaultCurrency={settings.baseCurrency}
        onClose={() => setTxModalOpen(false)}
        onSubmit={handleSubmitTx}
      />

      <ImportCsvModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={async (rows) => {
          const res = await api.importTransactions(activePortfolioId, rows);
          await refreshActive();
          return res;
        }}
      />

      <QuoteUpdateModal
        open={quoteModalOpen}
        holdings={snapshot.holdings}
        onClose={() => setQuoteModalOpen(false)}
        onRefreshQuotes={handleRefreshQuotes}
        onBatchManualSave={handleBatchManualSave}
      />

      <SettingsModal
        open={settingsModalOpen}
        settings={settings}
        portfolios={portfolios}
        activePortfolio={activePortfolio}
        onClose={() => setSettingsModalOpen(false)}
        onSaveSettings={handleSaveSettings}
        onCreatePortfolio={handleCreatePortfolio}
        onRenamePortfolio={handleRenamePortfolio}
        onDeletePortfolio={handleDeletePortfolio}
        onExportBackup={handleExportBackup}
        onRestoreBackup={handleRestoreBackup}
        onExportHoldingsCsv={handleExportHoldingsCsv}
        onExportTransactionsCsv={handleExportTransactionsCsv}
        onResetDemo={handleResetDemo}
      />
    </div>
  );
};

export default App;
