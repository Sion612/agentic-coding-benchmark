import React, { useState } from 'react';
import type { CorrelationMatrix } from '@shared/types';

interface CorrelationHeatmapProps {
  correlation: CorrelationMatrix;
}

function cellColor(val: number, isDiag: boolean): string {
  if (isDiag) return 'var(--bg-subtle)';
  if (val >= 0) {
    const alpha = Math.min(0.45, Math.max(0.06, val * 0.45));
    return `rgba(19, 93, 67, ${alpha.toFixed(2)})`;
  }
  const alpha = Math.min(0.45, Math.max(0.06, Math.abs(val) * 0.45));
  return `rgba(176, 125, 43, ${alpha.toFixed(2)})`;
}

export const CorrelationHeatmap: React.FC<CorrelationHeatmapProps> = ({
  correlation,
}) => {
  const [hovered, setHovered] = useState<{ i: number; j: number } | null>(null);
  const { labels, symbols, matrix } = correlation;

  if (labels.length < 2) {
    return (
      <div className="py-12 text-center text-[var(--text-muted)] text-[14px]">
        至少需要 2 个活跃持仓标的才可生成相关性矩阵
      </div>
    );
  }

  const info =
    hovered !== null
      ? {
          a: labels[hovered.i],
          b: labels[hovered.j],
          val: matrix[hovered.i][hovered.j],
        }
      : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px] tnum">
          <thead>
            <tr>
              <th className="p-1.5 text-left font-medium text-[var(--text-muted)]">
                标的
              </th>
              {labels.map((lbl, idx) => (
                <th
                  key={symbols[idx]}
                  className="p-1.5 text-center font-medium text-[var(--text-secondary)] whitespace-nowrap"
                  title={`${lbl} (${symbols[idx]})`}
                >
                  {symbols[idx].replace(/\.(SH|SZ|HK)$/i, '')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((rowLabel, i) => (
              <tr key={symbols[i]}>
                <td
                  className="p-1.5 font-medium text-[var(--text-primary)] whitespace-nowrap"
                  title={symbols[i]}
                >
                  {rowLabel}
                </td>
                {matrix[i].map((val, j) => {
                  const isDiag = i === j;
                  const isActive =
                    hovered !== null && (hovered.i === i || hovered.j === j);
                  return (
                    <td
                      key={j}
                      onMouseEnter={() => setHovered({ i, j })}
                      onMouseLeave={() => setHovered(null)}
                      style={{ backgroundColor: cellColor(val, isDiag) }}
                      className={`p-1.5 text-center border border-[var(--border)] font-medium cursor-default ui-transition ${
                        isActive ? 'ring-1 ring-[var(--accent)]' : ''
                      }`}
                    >
                      {val.toFixed(2)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--text-muted)]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-sm border border-[var(--border)]"
              style={{ backgroundColor: 'rgba(176, 125, 43, 0.35)' }}
            />
            负相关/低相关 (分散效果优)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-sm border border-[var(--border)]"
              style={{ backgroundColor: 'rgba(19, 93, 67, 0.38)' }}
            />
            正相关 (同涨同跌)
          </span>
        </div>
        {info && (
          <span className="text-[var(--text-primary)] tnum">
            {info.a} × {info.b} 相关系数：<strong>{info.val.toFixed(2)}</strong>
          </span>
        )}
      </div>
    </div>
  );
};
