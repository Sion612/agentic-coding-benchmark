import { useEffect, useRef } from 'react';
import { ArrowDownRight } from 'lucide-react';
import { renderTimepiece } from '../utils/watchRenderer';

export function HeroSection() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightAngleRef = useRef(-Math.PI * 0.65);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const drawFrame = (nowMs: number) => {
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

      ctx.save();
      ctx.scale(dpr, dpr);

      const isMobile = rect.width < 768;
      // Clean midnight background with subtle architectural radial halo behind the timepiece
      ctx.fillStyle = '#070E1A';
      ctx.fillRect(0, 0, rect.width, rect.height);

      const watchCenterX = isMobile ? rect.width * 0.5 : rect.width * 0.725;
      const watchCenterY = isMobile ? rect.height * 0.33 : rect.height * 0.54;

      const halo = ctx.createRadialGradient(
        watchCenterX,
        watchCenterY,
        20,
        watchCenterX,
        watchCenterY,
        Math.min(rect.width, rect.height) * 0.62
      );
      halo.addColorStop(0, 'rgba(30, 62, 108, 0.38)');
      halo.addColorStop(0.55, 'rgba(14, 24, 42, 0.18)');
      halo.addColorStop(1, 'rgba(7, 14, 26, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Render timepiece positioned cleanly away from lower-left hero copy and top nav
      ctx.save();
      const offsetX = watchCenterX - rect.width * 0.5;
      const offsetY = watchCenterY - rect.height * 0.5;
      ctx.translate(offsetX, offsetY);
      renderTimepiece(ctx, rect.width, rect.height, {
        preset: 'glacier-tourbillon',
        nowMs,
        powerReserveHours: 72,
        showShadow: false,
        scaleMultiplier: isMobile ? 1.06 : 1.24,
        lightAngle: lightAngleRef.current,
      });
      ctx.restore();

      ctx.restore();
    };

    if (prefersReducedMotion) {
      drawFrame(Date.now());
    } else {
      const loop = () => {
        drawFrame(Date.now());
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    const onResize = () => drawFrame(Date.now());
    window.addEventListener('resize', onResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    lightAngleRef.current = Math.atan2(ny, nx);
  };

  return (
    <section id="top" className="hero-section" onPointerMove={handlePointerMove}>
      <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
      <div className="hero-scrim" aria-hidden="true" />

      <div className="container hero-content">
        <div className="hero-text-block">
          <h1>日内瓦独立手工制表</h1>
          <p className="body-copy hero-support">
            自产飞行陀飞轮机芯与火焰烧蓝钢指针，在日内瓦工坊逐枚装配调校。
          </p>
          <a href="#collections" className="btn-primary btn-primary-on-dark">
            <span>探索腕表系列</span>
            <ArrowDownRight size={18} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
