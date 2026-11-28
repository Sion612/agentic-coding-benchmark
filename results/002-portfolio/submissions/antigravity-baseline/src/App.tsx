import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { api } from './lib/api';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ToastContainer } from './components/ui/ModalShell';
import { TransactionModal } from './components/modals/TransactionModal';
import { BatchPriceModal } from './components/modals/BatchPriceModal';
import { CsvImportModal } from './components/modals/CsvImportModal';
import { PortfolioModal } from './components/modals/PortfolioModal';
import { PositionDetailDrawer } from './components/holdings/PositionDetailDrawer';
import { DashboardPage } from './pages/DashboardPage';
import { HoldingsPage } from './pages/HoldingsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { RebalancePage } from './pages/RebalancePage';
import { WatchlistSimulatorPage } from './pages/WatchlistSimulatorPage';
import { SettingsPage } from './pages/SettingsPage';

const AppShell: React.FC = () => {
  const {
    activePage,
    settings,
    demoBannerDismissed,
    setDemoBannerDismissed,
    refreshAll,
    toast,
  } = usePortfolio();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleClearDemo = async () => {
    if (!window.confirm('确认清空当前内置演示数据并开启您的个人空白组合吗？')) return;
    await api.clearToEmpty();
    await refreshAll();
    toast('已切换至全新个人空白组合');
  };

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'holdings':
        return <HoldingsPage />;
      case 'transactions':
        return <TransactionsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'rebalance':
        return <RebalancePage />;
      case 'simulator':
        return <WatchlistSimulatorPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F7F8FA] text-[#111827] dark:bg-[#0B1120] dark:text-[#F8FAFC]">
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMobileNav={() => setMobileNavOpen(true)} />

        {settings.isDemoData && !demoBannerDismissed && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200/70 bg-blue-50/90 px-4 py-2 text-xs text-blue-900 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-200 lg:px-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-sky-400" />
              <span>
                当前正在预览内置演示组合数据（含 A股/港股/美股/黄金/加密 多币种完整交易流水）。
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleClearDemo}
                className="font-semibold text-blue-700 underline hover:text-blue-900 dark:text-sky-300"
              >
                清空演示并开始记录我的组合
              </button>
              <button
                onClick={() => setDemoBannerDismissed(true)}
                className="rounded p-0.5 opacity-60 hover:opacity-100"
                title="收起提示"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">
          {renderPage()}
        </main>
      </div>

      {/* Global Modals & Drawers */}
      <TransactionModal />
      <BatchPriceModal />
      <CsvImportModal />
      <PortfolioModal />
      <PositionDetailDrawer />
      <ToastContainer />
    </div>
  );
};

export const App: React.FC = () => (
  <PortfolioProvider>
    <AppShell />
  </PortfolioProvider>
);

export default App;
