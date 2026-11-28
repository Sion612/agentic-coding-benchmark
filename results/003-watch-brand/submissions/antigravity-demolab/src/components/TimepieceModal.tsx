import { useEffect, useRef, useState } from 'react';
import { X, Search } from 'lucide-react';
import { formatCny, type Timepiece } from '../data/timepieces';
import { renderTimepiece } from '../utils/watchRenderer';

interface TimepieceModalProps {
  watch: Timepiece;
  onClose: () => void;
  onBookWatch: (watchName: string) => void;
}

export function TimepieceModal({ watch, onClose, onBookWatch }: TimepieceModalProps) {
  const [wristCm, setWristCm] = useState(17.0);
  const [loupeEnabled, setLoupeEnabled] = useState(false);
  const [pointerNorm, setPointerNorm] = useState<{ x: number; y: number } | null>(null);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const drawStageAndLoupe = () => {
      const nowMs = Date.now();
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
        backgroundColor: '#E8EDF3',
        scaleMultiplier: 1.24,
      });
      ctx.restore();

      const activeNorm = pointerNorm ?? (loupeEnabled ? { x: 0.5, y: 0.56 } : null);
      const loupe = loupeCanvasRef.current;
      if (loupe && activeNorm) {
        const lSize = 170;
        const lw = Math.round(lSize * dpr);
        if (loupe.width !== lw || loupe.height !== lw) {
          loupe.width = lw;
          loupe.height = lw;
        }
        const lctx = loupe.getContext('2d');
        if (lctx) {
          const zoom = 2.5;
          lctx.save();
          lctx.scale(dpr, dpr);
          lctx.clearRect(0, 0, lSize, lSize);
          // Translate so that (activeNorm.x * rect.width, activeNorm.y * rect.height) sits at center of loupe
          lctx.translate(
            lSize * 0.5 - activeNorm.x * rect.width * zoom,
            lSize * 0.5 - activeNorm.y * rect.height * zoom
          );
          lctx.scale(zoom, zoom);
          renderTimepiece(lctx, rect.width, rect.height, {
            preset: watch.id,
            nowMs,
            powerReserveHours: watch.powerReserveHours,
            backgroundColor: '#E8EDF3',
            scaleMultiplier: 1.24,
          });
          lctx.restore();
        }
      }
    };

    if (prefersReducedMotion) {
      drawStageAndLoupe();
    } else {
      const loop = () => {
        drawStageAndLoupe();
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [watch, pointerNorm, loupeEnabled]);

  const activeLoupePoint = pointerNorm ?? (loupeEnabled ? { x: 0.5, y: 0.56 } : null);

  // Realistic wrist top-surface flat width approximation (mm)
  const wristWidthMm = wristCm * 3.18;
  const lugSpanRatio = watch.lugToLugMm / wristWidthMm;
  let fitLabel = '均衡建筑比例，表耳自然落于腕骨内侧';
  if (lugSpanRatio < 0.78) {
    fitLabel = '从容正装比例，表盘四周留白充裕';
  } else if (lugSpanRatio > 0.93) {
    fitLabel = '醒目贴合比例，建议沙龙实地试戴表耳弧度';
  }

  // SVG proportional calculation (240x120 viewBox, scale: 3.2px per mm)
  const mmToPx = 3.2;
  const wristPxH = wristWidthMm * mmToPx;
  const casePxR = (watch.diameterMm / 2) * mmToPx;
  const lugPxSpan = watch.lugToLugMm * mmToPx;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-watch-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <button type="button" className="modal-close-btn" aria-label="关闭弹窗" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="modal-two-col">
          <div>
            <div
              className="loupe-stage"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setPointerNorm({
                  x: (e.clientX - rect.left) / rect.width,
                  y: (e.clientY - rect.top) / rect.height,
                });
              }}
              onPointerLeave={() => setPointerNorm(null)}
            >
              <canvas
                ref={stageCanvasRef}
                style={{ width: '100%', height: '100%' }}
                aria-label={`${watch.name} 高清表盘检视`}
              />
              {activeLoupePoint && (
                <div
                  className="loupe-lens"
                  style={{
                    left: `${activeLoupePoint.x * 100}%`,
                    top: `${activeLoupePoint.y * 100}%`,
                  }}
                >
                  <canvas ref={loupeCanvasRef} style={{ width: '100%', height: '100%' }} />
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '0.85rem',
                gap: '0.75rem',
              }}
            >
              <span className="text-sm section-subcopy">移动指针以 2.5 倍光学放大镜检视表盘细节</span>
              <button
                type="button"
                role="switch"
                aria-checked={loupeEnabled}
                className="switch-control"
                onClick={() => setLoupeEnabled((prev) => !prev)}
              >
                <Search size={14} aria-hidden="true" />
                <span>锁定放大镜</span>
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-thumb" />
                </span>
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <p className="text-sm section-subcopy">
                {watch.collection} · {watch.englishName}
              </p>
              <h2 id="modal-watch-title" style={{ marginTop: '0.25rem' }}>
                {watch.name}
              </h2>
            </div>

            <p className="body-copy section-subcopy">{watch.summary}</p>

            <div className="wrist-visualizer">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h3>腕围佩戴比例模拟</h3>
                <span className="text-sm tabular">腕围 {wristCm.toFixed(1)} cm</span>
              </div>

              <svg
                viewBox="0 0 280 124"
                width="100%"
                height="124"
                role="img"
                aria-label={`${wristCm.toFixed(1)} 厘米腕围与 ${watch.diameterMm} 毫米表径比例示意图`}
              >
                {/* Wrist silhouette */}
                <rect
                  x="12"
                  y={62 - wristPxH / 2}
                  width="256"
                  height={wristPxH}
                  rx="14"
                  fill="#DDE4EE"
                  stroke="#94A3B8"
                  strokeWidth="1"
                />
                {/* Strap */}
                <rect
                  x="12"
                  y={62 - casePxR * 0.48}
                  width="256"
                  height={casePxR * 0.96}
                  fill="#1C2E4A"
                  opacity="0.88"
                />
                {/* Lug-to-lug span guide */}
                <rect
                  x={140 - lugPxSpan / 2}
                  y={62 - casePxR * 0.65}
                  width={lugPxSpan}
                  height={casePxR * 1.3}
                  rx="6"
                  fill="#A5B1C2"
                />
                {/* Watch Case */}
                <circle
                  cx="140"
                  cy="62"
                  r={casePxR}
                  fill="#F8FAFC"
                  stroke="#475569"
                  strokeWidth="1.5"
                />
                <circle cx="140" cy="62" r={casePxR * 0.84} fill="#1B4B8A" opacity="0.16" />
              </svg>

              <input
                type="range"
                min={15}
                max={20}
                step={0.5}
                value={wristCm}
                onChange={(e) => setWristCm(Number(e.target.value))}
                className="range-input"
                aria-label="调整腕围尺寸"
              />
              <p className="text-sm section-subcopy tabular">
                表耳总长 {watch.lugToLugMm} mm · 占腕面宽度 {Math.round(lugSpanRatio * 100)}% ({fitLabel})
              </p>
            </div>

            <div className="spec-table">
              <div className="spec-row">
                <span className="text-sm section-subcopy">自产机芯</span>
                <span className="text-sm">{watch.caliber}</span>
              </div>
              <div className="spec-row">
                <span className="text-sm section-subcopy">表壳尺寸</span>
                <span className="text-sm tabular">
                  直径 {watch.diameterMm} mm · 厚度 {watch.thicknessMm} mm
                </span>
              </div>
              <div className="spec-row">
                <span className="text-sm section-subcopy">表壳材质</span>
                <span className="text-sm">{watch.caseMaterial}</span>
              </div>
              <div className="spec-row">
                <span className="text-sm section-subcopy">振频与储能</span>
                <span className="text-sm tabular">
                  {watch.frequencyVph.toLocaleString('zh-CN')} vph · {watch.powerReserveHours} 小时
                </span>
              </div>
              <div className="spec-row">
                <span className="text-sm section-subcopy">防水深度</span>
                <span className="text-sm tabular">{watch.waterResistance}</span>
              </div>
              <div className="spec-row">
                <span className="text-sm section-subcopy">参考公价</span>
                <span className="text-sm tabular" style={{ fontWeight: 600 }}>
                  {formatCny(watch.priceCny)}
                </span>
              </div>
            </div>

            <div>
              <button
                type="button"
                className="btn-primary btn-primary-on-light"
                onClick={() => onBookWatch(`${watch.name} (${watch.caliber})`)}
              >
                预约沙龙鉴赏此表款
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
