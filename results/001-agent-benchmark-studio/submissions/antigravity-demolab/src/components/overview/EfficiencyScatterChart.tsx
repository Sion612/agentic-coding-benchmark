import { useState } from 'react';
import { getAgentColor, STATUS_META, type BenchmarkRecord } from '../../types/benchmark';

interface EfficiencyScatterChartProps {
  records: BenchmarkRecord[];
  agents: string[];
  avgDuration: number;
  avgScore: number;
  onSelectRecord: (record: BenchmarkRecord) => void;
}

export function EfficiencyScatterChart({
  records,
  agents,
  avgDuration,
  avgScore,
  onSelectRecord,
}: EfficiencyScatterChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const width = 680;
  const height = 340;
  const padLeft = 50;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  if (records.length === 0) {
    return (
      <section className="surface-card p-5 sm:p-6">
        <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
          耗时与质量效率分布
        </h2>
        <p className="mt-4 text-[14px] text-[var(--text-secondary)]">
          暂无任务记录，新建评测任务后将显示耗时与质量评分的散点分布。
        </p>
      </section>
    );
  }

  const maxDurRaw = Math.max(...records.map((r) => r.durationMinutes), 40);
  const xMax = Math.ceil(maxDurRaw / 10) * 10 + 5;
  const xMin = 0;
  const yMin = 50;
  const yMax = 100;

  const toX = (dur: number) =>
    padLeft + ((Math.min(xMax, Math.max(xMin, dur)) - xMin) / (xMax - xMin)) * plotW;
  const toY = (score: number) =>
    padTop + ((yMax - Math.min(yMax, Math.max(yMin, score))) / (yMax - yMin)) * plotH;

  const xTicks = [0, Math.round(xMax * 0.25), Math.round(xMax * 0.5), Math.round(xMax * 0.75), xMax];
  const yTicks = [50, 65, 80, 90, 100];

  const avgX = toX(avgDuration);
  const avgY = toY(avgScore);
  const hoveredRecord = records.find((r) => r.id === hoveredId) ?? null;

  return (
    <section className="surface-card flex flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
            耗时与质量效率分布
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            越靠左上角代表交付更快且质量更高 · 圆点大小表示人工干预次数 · 点击圆点查看任务详情
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-[var(--text-secondary)]">
          {agents.map((agent) => (
            <span key={agent} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: getAgentColor(agent) }}
                aria-hidden="true"
              />
              <span>{agent}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="relative mt-4 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="耗时与质量评分效率散点图"
        >
          {/* High-efficiency quadrant subtle tint */}
          <rect
            x={padLeft}
            y={padTop}
            width={Math.max(0, avgX - padLeft)}
            height={Math.max(0, avgY - padTop)}
            fill="#ECFDF5"
            fillOpacity="0.45"
          />

          {/* Grid lines */}
          {yTicks.map((tick) => {
            const y = toY(tick);
            return (
              <g key={`y-${tick}`}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E4E7EC"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="#5C677A"
                  className="tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {xTicks.map((tick) => {
            const x = toX(tick);
            return (
              <g key={`x-${tick}`}>
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={height - padBottom}
                  stroke="#E4E7EC"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={height - padBottom + 18}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#5C677A"
                  className="tabular-nums"
                >
                  {tick}m
                </text>
              </g>
            );
          })}

          {/* Dataset average crosshairs */}
          <line
            x1={avgX}
            y1={padTop}
            x2={avgX}
            y2={height - padBottom}
            stroke="#94A3B8"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          <line
            x1={padLeft}
            y1={avgY}
            x2={width - padRight}
            y2={avgY}
            stroke="#94A3B8"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />

          <text
            x={padLeft + 8}
            y={padTop + 16}
            fontSize="12"
            fontWeight="600"
            fill="#0F766E"
          >
            高效高质区
          </text>

          {/* Axis captions */}
          <text
            x={padLeft + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            fontSize="12"
            fill="#475467"
          >
            交付耗时（分钟）
          </text>
          <text
            x={14}
            y={padTop + plotH / 2}
            textAnchor="middle"
            fontSize="12"
            fill="#475467"
            transform={`rotate(-90 14 ${padTop + plotH / 2})`}
          >
            质量评分
          </text>

          {/* Data points */}
          {records.map((record) => {
            const cx = toX(record.durationMinutes);
            const cy = toY(record.qualityScore);
            const radius = 5 + Math.min(record.interventions, 4) * 1.8;
            const color = getAgentColor(record.agentName);
            const isHovered = hoveredId === record.id;

            return (
              <circle
                key={record.id}
                cx={cx}
                cy={cy}
                r={isHovered ? radius + 2.5 : radius}
                fill={color}
                fillOpacity={isHovered ? 0.95 : 0.78}
                stroke={isHovered ? '#111318' : '#FFFFFF'}
                strokeWidth={isHovered ? 2 : 1.5}
                className="cursor-pointer ui-transition"
                tabIndex={0}
                role="button"
                aria-label={`${record.title}，${record.agentName}，${record.qualityScore} 分，${record.durationMinutes} 分钟`}
                onMouseEnter={() => setHoveredId(record.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(record.id)}
                onBlur={() => setHoveredId(null)}
                onClick={() => onSelectRecord(record)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRecord(record);
                  }
                }}
              />
            );
          })}
        </svg>

        {hoveredRecord && (
          <div className="pointer-events-none mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                {hoveredRecord.title}
              </span>
              <span className="tabular-nums font-medium text-[var(--text-secondary)]">
                {STATUS_META[hoveredRecord.status].label}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[var(--text-secondary)] tabular-nums">
              <span>Agent：{hoveredRecord.agentName} ({hoveredRecord.model})</span>
              <span>类型：{hoveredRecord.taskType}</span>
              <span>评分：{hoveredRecord.qualityScore} 分</span>
              <span>耗时：{hoveredRecord.durationMinutes} 分钟</span>
              <span>干预：{hoveredRecord.interventions} 次</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
