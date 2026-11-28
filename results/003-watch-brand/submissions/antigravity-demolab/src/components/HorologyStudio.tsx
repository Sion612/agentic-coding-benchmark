import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCw } from 'lucide-react';
import {
  STUDIO_BASE_PRICE_CNY,
  STUDIO_CASES,
  STUDIO_DIALS,
  STUDIO_STRAPS,
  formatCny,
  type StudioCaseId,
  type StudioDialId,
  type StudioStrapId,
} from '../data/timepieces';
import { renderCaseback, renderTimepiece } from '../utils/watchRenderer';
import { tickEngine } from '../utils/tickSound';

interface HorologyStudioProps {
  onReserveCustom: (summary: string) => void;
}

export function HorologyStudio({ onReserveCustom }: HorologyStudioProps) {
  const [viewMode, setViewMode] = useState<'front' | 'back'>('front');
  const [nightMode, setNightMode] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [dialId, setDialId] = useState<StudioDialId>('glacier');
  const [caseId, setCaseId] = useState<StudioCaseId>('platinum');
  const [strapId, setStrapId] = useState<StudioStrapId>('midnight-alligator');

  const [powerReserve, setPowerReserve] = useState(54);
  const [timeOffsetMinutes, setTimeOffsetMinutes] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotorAngleRef = useRef(0.6);
  const rotorVelocityRef = useRef(0.0);
  const lightAngleRef = useRef(-Math.PI * 0.65);

  const selectedDial = useMemo(() => STUDIO_DIALS.find((d) => d.id === dialId)!, [dialId]);
  const selectedCase = useMemo(() => STUDIO_CASES.find((c) => c.id === caseId)!, [caseId]);
  const selectedStrap = useMemo(() => STUDIO_STRAPS.find((s) => s.id === strapId)!, [strapId]);

  const totalPrice =
    STUDIO_BASE_PRICE_CNY +
    selectedDial.priceDeltaCny +
    selectedCase.priceDeltaCny +
    selectedStrap.priceDeltaCny;

  useEffect(() => {
    if (soundEnabled && powerReserve > 0) {
      tickEngine.start();
    } else {
      tickEngine.stop();
    }
    return () => {
      tickEngine.stop();
    };
  }, [soundEnabled, powerReserve]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const renderFrame = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (rotorVelocityRef.current > 0.001) {
        rotorAngleRef.current += rotorVelocityRef.current;
        rotorVelocityRef.current *= 0.94;
      }

      const effectiveNowMs = Date.now() + timeOffsetMinutes * 60 * 1000;

      ctx.save();
      ctx.scale(dpr, dpr);

      if (viewMode === 'front') {
        renderTimepiece(ctx, rect.width, rect.height, {
          dialId,
          caseId,
          strapId,
          nightMode,
          nowMs: effectiveNowMs,
          powerReserveHours: powerReserve,
          lightAngle: lightAngleRef.current,
          scaleMultiplier: 1.18,
        });
      } else {
        renderCaseback(ctx, rect.width, rect.height, {
          caseId,
          strapId,
          nowMs: effectiveNowMs,
          powerReserveHours: powerReserve,
          rotorAngle: rotorAngleRef.current,
          nightMode,
          lightAngle: lightAngleRef.current,
        });
      }

      ctx.restore();
    };

    if (prefersReducedMotion) {
      renderFrame();
    } else {
      const loop = () => {
        renderFrame();
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    const onResize = () => renderFrame();
    window.addEventListener('resize', onResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [viewMode, dialId, caseId, strapId, nightMode, powerReserve, timeOffsetMinutes]);

  const handleWindCrown = () => {
    setPowerReserve((prev) => Math.min(72, prev + 18));
    rotorVelocityRef.current = 0.24;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    lightAngleRef.current = Math.atan2(ny, nx);
  };

  const formattedOffsetLabel =
    timeOffsetMinutes === 0
      ? '同步本地实时时间'
      : `调校偏移 ${timeOffsetMinutes > 0 ? '+' : ''}${(timeOffsetMinutes / 60).toFixed(1)} 小时`;

  const customSpecSummary = `工坊定制款 (${selectedCase.label} / ${selectedDial.label} / ${selectedStrap.label})`;

  return (
    <section id="studio" className={`studio-section ${nightMode ? 'is-night' : ''}`}>
      <div className="container">
        <div className="section-header-row">
          <h2>实时运转的机械腕表工坊</h2>
          <p className="body-copy section-subcopy">
            自由组合表壳材质、盘面工艺与表带，翻转蓝宝石底盖或切换夜光模式，并亲手为发条上链。
          </p>
        </div>

        <div className="studio-grid">
          <div className="studio-stage" onPointerMove={handlePointerMove}>
            <canvas
              ref={canvasRef}
              className="studio-canvas"
              role="img"
              aria-label={`实时机械腕表渲染预览：${selectedCase.label}表壳搭配${selectedDial.label}表盘与${selectedStrap.label}`}
            />
          </div>

          <div className="studio-controls">
            <div className="studio-top-toggles">
              <div className="segmented-group" role="tablist" aria-label="腕表视角切换">
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'front'}
                  className="segmented-option"
                  onClick={() => setViewMode('front')}
                >
                  表盘正面
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'back'}
                  className="segmented-option"
                  onClick={() => setViewMode('back')}
                >
                  背透机芯
                </button>
              </div>

              <div className="segmented-group" role="tablist" aria-label="光线环境切换">
                <button
                  type="button"
                  role="tab"
                  aria-selected={!nightMode}
                  className="segmented-option"
                  onClick={() => setNightMode(false)}
                >
                  日间光影
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={nightMode}
                  className="segmented-option"
                  onClick={() => setNightMode(true)}
                >
                  夜光显时
                </button>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                className="switch-control"
                onClick={() => setSoundEnabled((prev) => !prev)}
              >
                {soundEnabled ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
                <span>机芯振频声效</span>
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-thumb" />
                </span>
              </button>
            </div>

            <div className="control-block">
              <div className="control-header">
                <h3>表盘工艺</h3>
                <span className="control-meta">{selectedDial.detail}</span>
              </div>
              <div className="swatch-grid" role="radiogroup" aria-label="选择表盘工艺">
                {STUDIO_DIALS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={dialId === item.id}
                    className="swatch-radio"
                    onClick={() => setDialId(item.id)}
                  >
                    <span className="swatch-dot" style={{ backgroundColor: item.swatchHex }} aria-hidden="true" />
                    <span>
                      <span className="swatch-label">{item.label}</span>
                      <span className="control-meta tabular">
                        {item.priceDeltaCny === 0 ? '基准配置' : `+${formatCny(item.priceDeltaCny)}`}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-block">
              <div className="control-header">
                <h3>表壳材质</h3>
                <span className="control-meta">{selectedCase.detail}</span>
              </div>
              <div className="swatch-grid three-col" role="radiogroup" aria-label="选择表壳材质">
                {STUDIO_CASES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={caseId === item.id}
                    className="swatch-radio"
                    onClick={() => setCaseId(item.id)}
                  >
                    <span className="swatch-dot" style={{ backgroundColor: item.swatchHex }} aria-hidden="true" />
                    <span>
                      <span className="swatch-label">{item.label}</span>
                      <span className="control-meta tabular">
                        {item.priceDeltaCny === 0 ? '基准' : `+${formatCny(item.priceDeltaCny)}`}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-block">
              <div className="control-header">
                <h3>表带搭配</h3>
                <span className="control-meta">{selectedStrap.detail}</span>
              </div>
              <div className="swatch-grid three-col" role="radiogroup" aria-label="选择表带搭配">
                {STUDIO_STRAPS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={strapId === item.id}
                    className="swatch-radio"
                    onClick={() => setStrapId(item.id)}
                  >
                    <span className="swatch-dot" style={{ backgroundColor: item.swatchHex }} aria-hidden="true" />
                    <span>
                      <span className="swatch-label">{item.label}</span>
                      <span className="control-meta tabular">
                        {item.priceDeltaCny === 0
                          ? '包含'
                          : item.priceDeltaCny > 0
                            ? `+${formatCny(item.priceDeltaCny)}`
                            : formatCny(item.priceDeltaCny)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-block">
              <div className="regulation-row">
                <div>
                  <h3>手动上链与时间调校</h3>
                  <span className="control-meta tabular">
                    当前动力储存 {powerReserve} / 72 小时{powerReserve === 0 ? ' (机芯已静止)' : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <button type="button" className="wind-trigger" onClick={handleWindCrown}>
                    <RotateCw size={15} aria-hidden="true" />
                    <span>手动上链 (+18h)</span>
                  </button>
                  {powerReserve > 0 && (
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => setPowerReserve(0)}
                    >
                      释放发条
                    </button>
                  )}
                </div>
              </div>

              <div className="reserve-bar-track" aria-hidden="true">
                <div
                  className="reserve-bar-fill"
                  style={{ width: `${(powerReserve / 72) * 100}%` }}
                />
              </div>

              <div className="regulation-row">
                <label htmlFor="studio-time-offset" className="control-meta tabular">
                  {formattedOffsetLabel}
                </label>
                {timeOffsetMinutes !== 0 && (
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => setTimeOffsetMinutes(0)}
                  >
                    恢复实时走时
                  </button>
                )}
              </div>
              <input
                id="studio-time-offset"
                type="range"
                min={-720}
                max={720}
                step={15}
                value={timeOffsetMinutes}
                onChange={(e) => setTimeOffsetMinutes(Number(e.target.value))}
                className="range-input"
              />
            </div>

            <div className="studio-summary-footer">
              <div>
                <span className="control-meta tabular">40.5 mm 表径 · Calibre R-01 飞行陀飞轮机芯</span>
                <div className="studio-price tabular">{formatCny(totalPrice)}</div>
              </div>
              <button
                type="button"
                className={`btn-primary ${nightMode ? 'btn-primary-on-dark' : 'btn-primary-on-light'}`}
                onClick={() => onReserveCustom(customSpecSummary)}
              >
                预约定制此配置
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
