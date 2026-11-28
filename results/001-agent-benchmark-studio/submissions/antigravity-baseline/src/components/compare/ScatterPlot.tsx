import { useState } from 'react';
import { getAgentTheme, STATUS_META } from '../../lib/agentTheme';
import type { BenchmarkRecord } from '../../types/benchmark';

interface ScatterPlotProps {
  records: BenchmarkRecord[];
  agentA: string;
  agentB: string;
  onSelectRecord: (record: BenchmarkRecord) => void;
}

export function ScatterPlot({
  records,
  agentA,
  agentB,
  onSelectRecord,
}: ScatterPlotProps) {
  const [hovered, setHovered] = useState<BenchmarkRecord | null>(null);
  const themeA = getAgentTheme(agentA);
  const themeB = getAgentTheme(agentB);

  const items = records.filter(
    (r) => r.agent === agentA || r.agent === agentB,
  );

  const width = 620;
  const height = 270;
  const padL = 46;
  const padR = 20;
  const padT = 20;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxDur = Math.max(
    45,
    Math.ceil(Math.max(0, ...items.map((r) => r.durationMinutes)) / 10) * 10 + 5,
  );
  const minScore = 50;
  const maxScore = 100;

  const xFor = (dur: number) =>
    padL + (Math.min(maxDur, Math.max(0, dur)) / maxDur) * plotW;
  const yFor = (score: number) =>
    padT +
    (1 - (Math.min(maxScore, Math.max(minScore, score)) - minScore) / (maxScore - minScore)) *
      plotH;

  const avgDur =
    items.length > 0
      ? items.reduce((s, r) => s + r.durationMinutes, 0) / items.length
      : 0;
  const avgScore =
    items.length > 0
      ? items.reduce((s, r) => s + r.qualityScore, 0) / items.length
      : 0;

  return (
    <div className="studio-card rounded-xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#141619]">
            单任务「耗时 × 质量」分布散点图
          </h3>
          <p className="text-xs text-[#525866]">
            越靠左上角代表耗时越短且质量越高；点击任意散点可直接查看该任务详情
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#141619]">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: themeA.accent }}
            />
            {agentA}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#141619]">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: themeB.accent }}
            />
            {agentB}
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-[#E4E4DF] bg-[#F8F8F5] py-10 text-center text-xs text-[#848C9A]">
          当前所选两个 Agent 暂无任务记录可绘制散点图
        </div>
      ) : (
        <>
          <div className="mt-3 overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full min-w-[460px] select-none"
              role="img"
              aria-label="单任务耗时与质量评分分布散点图"
            >
              {/* Horizontal Grid Lines */}
              {[50, 60, 70, 80, 90, 100].map((score) => {
                const y = yFor(score);
                return (
                  <g key={score}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={width - padR}
                      y2={y}
                      stroke="#ECECE7"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-[#848C9A] font-mono text-[10px] tabular-nums"
                    >
                      {score}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const dur = Math.round(maxDur * ratio);
                const x = xFor(dur);
                return (
                  <g key={ratio}>
                    <line
                      x1={x}
                      y1={padT}
                      x2={x}
                      y2={height - padB}
                      stroke="#ECECE7"
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y={height - padB + 16}
                      textAnchor="middle"
                      className="fill-[#848C9A] font-mono text-[10px] tabular-nums"
                    >
                      {dur}m
                    </text>
                  </g>
                );
              })}

              {/* Mean Reference Lines */}
              <line
                x1={xFor(avgDur)}
                y1={padT}
                x2={xFor(avgDur)}
                y2={height - padB}
                stroke="#B4B6AD"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <line
                x1={padL}
                y1={yFor(avgScore)}
                x2={width - padR}
                y2={yFor(avgScore)}
                stroke="#B4B6AD"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {/* Axis Titles */}
              <text
                x={padL + plotW / 2}
                y={height - 4}
                textAnchor="middle"
                className="fill-[#525866] text-[10px]"
              >
                完成耗时（分钟）
              </text>

              {/* Data Points */}
              {items.map((record) => {
                const isA = record.agent === agentA;
                const accent = isA ? themeA.accent : themeB.accent;
                const isHovered = hovered?.id === record.id;
                const x = xFor(record.durationMinutes);
                const y = yFor(record.qualityScore);

                return (
                  <g
                    key={record.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered(record)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectRecord(record)}
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 8 : 6}
                      fill={accent}
                      fillOpacity={record.status === 'failed' ? 0.35 : 0.88}
                      stroke={isHovered ? '#141619' : accent}
                      strokeWidth={isHovered ? 2 : 1.5}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] px-3 py-2 text-xs tabular-nums">
            {hovered ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[#141619]">
                  [{hovered.agent}] {hovered.title}
                </span>
                <span className="font-mono text-[11px] text-[#525866]">
                  {hovered.taskType} · {hovered.durationMinutes} 分钟 ·{' '}
                  {hovered.qualityScore} 分 · {STATUS_META[hovered.status].shortLabel}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[#848C9A]">
                <span>虚线代表两者联合均值（{Math.round(avgDur * 10) / 10} 分钟 / {Math.round(avgScore * 10) / 10} 分）</span>
                <span>空心浅色点表示未通过验收的任务</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
