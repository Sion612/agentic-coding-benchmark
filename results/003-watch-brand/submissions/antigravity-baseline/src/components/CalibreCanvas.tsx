import { useEffect, useRef } from 'react';
import type { CalibreHotspot } from '../types/horology';
import { CALIBRE_HOTSPOTS } from '../data/calibre';

interface CalibreCanvasProps {
  explodePct: number; // 0..100
  frequencyHz: number;
  powerReserveHours: number;
  isChiming: boolean;
  windPulse: number;
  activeHotspotId: string;
  onSelectHotspot: (hotspot: CalibreHotspot) => void;
}

function drawGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  teeth: number,
  rotation: number,
  strokeColor: string,
  fillColor: string,
  spokes = 5
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  const innerR = outerR * 0.86;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.25) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.55) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.8) / teeth) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Inner spoked cutout ring
  const rimInner = innerR * 0.78;
  const hubR = outerR * 0.22;
  ctx.beginPath();
  ctx.arc(0, 0, rimInner, 0, Math.PI * 2);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Spokes
  for (let s = 0; s < spokes; s++) {
    const ang = (s / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * hubR, Math.sin(ang) * hubR);
    ctx.lineTo(Math.cos(ang) * rimInner, Math.sin(ang) * rimInner);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Center ruby bearing
  ctx.beginPath();
  ctx.arc(0, 0, hubR * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = '#9E2A3B';
  ctx.fill();
  ctx.strokeStyle = '#DFC295';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

export function CalibreCanvas({
  explodePct,
  frequencyHz,
  powerReserveHours,
  isChiming,
  windPulse,
  activeHotspotId,
  onSelectHotspot,
}: CalibreCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    explodePct,
    frequencyHz,
    powerReserveHours,
    isChiming,
    windPulse,
    smoothExplode: explodePct,
    tourbillonAngle: 0,
    trainAngle: 0,
    balancePhase: 0,
    chimeRipple: 0,
  });

  stateRef.current.explodePct = explodePct;
  stateRef.current.frequencyHz = frequencyHz;
  stateRef.current.powerReserveHours = powerReserveHours;
  stateRef.current.isChiming = isChiming;
  stateRef.current.windPulse = windPulse;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      s.smoothExplode += (s.explodePct - s.smoothExplode) * Math.min(1, dt * 10);

      const runningFactor = s.powerReserveHours > 0 ? 1 : 0;
      s.balancePhase += dt * s.frequencyHz * Math.PI * 2 * runningFactor;
      s.tourbillonAngle += dt * ((Math.PI * 2) / 60) * runningFactor * 2.2;
      s.trainAngle += dt * 0.16 * (s.frequencyHz / 3) * runningFactor;

      if (s.isChiming) {
        s.chimeRipple = (s.chimeRipple + dt * 2.2) % 1;
      } else {
        s.chimeRipple = 0;
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, rect.width);
      const height = Math.max(380, rect.height);

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseR = Math.min(width, height) * 0.34;
      const expNorm = s.smoothExplode / 100;
      const layerGap = expNorm * Math.min(height * 0.085, 42);
      const yScale = 1 - expNorm * 0.34; // isometric perspective tilt as layers explode

      const layerY = (layerIdx: number) => cy + (2 - layerIdx) * layerGap;

      // Subtle architectural blueprint grid
      ctx.strokeStyle = 'rgba(200, 168, 120, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, 18);
      ctx.lineTo(cx, height - 18);
      ctx.moveTo(24, cy);
      ctx.lineTo(width - 24, cy);
      ctx.stroke();

      // Layer elevation ticks when exploded
      if (expNorm > 0.08) {
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillStyle = `rgba(200, 168, 120, ${0.45 * expNorm})`;
        for (let l = 0; l < 5; l++) {
          const ly = layerY(l);
          ctx.beginPath();
          ctx.setLineDash([2, 4]);
          ctx.moveTo(cx - baseR * 1.18, ly);
          ctx.lineTo(cx - baseR * 0.92, ly);
          ctx.strokeStyle = `rgba(200, 168, 120, ${0.28 * expNorm})`;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillText(`L${l + 1}`, cx - baseR * 1.32, ly + 3);
        }
      }

      // =========================================
      // LAYER 0: Perlage Ruthenium Mainplate
      // =========================================
      ctx.save();
      ctx.translate(cx, layerY(0));
      ctx.scale(1, yScale);

      const plateGrad = ctx.createRadialGradient(0, 0, baseR * 0.1, 0, 0, baseR);
      plateGrad.addColorStop(0, '#1D2028');
      plateGrad.addColorStop(0.82, '#12141A');
      plateGrad.addColorStop(1, '#090A0D');

      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.fillStyle = plateGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(200, 168, 120, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Perlage circular graining dots
      ctx.strokeStyle = 'rgba(243, 239, 230, 0.05)';
      ctx.lineWidth = 0.8;
      for (let ring = 0.25; ring <= 0.85; ring += 0.2) {
        const count = Math.round(ring * 24);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * baseR * ring, Math.sin(a) * baseR * ring, baseR * 0.09, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // =========================================
      // LAYER 1: Twin Mainspring Barrels & Gear Train
      // =========================================
      ctx.save();
      ctx.translate(cx, layerY(1));
      ctx.scale(1, yScale);

      const barrelOffset = baseR * 0.34;
      const barrelR = baseR * 0.31;
      const windSpin = s.windPulse * 0.35;

      // Left & Right Barrels
      [-barrelOffset, barrelOffset].forEach((bx, idx) => {
        const by = -baseR * 0.28;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate((idx === 0 ? 1 : -1) * (s.trainAngle * 0.35 + windSpin));

        ctx.beginPath();
        ctx.arc(0, 0, barrelR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(28, 25, 20, 0.92)';
        ctx.fill();
        ctx.strokeStyle = '#C8A878';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Sunray lines & mainspring spiral inside skeletonized barrel
        const coilDensity = 2 + (s.powerReserveHours / 72) * 3;
        ctx.beginPath();
        for (let t = 0; t < Math.PI * 2 * coilDensity; t += 0.25) {
          const r = (t / (Math.PI * 2 * coilDensity)) * (barrelR * 0.8);
          const x = Math.cos(t) * r;
          const y = Math.sin(t) * r;
          if (t === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(223, 194, 149, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, barrelR * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = '#C8A878';
        ctx.fill();
        ctx.restore();
      });

      // Center Wheel, Third Wheel, Fourth Wheel
      drawGear(ctx, 0, -baseR * 0.02, baseR * 0.25, 32, s.trainAngle, '#DFC295', 'rgba(200, 168, 120, 0.14)', 5);
      drawGear(ctx, -baseR * 0.28, baseR * 0.18, baseR * 0.18, 24, -s.trainAngle * 1.45, '#C8A878', 'rgba(200, 168, 120, 0.12)', 4);
      drawGear(ctx, baseR * 0.26, baseR * 0.16, baseR * 0.16, 20, s.trainAngle * 1.9, '#C8A878', 'rgba(200, 168, 120, 0.12)', 4);

      ctx.restore();

      // =========================================
      // LAYER 2: Flying Tourbillon & Oscillating Balance
      // =========================================
      ctx.save();
      ctx.translate(cx, layerY(2));
      ctx.scale(1, yScale);

      const tourbY = baseR * 0.42;
      const tourbR = baseR * 0.34;
      const oscAngle = Math.sin(s.balancePhase) * 0.58; // harmonic sinusoidal oscillation

      // Tourbillon outer recessed ring
      ctx.beginPath();
      ctx.arc(0, tourbY, tourbR * 1.12, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(200, 168, 120, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Rotating Titanium Tourbillon Carriage
      ctx.save();
      ctx.translate(0, tourbY);
      ctx.rotate(s.tourbillonAngle);

      // 3-arm cantilevered carriage
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * tourbR, Math.sin(a) * tourbR);
        ctx.strokeStyle = '#C7CBD1';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, tourbR, 0, Math.PI * 2);
      ctx.strokeStyle = '#DFC295';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Oscillating 18K Rose Gold Balance Wheel inside carriage
      ctx.save();
      ctx.rotate(oscAngle);

      // Balance rim + 4 platinum inertia weights
      ctx.beginPath();
      ctx.arc(0, 0, tourbR * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = '#C8A878';
      ctx.lineWidth = 3;
      ctx.stroke();

      for (let w = 0; w < 4; w++) {
        const wa = (w / 4) * Math.PI * 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.arc(Math.cos(wa) * tourbR * 0.78, Math.sin(wa) * tourbR * 0.78, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#F3EFE6';
        ctx.fill();
      }

      // Balance crossbars
      ctx.beginPath();
      ctx.moveTo(-tourbR * 0.78, 0);
      ctx.lineTo(tourbR * 0.78, 0);
      ctx.strokeStyle = '#C8A878';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Breathing Breguet hairspring spiral
      ctx.beginPath();
      const breath = 1 + Math.sin(s.balancePhase) * 0.08;
      for (let t = 0; t < Math.PI * 6; t += 0.2) {
        const r = (t / (Math.PI * 6)) * (tourbR * 0.44) * breath;
        const hx = Math.cos(t + oscAngle * 0.4) * r;
        const hy = Math.sin(t + oscAngle * 0.4) * r;
        if (t === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.strokeStyle = '#5B87B8';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Center cap jewel
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#9E2A3B';
      ctx.fill();
      ctx.strokeStyle = '#F3EFE6';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
      ctx.restore();

      // =========================================
      // LAYER 3: Côtes de Genève Bridges & Gold Chatons
      // =========================================
      ctx.save();
      ctx.translate(cx, layerY(3));
      ctx.scale(1, yScale);

      // Sculpted Upper Barrel & Train Bridge (crescent shape)
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.92, Math.PI * 1.08, Math.PI * 1.92);
      ctx.quadraticCurveTo(baseR * 0.45, -baseR * 0.02, baseR * 0.16, baseR * 0.05);
      ctx.quadraticCurveTo(0, -baseR * 0.16, -baseR * 0.16, baseR * 0.05);
      ctx.quadraticCurveTo(-baseR * 0.45, -baseR * 0.02, -baseR * 0.89, -baseR * 0.22);
      ctx.closePath();

      ctx.fillStyle = 'rgba(34, 37, 45, 0.86)';
      ctx.fill();
      ctx.strokeStyle = '#DFC295';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Geneva wave stripes clipped inside bridge
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(243, 239, 230, 0.07)';
      ctx.lineWidth = 3;
      for (let x = -baseR; x <= baseR; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, -baseR);
        ctx.lineTo(x, baseR * 0.2);
        ctx.stroke();
      }
      ctx.restore();

      // 18K Gold Chatons + Ruby Jewels + Blued Screws
      const chatons = [
        [0, -baseR * 0.02, 7.5],
        [-barrelOffset, -baseR * 0.28, 7],
        [barrelOffset, -baseR * 0.28, 7],
      ];
      chatons.forEach(([jx, jy, jr]) => {
        ctx.beginPath();
        ctx.arc(jx, jy, jr + 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#C8A878';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(jx, jy, jr - 1, 0, Math.PI * 2);
        ctx.fillStyle = '#9E2A3B';
        ctx.fill();
      });

      const screws = [
        [-baseR * 0.68, -baseR * 0.24],
        [baseR * 0.68, -baseR * 0.24],
        [0, -baseR * 0.78],
        [-baseR * 0.36, -baseR * 0.64],
        [baseR * 0.36, -baseR * 0.64],
      ];
      screws.forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = '#2D5A8E';
        ctx.fill();
        ctx.strokeStyle = '#DFC295';
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - 2.6, sy - 1);
        ctx.lineTo(sx + 2.6, sy + 1);
        ctx.strokeStyle = '#0A0B0D';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      ctx.restore();

      // =========================================
      // LAYER 4: Cathedral Acoustic Gong Ring
      // =========================================
      ctx.save();
      ctx.translate(cx, layerY(4));
      ctx.scale(1, yScale);

      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.99, Math.PI * 0.65, Math.PI * 2.38);
      ctx.strokeStyle = s.isChiming ? '#DFC295' : 'rgba(200, 168, 120, 0.55)';
      ctx.lineWidth = s.isChiming ? 3 : 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.95, Math.PI * 0.72, Math.PI * 2.3);
      ctx.strokeStyle = s.isChiming ? '#C8A878' : 'rgba(200, 168, 120, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Acoustic ripple pulse when minute repeater chimes
      if (s.isChiming) {
        const ripR = baseR * (0.96 + s.chimeRipple * 0.22);
        ctx.beginPath();
        ctx.arc(0, 0, ripR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(223, 194, 149, ${(1 - s.chimeRipple) * 0.65})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();
      ctx.restore();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Compute percentage coordinates for interactive overlay pins tracking exploded layers
  const expNorm = explodePct / 100;
  const yScale = 1 - expNorm * 0.34;

  return (
    <div className="relative h-[440px] sm:h-[540px] w-full overflow-hidden border border-[#C8A878]/20 bg-[#090A0D]">
      <canvas ref={canvasRef} className="h-full w-full block" />

      {/* Synchronized Interactive Hotspot Pins */}
      {CALIBRE_HOTSPOTS.map((spot) => {
        const isSelected = spot.id === activeHotspotId;
        const leftPct = 50 + spot.xRatio * 34;
        const layerShiftPct = (2 - spot.layerIndex) * expNorm * 8.2;
        const topPct = 50 + spot.yRatio * 34 * yScale + layerShiftPct;

        return (
          <button
            key={spot.id}
            type="button"
            onClick={() => onSelectHotspot(spot)}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            aria-label={`Inspect ${spot.title.en}`}
            className={`group absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full font-mono text-[10px] transition-all duration-200 ${
              isSelected
                ? 'scale-110 bg-[#C8A878] text-[#0A0B0D] ring-4 ring-[#C8A878]/30 font-semibold'
                : 'border border-[#C8A878]/75 bg-[#0A0B0D]/85 text-[#DFC295] hover:scale-110 hover:bg-[#C8A878] hover:text-[#0A0B0D]'
            }`}
          >
            {spot.code}
          </button>
        );
      })}
    </div>
  );
}
