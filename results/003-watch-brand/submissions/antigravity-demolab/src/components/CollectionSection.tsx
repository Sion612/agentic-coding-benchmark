import { useEffect, useMemo, useRef, useState } from 'react';
import {
  TIMEPIECES,
  formatCny,
  type Timepiece,
  type WatchCategory,
} from '../data/timepieces';
import { renderTimepiece } from '../utils/watchRenderer';

const CATEGORIES: WatchCategory[] = ['全部系列', '复杂功能', '正装超薄', '运动计时'];

interface WatchPortraitCanvasProps {
  watch: Timepiece;
  animateAlways?: boolean;
  isHovered?: boolean;
}

function WatchPortraitCanvas({ watch, animateAlways = false, isHovered = false }: WatchPortraitCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const draw = (nowMs: number) => {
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
      renderTimepiece(ctx, rect.width, rect.height, {
        preset: watch.id,
        nowMs,
        powerReserveHours: watch.powerReserveHours,
        backgroundColor: '#EEF2F7',
        scaleMultiplier: 1.24,
      });
      ctx.restore();
    };

    if ((animateAlways || isHovered) && !prefersReducedMotion) {
      const loop = () => {
        draw(Date.now());
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    } else {
      draw(Date.now());
    }

    const onResize = () => draw(Date.now());
    window.addEventListener('resize', onResize);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [watch, animateAlways, isHovered]);

  return (
    <canvas
      ref={canvasRef}
      className="watch-portrait-canvas"
      role="img"
      aria-label={`${watch.name} ${watch.englishName} 腕表正面展示`}
    />
  );
}

interface CollectionSectionProps {
  onInspectWatch: (watch: Timepiece) => void;
  compareIds: string[];
  onToggleCompare: (watchId: string) => void;
}

export function CollectionSection({
  onInspectWatch,
  compareIds,
  onToggleCompare,
}: CollectionSectionProps) {
  const [activeCategory, setActiveCategory] = useState<WatchCategory>('全部系列');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filteredWatches = useMemo(() => {
    if (activeCategory === '全部系列') return TIMEPIECES;
    return TIMEPIECES.filter((item) => item.collection === activeCategory);
  }, [activeCategory]);

  const [leadWatch, ...gridWatches] = filteredWatches;

  return (
    <section id="collections" className="collection-section">
      <div className="container">
        <div className="section-header-row">
          <h2>专为藏家打造的机械系列</h2>

          <div className="segmented-group" role="tablist" aria-label="腕表系列筛选">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={activeCategory === category}
                className="segmented-option"
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {leadWatch && (
          <div className="featured-watch-row">
            <div
              className="watch-portrait-frame"
              onClick={() => onInspectWatch(leadWatch)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onInspectWatch(leadWatch);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`查看 ${leadWatch.name} 详情与佩戴比例`}
            >
              <WatchPortraitCanvas watch={leadWatch} animateAlways />
            </div>

            <div className="featured-watch-info">
              <p className="watch-meta-line">
                {leadWatch.collection} · {leadWatch.englishName}
              </p>
              <h3>{leadWatch.name}</h3>
              <p className="body-copy">{leadWatch.benefitHeadline}</p>
              <p className="body-copy section-subcopy">{leadWatch.summary}</p>

              <div className="watch-spec-strip">
                <div>
                  <span className="spec-cell-label">表壳直径</span>
                  <span className="spec-cell-value tabular">{leadWatch.diameterMm} mm</span>
                </div>
                <div>
                  <span className="spec-cell-label">自产机芯</span>
                  <span className="spec-cell-value">{leadWatch.caliber}</span>
                </div>
                <div>
                  <span className="spec-cell-label">参考公价</span>
                  <span className="spec-cell-value tabular">{formatCny(leadWatch.priceCny)}</span>
                </div>
              </div>

              <div className="watch-actions-row">
                <button
                  type="button"
                  className="btn-primary btn-primary-on-light"
                  onClick={() => onInspectWatch(leadWatch)}
                >
                  放大镜检视与试戴比例
                </button>

                <label className="compare-checkbox">
                  <input
                    type="checkbox"
                    checked={compareIds.includes(leadWatch.id)}
                    onChange={() => onToggleCompare(leadWatch.id)}
                    disabled={!compareIds.includes(leadWatch.id) && compareIds.length >= 2}
                  />
                  <span>加入规格对比</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {gridWatches.length > 0 && (
          <div className="gallery-grid">
            {gridWatches.map((watch) => (
              <article
                key={watch.id}
                className="gallery-item"
                onMouseEnter={() => setHoveredId(watch.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div
                  className="watch-portrait-frame"
                  onClick={() => onInspectWatch(watch)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onInspectWatch(watch);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`放大检视 ${watch.name}`}
                >
                  <WatchPortraitCanvas watch={watch} isHovered={hoveredId === watch.id} />
                </div>

                <div className="gallery-item-head">
                  <button
                    type="button"
                    className="gallery-item-title-btn"
                    onClick={() => onInspectWatch(watch)}
                  >
                    <h3>{watch.name}</h3>
                  </button>
                  <span className="text-sm tabular">{formatCny(watch.priceCny)}</span>
                </div>

                <p className="text-sm section-subcopy">
                  {watch.caseMaterial} · {watch.diameterMm} mm · {watch.caliber}
                </p>

                <p className="body-copy section-subcopy">{watch.benefitHeadline}</p>

                <div className="watch-actions-row">
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => onInspectWatch(watch)}
                  >
                    检视详情
                  </button>
                  <label className="compare-checkbox">
                    <input
                      type="checkbox"
                      checked={compareIds.includes(watch.id)}
                      onChange={() => onToggleCompare(watch.id)}
                      disabled={!compareIds.includes(watch.id) && compareIds.length >= 2}
                    />
                    <span>对比</span>
                  </label>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
