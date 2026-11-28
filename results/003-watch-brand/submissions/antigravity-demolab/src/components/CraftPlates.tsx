import { useEffect, useRef } from 'react';

interface CraftPlateProps {
  kind: 'anglage' | 'guilloche' | 'enamel';
}

export function CraftPlate({ kind }: CraftPlateProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerXRef = useRef(0.35);
  const redrawRef = useRef<(() => void) | null>(null);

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

      const width = rect.width;
      const height = rect.height;
      const lightShift = pointerXRef.current;

      if (kind === 'anglage') {
        // Macro view of hand-beveled rhodium bridge corner + black-polished steel screw
        ctx.fillStyle = '#09111E';
        ctx.fillRect(0, 0, width, height);

        // Perlage background lower plate
        for (let y = 0; y < height + 40; y += 26) {
          for (let x = 0; x < width + 40; x += 26) {
            ctx.strokeStyle = 'rgba(180, 200, 224, 0.08)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, 16, 0, Math.PI * 2);
            ctx.stroke();
          }
        }

        // Curved rhodium bridge with wide gleaming 45-degree specular bevel
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(width * 0.14, height * 0.88);
        ctx.quadraticCurveTo(width * 0.45, height * 0.14, width * 0.92, height * 0.24);
        ctx.lineTo(width * 0.92, height * 0.94);
        ctx.closePath();

        const bridgeGrad = ctx.createLinearGradient(0, 0, width, height);
        bridgeGrad.addColorStop(0, '#D4DCE7');
        bridgeGrad.addColorStop(0.5, '#96A3B5');
        bridgeGrad.addColorStop(1, '#586477');
        ctx.fillStyle = bridgeGrad;
        ctx.fill();

        // Bevel outer glow along bridge arc
        const bevelGrad = ctx.createLinearGradient(
          width * (lightShift - 0.3),
          0,
          width * (lightShift + 0.3),
          height
        );
        bevelGrad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
        bevelGrad.addColorStop(0.5, '#FFFFFF');
        bevelGrad.addColorStop(1, 'rgba(150, 185, 235, 0.35)');
        ctx.strokeStyle = bevelGrad;
        ctx.lineWidth = 7;
        ctx.stroke();

        // Cotes de Geneve parallel stripes clipped to bridge
        ctx.clip();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 14;
        for (let x = 0; x < width; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + 40, height);
          ctx.stroke();
        }
        ctx.restore();

        // Black-polished screw + jewel chaton
        const sx = width * 0.62;
        const sy = height * 0.54;
        ctx.fillStyle = '#05090F';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.min(width, height) * 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#DCE5F2';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.strokeStyle = '#6BA4EB';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 22, sy - 6);
        ctx.lineTo(sx + 22, sy + 6);
        ctx.stroke();
      } else if (kind === 'guilloche') {
        // Close-up rose-engine glacier blue radial flinque guilloche engraving
        const grad = ctx.createRadialGradient(
          width * lightShift,
          height * 0.4,
          10,
          width * 0.5,
          height * 0.5,
          width * 0.75
        );
        grad.addColorStop(0, '#9EC3E6');
        grad.addColorStop(0.55, '#5982AC');
        grad.addColorStop(1, '#1A3454');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        const cx = width * 0.5;
        const cy = height * 0.5;
        const phase = prefersReducedMotion ? 0 : (nowMs / 1000) * 0.35;

        for (let r = 18; r < width * 0.72; r += 13) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          const steps = 160;
          for (let i = 0; i <= steps; i += 1) {
            const a = (i / steps) * Math.PI * 2;
            const wave = Math.sin(a * 32 + r * 0.08 + phase * 0.4) * 4.5;
            const px = cx + Math.cos(a) * (r + wave);
            const py = cy + Math.sin(a) * (r + wave);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }

        // Rose-engine diamond burin point silhouette
        ctx.strokeStyle = '#F4F7FB';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(width * 0.85, height * 0.12);
        ctx.lineTo(cx + 38, cy - 12);
        ctx.stroke();
        ctx.fillStyle = '#F4F7FB';
        ctx.beginPath();
        ctx.arc(cx + 38, cy - 12, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Grand Feu deep midnight vitreous enamel study with kiln sheen
        const grad = ctx.createRadialGradient(
          width * lightShift,
          height * 0.38,
          12,
          width * 0.5,
          height * 0.5,
          width * 0.75
        );
        grad.addColorStop(0, '#224C84');
        grad.addColorStop(0.45, '#0F2445');
        grad.addColorStop(1, '#050C18');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Curved dial blank rim & applied platinum indices
        const cx = width * 0.5;
        const cy = height * 0.52;
        const r = Math.min(width, height) * 0.42;

        ctx.strokeStyle = '#CFD8E4';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Subtle enamel meniscus reflection
        ctx.strokeStyle = 'rgba(155, 200, 250, 0.25)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.96, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.stroke();

        // Faceted baton markers
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(a);
          ctx.fillStyle = '#E8EEF5';
          ctx.fillRect(r * 0.7, -1.8, r * 0.16, 3.6);
          ctx.restore();
        }
      }

      ctx.restore();
    };

    redrawRef.current = () => draw(Date.now());

    if (kind === 'guilloche' && !prefersReducedMotion) {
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
      redrawRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [kind]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerXRef.current = Math.min(0.9, Math.max(0.1, (e.clientX - rect.left) / rect.width));
    if (kind !== 'guilloche') {
      redrawRef.current?.();
    }
  };

  return (
    <div className="craft-media" onPointerMove={handlePointerMove}>
      <canvas ref={canvasRef} className="craft-canvas" aria-hidden="true" />
    </div>
  );
}
