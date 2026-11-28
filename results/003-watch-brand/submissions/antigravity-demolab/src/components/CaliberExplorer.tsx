import { useEffect, useRef, useState } from 'react';
import { CALIBER_HOTSPOTS } from '../data/timepieces';
import { renderCaliberMacro } from '../utils/caliberRenderer';

export function CaliberExplorer() {
  const [activeId, setActiveId] = useState(CALIBER_HOTSPOTS[0].id);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeIndex = CALIBER_HOTSPOTS.findIndex((h) => h.id === activeId);
  const activeHotspot = CALIBER_HOTSPOTS[activeIndex] ?? CALIBER_HOTSPOTS[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      renderCaliberMacro(ctx, rect.width, rect.height, {
        nowMs: Date.now(),
        activeHotspotId: activeId,
        reducedMotion: prefersReducedMotion,
      });
      ctx.restore();
    };

    if (prefersReducedMotion) {
      draw();
    } else {
      const loop = () => {
        draw();
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [activeId]);

  const stepHotspot = (delta: number) => {
    const nextIdx = (activeIndex + delta + CALIBER_HOTSPOTS.length) % CALIBER_HOTSPOTS.length;
    setActiveId(CALIBER_HOTSPOTS[nextIdx].id);
  };

  return (
    <section id="caliber" className="midnight-section">
      <div className="container">
        <div className="section-header-row">
          <h2>穿透蓝宝石底盖的机械构造</h2>
          <p className="body-copy section-subcopy">
            点击机芯构造上的定位节点，了解自产 Calibre R-01 手动上链飞行陀飞轮机芯的机械逻辑。
          </p>
        </div>

        <div className="caliber-layout">
          <div className="caliber-stage">
            <canvas
              ref={canvasRef}
              className="caliber-canvas"
              role="img"
              aria-label="Calibre R-01 机芯背透构造图"
            />
            <div role="radiogroup" aria-label="机芯构造交互定位点">
              {CALIBER_HOTSPOTS.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  role="radio"
                  aria-checked={activeId === spot.id}
                  aria-label={spot.name}
                  className="hotspot-pin"
                  style={{
                    left: `${spot.x * 100}%`,
                    top: `${spot.y * 100}%`,
                  }}
                  onClick={() => setActiveId(spot.id)}
                />
              ))}
            </div>
          </div>

          <div className="caliber-dossier">
            <div className="hotspot-list" role="tablist" aria-label="机芯部件目录">
              {CALIBER_HOTSPOTS.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  role="tab"
                  aria-selected={activeId === spot.id}
                  className="hotspot-tab"
                  onClick={() => setActiveId(spot.id)}
                >
                  {spot.name}
                </button>
              ))}
            </div>

            <div>
              <h3>{activeHotspot.title}</h3>
              <p className="body-copy section-subcopy" style={{ marginTop: '0.75rem' }}>
                {activeHotspot.summary}
              </p>
            </div>

            <div className="caliber-metrics">
              {activeHotspot.metrics.map((metric) => (
                <div key={metric.label} className="caliber-metric-row">
                  <span className="text-sm section-subcopy">{metric.label}</span>
                  <span className="text-sm tabular">{metric.value}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="text-action"
                style={{ color: 'var(--accent-on-dark)' }}
                onClick={() => stepHotspot(-1)}
              >
                上一构造部位
              </button>
              <button
                type="button"
                className="text-action"
                style={{ color: 'var(--accent-on-dark)' }}
                onClick={() => stepHotspot(1)}
              >
                下一构造部位
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
