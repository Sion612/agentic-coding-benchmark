import React from 'react';
import {
  Eye,
  EyeOff,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { Currency } from '../../../shared/types';

const BASE_CURRENCIES: Currency[] = ['CNY', 'USD', 'HKD'];

export const TopBar: React.FC<{ onOpenMobileNav: () => void }> = ({ onOpenMobileNav }) => {
  const {
    portfolioId,
    portfolios,
    settings,
    updateSettingsPatch,
    openTxModal,
    setBatchPriceOpen,
  } = usePortfolio();

  const activePortfolioName =
    portfolioId === 'ALL'
      ? '全部合并组合'
      : portfolios.find((p) => p.id === portfolioId)?.name ?? '投资组合';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/90 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onOpenMobileNav}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="打开菜单"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-semibold text-slate-900 dark:text-white">
              {activePortfolioName}
            </h1>
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {settings.costBasisMethod === 'WAC' ? '加权平均成本' : '先进先出 FIFO'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Base Currency Switcher */}
        <div
          className="hidden items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 sm:inline-flex dark:border-slate-700 dark:bg-slate-800/80"
          title="切换展示本位币"
        >
          {BASE_CURRENCIES.map((ccy) => {
            const active = settings.baseCurrency === ccy;
            return (
              <button
                key={ccy}
                onClick={() => void updateSettingsPatch({ baseCurrency: ccy })}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {ccy}
              </button>
            );
          })}
        </div>

        {/* Red/Green Convention Toggle */}
        <button
          onClick={() =>
            void updateSettingsPatch({
              colorConvention: settings.colorConvention === 'cn' ? 'us' : 'cn',
            })
          }
          className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 md:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          title="切换涨跌配色习惯"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              settings.colorConvention === 'cn' ? 'bg-[#D9383A]' : 'bg-[#148F64]'
            }`}
          />
          <span>{settings.colorConvention === 'cn' ? '红涨绿跌' : '绿涨红跌'}</span>
        </button>

        {/* Privacy Mode */}
        <button
          onClick={() => void updateSettingsPatch({ privacyMode: !settings.privacyMode })}
          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
            settings.privacyMode
              ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
          title={settings.privacyMode ? '关闭隐私隐藏' : '开启隐私模式（隐藏金额）'}
          aria-label="切换隐私模式"
        >
          {settings.privacyMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>

        {/* Theme Toggle */}
        <button
          onClick={() =>
            void updateSettingsPatch({
              theme: settings.theme === 'dark' ? 'light' : 'dark',
            })
          }
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          title="切换浅色/深色主题"
          aria-label="切换主题"
        >
          {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Refresh Prices */}
        <button
          onClick={() => setBatchPriceOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">更新行情</span>
        </button>

        {/* Primary CTA */}
        <button
          onClick={() => openTxModal()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" />
          <span>记录交易</span>
        </button>
      </div>
    </header>
  );
};
