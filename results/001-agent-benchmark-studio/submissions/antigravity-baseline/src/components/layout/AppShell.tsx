import type { ReactNode } from 'react';
import {
  BarChart3,
  ClipboardList,
  Download,
  GitCompareArrows,
  Plus,
  RotateCcw,
} from 'lucide-react';
import type { NavTab } from '../../types/benchmark';
import { BrandMark } from '../common/BrandMark';

interface AppShellProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  totalCount: number;
  simulatedCount: number;
  customCount: number;
  onCreateNew: () => void;
  onRequestReset: () => void;
  onExportJson: () => void;
  children: ReactNode;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  mobileLabel: string;
  icon: typeof BarChart3;
}[] = [
  {
    id: 'overview',
    label: '评测总览',
    mobileLabel: '总览',
    icon: BarChart3,
  },
  {
    id: 'records',
    label: '任务记录',
    mobileLabel: '记录',
    icon: ClipboardList,
  },
  {
    id: 'compare',
    label: '双 Agent 对比',
    mobileLabel: '对比',
    icon: GitCompareArrows,
  },
];

export function AppShell({
  activeTab,
  onChangeTab,
  totalCount,
  simulatedCount,
  customCount,
  onCreateNew,
  onRequestReset,
  onExportJson,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#F5F5F2] text-[#141619]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-[#E4E4DF] lg:bg-white">
        <div className="flex items-center gap-2.5 border-b border-[#E4E4DF] px-4 py-4">
          <BrandMark size={30} />
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold tracking-tight text-[#141619]">
              Agent Benchmark
            </div>
            <div className="font-mono text-[11px] font-medium text-[#848C9A]">
              STUDIO · WORKBENCH
            </div>
          </div>
        </div>

        <div className="p-3.5">
          <button
            type="button"
            onClick={onCreateNew}
            className="studio-focus flex w-full items-center justify-center gap-2 rounded-lg bg-[#141619] px-3.5 py-2.5 text-sm font-medium text-white transition hover:bg-[#262A31]"
          >
            <Plus className="h-4 w-4" />
            新建评测记录
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3" aria-label="主导航">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`studio-focus flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-[#F0F0EB] text-[#141619]'
                    : 'text-[#525866] hover:bg-[#F8F8F5] hover:text-[#141619]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      active ? 'text-[#141619]' : 'text-[#848C9A]'
                    }`}
                  />
                  {item.label}
                </span>
                {item.id === 'records' ? (
                  <span className="tabular-nums rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#525866] border border-[#E4E4DF]">
                    {totalCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#E4E4DF] p-3.5 space-y-3">
          <div className="rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] p-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#525866]">
              <span>本地存储数据集</span>
              <span className="tabular-nums font-mono text-[#141619]">
                {totalCount} 条
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#525866] tabular-nums">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#848C9A]" />
                模拟 {simulatedCount}
              </span>
              <span className="text-[#D2D3CC]">·</span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2554C7]" />
                自定义 {customCount}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="studio-focus flex items-center justify-center gap-1.5 rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3D434E] transition hover:bg-[#F8F8F5]"
              title="导出当前所有评测记录为 JSON"
            >
              <Download className="h-3.5 w-3.5 text-[#525866]" />
              导出
            </button>
            <button
              type="button"
              onClick={onRequestReset}
              className="studio-focus flex items-center justify-center gap-1.5 rounded-lg border border-[#E4E4DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3D434E] transition hover:bg-[#F8F8F5]"
              title="恢复为初始模拟数据"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#525866]" />
              重置
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E4E4DF] bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark size={26} />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[#141619]">
              Agent Benchmark Studio
            </div>
            <div className="tabular-nums text-[11px] text-[#525866]">
              共 {totalCount} 条（模拟 {simulatedCount} · 自定义 {customCount}）
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRequestReset}
            className="studio-focus rounded-lg border border-[#E4E4DF] bg-white p-2 text-[#525866] hover:bg-[#F8F8F5]"
            aria-label="重置模拟数据"
            title="重置模拟数据"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="studio-focus inline-flex items-center gap-1 rounded-lg bg-[#141619] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#262A31]"
          >
            <Plus className="h-3.5 w-3.5" />
            新建
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="lg:pl-60">
        <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="移动端导航"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-[#E4E4DF] bg-white lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition ${
                active ? 'text-[#141619]' : 'text-[#848C9A]'
              }`}
            >
              <div
                className={`flex items-center gap-1 rounded-full px-3 py-0.5 ${
                  active ? 'bg-[#F0F0EB]' : ''
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.id === 'records' ? (
                  <span className="tabular-nums font-mono text-[10px]">
                    {totalCount}
                  </span>
                ) : null}
              </div>
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
