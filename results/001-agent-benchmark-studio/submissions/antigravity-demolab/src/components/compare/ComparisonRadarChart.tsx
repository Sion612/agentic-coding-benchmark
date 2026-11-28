import { useState } from 'react';
import type { RadarAxisPoint } from '../../lib/analytics';
import { getAgentColor } from '../../types/benchmark';

interface ComparisonRadarChartProps {
  agentA: string;
  agentB: string;
  axes: RadarAxisPoint[];
}

export function ComparisonRadarChart({
  agentA,
  agentB,
  axes,
}: ComparisonRadarChartProps) {
  const [activeAxisKey, setActiveAxisKey] = useState<string | null>(null);

  const size = 360;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 112;
  const rings = [25, 50, 75, 100];

  const colorA = getAgentColor(agentA);
  const colorB = getAgentColor(agentB);

  const getPoint = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
    const r = (Math.min(100, Math.max(0, value)) / 100) * radius;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    };
  };

  const toPolygonPoints = (values: number[]) =>
    values
      .map((v, idx) => {
        const pt = getPoint(idx, v);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  const polygonA = toPolygonPoints(axes.map((a) => a.valueA));
  const polygonB = toPolygonPoints(axes.map((a) => a.valueB));
  const activeAxis = axes.find((a) => a.key === activeAxisKey) ?? null;

  return (
    <section className="surface-card flex flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
            五维工程能力雷达图
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            按当前对比范围实时归一化到 0–100 分，悬停轴线查看原始指标
          </p>
        </div>
        <div className="flex items-center gap-4 text-[13px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: colorA }}
              aria-hidden="true"
            />
            <span>{agentA}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: colorB }}
              aria-hidden="true"
            />
            <span>{agentB}</span>
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-col items-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-auto w-full max-w-[360px] select-none"
          role="img"
          aria-label={`${agentA} 与 ${agentB} 五维能力对比雷达图`}
        >
          {/* Concentric pentagon rings */}
          {rings.map((ring) => {
            const pts = axes
              .map((_, idx) => {
                const pt = getPoint(idx, ring);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                stroke="#E4E7EC"
                strokeWidth="1"
              />
            );
          })}

          {/* Axis spokes & labels */}
          {axes.map((axis, idx) => {
            const outer = getPoint(idx, 100);
            const labelPt = getPoint(idx, 124);
            const angle = (Math.PI * 2 * idx) / axes.length - Math.PI / 2;
            const cos = Math.cos(angle);
            const textAnchor =
              Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
            const isActive = activeAxisKey === axis.key;

            return (
              <g
                key={axis.key}
                className="cursor-pointer"
                onMouseEnter={() => setActiveAxisKey(axis.key)}
                onMouseLeave={() => setActiveAxisKey(null)}
              >
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={isActive ? '#475467' : '#CBD5E1'}
                  strokeWidth={isActive ? '1.6' : '1'}
                />
                <text
                  x={labelPt.x}
                  y={labelPt.y + 4}
                  textAnchor={textAnchor}
                  fontSize="13"
                  fontWeight={isActive ? '700' : '500'}
                  fill={isActive ? '#111318' : '#475467'}
                >
                  {axis.label}
                </text>
              </g>
            );
          })}

          {/* Agent B Polygon */}
          <polygon
            points={polygonB}
            fill={colorB}
            fillOpacity="0.16"
            stroke={colorB}
            strokeWidth="2.2"
            strokeDasharray={agentA === agentB ? '4 4' : undefined}
          />
          {axes.map((axis, idx) => {
            const pt = getPoint(idx, axis.valueB);
            return (
              <circle
                key={`b-${axis.key}`}
                cx={pt.x}
                cy={pt.y}
                r="4"
                fill={colorB}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            );
          })}

          {/* Agent A Polygon */}
          <polygon
            points={polygonA}
            fill={colorA}
            fillOpacity="0.18"
            stroke={colorA}
            strokeWidth="2.4"
          />
          {axes.map((axis, idx) => {
            const pt = getPoint(idx, axis.valueA);
            return (
              <circle
                key={`a-${axis.key}`}
                cx={pt.x}
                cy={pt.y}
                r="4.2"
                fill={colorA}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            );
          })}
        </svg>

        {/* Axis Breakdown Strip */}
        <div className="mt-3 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[13px]">
          {activeAxis ? (
            <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
              <span className="font-semibold text-[var(--text-primary)]">
                {activeAxis.label}（{activeAxis.description}）
              </span>
              <span className="text-[var(--text-secondary)]">
                {agentA}：<strong className="text-[var(--text-primary)]">{activeAxis.rawA}</strong> ·{' '}
                {agentB}：<strong className="text-[var(--text-primary)]">{activeAxis.rawB}</strong>
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 text-[13px] tabular-nums">
              {axes.map((axis) => (
                <div key={axis.key} className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-secondary)]">{axis.label}</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {axis.valueA} / {axis.valueB}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
