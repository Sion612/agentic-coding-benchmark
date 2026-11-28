import React from 'react';
import { ChevronDown, Moon, Plus, Settings, Sun } from 'lucide-react';
import type { Currency, Portfolio, ThemeMode } from '@shared/types';

export type WorkspaceTab = 'overview' | 'holdings' | 'transactions' | 'rebalance' | 'risk';

const TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'overview', label: '总览' },
  { id: 'holdings', label: '持仓' },
  { id: 'transactions', label: '交易' },
  { id: 'rebalance', label: '配置与再平衡' },
  { id: 'risk', label: '风险分析' },
];

const CURRENCIES: Currency[] = ['CNY', 'USD', 'HKD'];

interface HeaderProps {
  portfolios: Portfolio[];
  activePortfolioId: string;
  onSelectPortfolio: (id: string) => void;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  baseCurrency: Currency;
  onChangeCurrency: (currency: Currency) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenAddTransaction: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  portfolios,
  activePortfolioId,
  onSelectPortfolio,
  activeTab,
  onSelectTab,
  baseCurrency,
  onChangeCurrency,
  theme,
  onToggleTheme,
  onOpenSettings,
  onOpenAddTransaction,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex h-15 items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="28" height="28" rx="7" fill="var(--accent)" />
                <path
                  d="M7 18.5L11.5 13L15.5 16L21 9.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="21" cy="9.5" r="2" fill="#FFFFFF" />
              </svg>
              <span className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)] whitespace-nowrap">
                衡策 <span className="font-medium text-[var(--text-muted)]">Meridian</span>
              </span>
            </div>

            <div className="hidden sm:block h-5 w-px bg-[var(--border)] shrink-0" />

            <div className="relative hidden sm:flex items-center shrink-0">
              <select
                aria-label="切换投资组合"
                value={activePortfolioId}
                onChange={(e) => onSelectPortfolio(e.target.value)}
                className="appearance-none whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] pl-3 pr-8 py-1.5 text-[14px] font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent)] cursor-pointer"
              >
                {portfolios.map((pf) => (
                  <option key={pf.id} value={pf.id}>
                    {pf.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-2.5 text-[var(--text-muted)]"
              />
            </div>

            <nav
              aria-label="主工作区导航"
              className="hidden lg:flex items-center gap-1 ml-1"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    className={`relative px-3 py-1.5 rounded-lg text-[14px] whitespace-nowrap cursor-pointer ui-transition ${
                      isActive
                        ? 'font-semibold text-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:inline-flex segmented" role="group" aria-label="基准币种">
              {CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  data-active={baseCurrency === c}
                  onClick={() => onChangeCurrency(c)}
                  className="segmented-item tnum"
                >
                  {c}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              className="btn-secondary !p-2"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="设置与备份"
              title="设置与备份"
              className="btn-secondary !p-2"
            >
              <Settings size={16} />
            </button>

            <button
              type="button"
              onClick={onOpenAddTransaction}
              className="btn-primary"
            >
              <Plus size={16} />
              <span>记录交易</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet compact navigation strip */}
        <div className="flex lg:hidden flex-col gap-2 pb-2.5 pt-1">
          <div className="flex sm:hidden items-center justify-between gap-2">
            <select
              aria-label="切换投资组合"
              value={activePortfolioId}
              onChange={(e) => onSelectPortfolio(e.target.value)}
              className="flex-1 min-w-0 truncate rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[13px] font-medium text-[var(--text-primary)] outline-none"
            >
              {portfolios.map((pf) => (
                <option key={pf.id} value={pf.id}>
                  {pf.name}
                </option>
              ))}
            </select>
            <div className="inline-flex segmented shrink-0">
              {CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  data-active={baseCurrency === c}
                  onClick={() => onChangeCurrency(c)}
                  className="segmented-item tnum !px-2"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <nav
            aria-label="移动端导航"
            className="flex items-center gap-1.5 overflow-x-auto"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[13px] whitespace-nowrap shrink-0 cursor-pointer ui-transition ${
                    isActive
                      ? 'font-semibold text-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'font-medium text-[var(--text-secondary)] bg-[var(--bg-subtle)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
