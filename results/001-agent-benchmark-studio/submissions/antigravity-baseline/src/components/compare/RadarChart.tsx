import { useState } from 'react';
import { getAgentTheme } from '../../lib/agentTheme';
import type { RadarAxisPoint } from '../../lib/analytics';

interface RadarChartProps {
  axes: RadarAxisPoint[];
  agentA: string;
  agentB: string;
}

export function RadarChart({ axes, agentA, agentB }: RadarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const themeA = getAgentTheme(agentA);
  const themeB = getAgentTheme(agentB);

  const cx = 170;
  const cy = 148;
  const radius = 92;
  const levels = [25, 50, 75, 100];

  const pointFor = (idx: number, value: number) => {
    const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / axes.length;
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const labelPointFor = (idx: number) => {
    const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / axes.length;
    const r = radius + 24;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const polygonPoints = (scores: number[]) =>
    scores
      .map((score, i) => {
        const pt = pointFor(i, score);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  const hovered = hoveredIdx !== null ? axes[hoveredIdx] : null;

  return (
    <div className="studio-card flex flex-col justify-between rounded-xl p-4 sm:p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#141619]">
              五维能力雷达对比
            </h3>
            <p className="text-xs text-[#525866]">
              各项指标均已归一化至 0–100 刻度（外圈越接近 100 表现越强）
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#141619]">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: themeA.accent }}
              />
              {agentA}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#141619]">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: themeB.accent }}
              />
              {agentB}
            </span>
          </div>
        </div>

        <div className="mt-2 flex justify-center">
          <svg
            viewBox="0 0 340 296"
            className="w-full max-w-[360px] select-none"
            role="img"
            aria-label={`${agentA} 与 ${agentB} 五维能力雷达图`}
          >
            {/* Grid Pentagons */}
            {levels.map((lvl) => (
              <polygon
                key={lvl}
                points={polygonPoints(axes.map(() => lvl))}
                fill="none"
                stroke="#E4E4DF"
                strokeWidth={lvl === 100 ? '1.25' : '0.85'}
              />
            ))}

            {/* Axis Spokes */}
            {axes.map((axis, i) => {
              const outer = pointFor(i, 100);
              const lbl = labelPointFor(i);
              const isRight = lbl.x > cx + 10;
              const isLeft = lbl.x < cx - 10;
              const textAnchor = isRight ? 'start' : isLeft ? 'end' : 'middle';

              return (
                <g key={axis.key}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="#E4E4DF"
                    strokeWidth="1"
                  />
                  <text
                    x={lbl.x}
                    y={lbl.y + 4}
                    textAnchor={textAnchor}
                    className="fill-[#3D434E] text-[11px] font-medium"
                  >
                    {axis.label}
                  </text>
                </g>
              );
            })}

            {/* Scale Labels along Top Axis */}
            {[50, 100].map((lvl) => (
              <text
                key={lvl}
                x={cx + 4}
                y={cy - (lvl / 100) * radius + 3}
                className="fill-[#848C9A] font-mono text-[9px] tabular-nums"
              >
                {lvl}
              </text>
            ))}

            {/* Agent B Polygon */}
            <polygon
              points={polygonPoints(axes.map((a) => a.scoreB))}
              fill={themeB.accent}
              fillOpacity="0.16"
              stroke={themeB.accent}
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Agent A Polygon */}
            <polygon
              points={polygonPoints(axes.map((a) => a.scoreA))}
              fill={themeA.accent}
              fillOpacity="0.18"
              stroke={themeA.accent}
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Interactive Vertices */}
            {axes.map((axis, i) => {
              const ptA = pointFor(i, axis.scoreA);
              const ptB = pointFor(i, axis.scoreB);
              const active = hoveredIdx === i;

              return (
                <g
                  key={axis.key}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={ptB.x}
                    cy={ptB.y}
                    r={active ? 5 : 3.5}
                    fill={themeB.accent}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={ptA.x}
                    cy={ptA.y}
                    r={active ? 5 : 3.5}
                    fill={themeA.accent}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  {/* Invisible wider hit target */}
                  <circle
                    cx={(ptA.x + ptB.x) / 2}
                    cy={(ptA.y + ptB.y) / 2}
                    r="16"
                    fill="transparent"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Live Readout Bar */}
      <div className="mt-2 rounded-lg border border-[#E4E4DF] bg-[#F8F8F5] px-3 py-2 text-xs tabular-nums">
        {hovered ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#141619]">
              {hovered.label}
            </span>
            <div className="flex items-center gap-3">
              <span style={{ color: themeA.text }} className="font-medium">
                {agentA}: {hovered.rawA} ({hovered.scoreA})
              </span>
              <span className="text-[#D2D3CC]">|</span>
              <span style={{ color: themeB.text }} className="font-medium">
                {agentB}: {hovered.rawB} ({hovered.scoreB})
              </span>
            </div>
          </div>
        ) : (
          <div className="text-[#848C9A]">
            悬停雷达图顶点可查看各维度的原始均值与归一化得分
          </div>
        )}
      </div>
    </div>
  );
}
