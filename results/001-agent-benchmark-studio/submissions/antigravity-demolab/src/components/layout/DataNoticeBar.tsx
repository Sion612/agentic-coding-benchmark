import { Download, Info, RotateCcw } from 'lucide-react';

interface DataNoticeBarProps {
  simulatedCount: number;
  realCount: number;
  onFilterSimulated: () => void;
  onExportJson: () => void;
  onRequestReset: () => void;
}

export function DataNoticeBar({
  simulatedCount,
  realCount,
  onFilterSimulated,
  onExportJson,
  onRequestReset,
}: DataNoticeBarProps) {
  return (
    <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-[13px] text-[var(--text-secondary)] sm:px-6">
        <div className="flex items-center gap-2 min-w-0">
          <Info className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <p className="tabular-nums">
            {simulatedCount > 0 ? (
              <>
                当前工作台包含 <strong className="font-semibold text-[var(--text-primary)]">{simulatedCount}</strong> 条标记为「模拟数据」的初始示例与{' '}
                <strong className="font-semibold text-[var(--text-primary)]">{realCount}</strong> 条自建记录 · 所有指标与图表均按当前记录实时计算
              </>
            ) : (
              <>
                当前共 <strong className="font-semibold text-[var(--text-primary)]">{realCount}</strong> 条自建评测记录 · 数据已保存至浏览器本地存储
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {simulatedCount > 0 && (
            <button
              type="button"
              onClick={onFilterSimulated}
              className="focus-ring ui-transition font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap"
            >
              查看模拟记录明细
            </button>
          )}
          <div className="flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={onExportJson}
              className="focus-ring inline-flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>导出</span>
            </button>
            <button
              type="button"
              onClick={onRequestReset}
              className="focus-ring inline-flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>重置</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
