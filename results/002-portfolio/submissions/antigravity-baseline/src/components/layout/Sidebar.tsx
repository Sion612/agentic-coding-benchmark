import React from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Compass,
  Database,
  LayoutDashboard,
  Plus,
  Scale,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { usePortfolio, type NavPage } from '../../context/PortfolioContext';
import { formatCompactCurrency } from '../../lib/format';

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: '资产总览', icon: LayoutDashboard },
  { id: 'holdings', label: '持仓明细', icon: Briefcase },
  { id: 'transactions', label: '交易流水', icon: ArrowLeftRight },
  { id: 'analytics', label: '收益与风险', icon: BarChart3 },
  { id: 'rebalance', label: '再平衡助手', icon: Scale },
  { id: 'simulator', label: '自选与模拟', icon: Compass },
  { id: 'settings', label: '设置与备份', icon: Settings },
];

export const Sidebar: React.FC<{ mobileOpen?: boolean; onCloseMobile?: () => void }> = ({
  mobileOpen = false,
  onCloseMobile,
}) => {
  const {
    activePage,
    setActivePage,
    portfolioId,
    setPortfolioId,
    setBenchmark,
    overview,
    settings,
    setPortfolioModalTarget,
  } = usePortfolio();

  const totalNav = overview?.portfolioSummaries.reduce((s, r) => s + r.netWorthBase, 0) ?? 0;

  const handleNav = (page: NavPage) => {
    setActivePage(page);
    onCloseMobile?.();
  };

  const handlePortfolioClick = (id: string) => {
    setPortfolioId(id);
    setBenchmark(undefined);
    onCloseMobile?.();
  };

  return (
    <aside
      className={`${
        mobileOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden lg:flex'
      } w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#111827]`}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-200/80 px-5 dark:border-slate-800">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sky-400 shadow-sm dark:bg-sky-500/15 dark:text-sky-400">
          <Activity className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            FolioDesk <span className="font-medium text-blue-600 dark:text-sky-400">磐石投组</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">私人财富资产管理终端</div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          功能导航
        </div>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-sky-300'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? 'text-blue-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Portfolio Switcher */}
        <div className="mt-7">
          <div className="mb-2 flex items-center justify-between px-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              投资账户
            </span>
            <button
              onClick={() => setPortfolioModalTarget('NEW')}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-blue-600 hover:bg-blue-50 dark:text-sky-400 dark:hover:bg-slate-800"
              title="新建账户"
            >
              <Plus className="h-3 w-3" />
              新建
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => handlePortfolioClick('ALL')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                portfolioId === 'ALL'
                  ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              <div className="flex items-center gap-2 font-medium">
                <span className="h-2 w-2 rounded-full bg-sky-400" />
                <span>全部合并组合</span>
              </div>
              <span className="num font-medium opacity-90">
                {formatCompactCurrency(totalNav, settings.baseCurrency, settings.privacyMode)}
              </span>
            </button>

            {(overview?.portfolioSummaries ?? []).map((row) => {
              const active = portfolioId === row.portfolio.id;
              return (
                <div
                  key={row.portfolio.id}
                  className={`group flex items-center justify-between rounded-lg px-3 py-2 text-xs transition-colors ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    onClick={() => handlePortfolioClick(row.portfolio.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: row.portfolio.color }}
                    />
                    <span className="truncate font-medium">{row.portfolio.name}</span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span className="num text-[11px] opacity-85">
                      {formatCompactCurrency(
                        row.netWorthBase,
                        settings.baseCurrency,
                        settings.privacyMode
                      )}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPortfolioModalTarget(row.portfolio);
                      }}
                      className="opacity-0 transition-opacity group-hover:opacity-100 hover:text-sky-400"
                      title="编辑账户"
                    >
                      <SlidersHorizontal className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer Status */}
      <div className="border-t border-slate-200/80 px-4 py-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <Database className="h-3.5 w-3.5 text-emerald-500" />
          <span>本地 SQLite 数据库 · 隐私离线可用</span>
        </div>
      </div>
    </aside>
  );
};
