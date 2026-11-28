import { Download, GitCompareArrows, LayoutDashboard, ListChecks, Plus, RotateCcw } from 'lucide-react';
import type { AppView } from '../../types/benchmark';

interface TopNavProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onCreateRecord: () => void;
  onExportJson: () => void;
  onRequestReset: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: '总览', icon: LayoutDashboard },
  { id: 'records', label: '任务记录', icon: ListChecks },
  { id: 'compare', label: '双 Agent 对比', icon: GitCompareArrows },
];

export function TopNav({
  activeView,
  onChangeView,
  onCreateRecord,
  onExportJson,
  onRequestReset,
}: TopNavProps) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[60px] max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => onChangeView('overview')}
            className="focus-ring flex items-center gap-2.5 rounded-md text-left"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="28" height="28" rx="7" fill="#111318" />
              <rect x="6" y="15" width="4" height="7" rx="1" fill="#0D9488" />
              <rect x="12" y="9" width="4" height="13" rx="1" fill="#2563EB" />
              <rect x="18" y="6" width="4" height="16" rx="1" fill="#C2410C" />
            </svg>
            <span className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)] whitespace-nowrap">
              Agent Benchmark Studio
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav
            className="hidden md:flex items-center gap-1"
            aria-label="主导航"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`focus-ring ui-transition relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-[14px] font-medium whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-canvas)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utilities & Primary CTA */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportJson}
              title="导出全部记录为 JSON"
              className="focus-ring ui-transition hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>导出</span>
            </button>
            <button
              type="button"
              onClick={onRequestReset}
              title="恢复初始模拟数据"
              className="focus-ring ui-transition hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>重置示例</span>
            </button>
            <button
              type="button"
              onClick={onCreateRecord}
              className="focus-ring ui-transition inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-[13px] sm:text-[14px] font-medium text-white hover:bg-[var(--accent-hover)] whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">新建评测记录</span>
              <span className="sm:hidden">新建</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex md:hidden border-t border-[var(--border-subtle)] bg-white/95 backdrop-blur-sm"
        aria-label="移动端主导航"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`focus-ring ui-transition flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[13px] font-medium ${
                isActive
                  ? 'text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
