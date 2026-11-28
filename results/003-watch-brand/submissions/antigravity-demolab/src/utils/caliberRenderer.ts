import { CALIBER_HOTSPOTS } from '../data/timepieces';

export interface RenderCaliberMacroOptions {
  nowMs: number;
  activeHotspotId: string;
  reducedMotion?: boolean;
}

export function renderCaliberMacro(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: RenderCaliberMacroOptions
): void {
  const { nowMs, activeHotspotId, reducedMotion = false } = options;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#070E1A';
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const mvR = Math.min(width * 0.42, height * 0.44);

  // Soft studio ambient backdrop glow behind movement
  const bgGlow = ctx.createRadialGradient(cx, cy, mvR * 0.2, cx, cy, mvR * 1.4);
  bgGlow.addColorStop(0, 'rgba(38, 68, 114, 0.26)');
  bgGlow.addColorStop(1, 'rgba(7, 14, 26, 0)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(cx, cy);

  // Outer platinum movement ring
  const outerGrad = ctx.createLinearGradient(-mvR, -mvR, mvR, mvR);
  outerGrad.addColorStop(0, '#E3E9F2');
  outerGrad.addColorStop(0.5, '#9AA6B7');
  outerGrad.addColorStop(1, '#586375');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.arc(0, 0, mvR, 0, Math.PI * 2);
  ctx.fill();

  const innerR = mvR * 0.93;
  ctx.fillStyle = '#182130';
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, Math.PI * 2);
  ctx.clip();

  // Perlage baseplate
  ctx.fillStyle = '#4B5565';
  ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);
  for (let row = -6; row <= 6; row += 1) {
    for (let col = -6; col <= 6; col += 1) {
      ctx.strokeStyle = 'rgba(220, 232, 246, 0.16)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(col * innerR * 0.17, row * innerR * 0.17, innerR * 0.095, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const t = reducedMotion ? 0 : nowMs / 1000;
  const drawGear = (gx: number, gy: number, gr: number, teeth: number, angle: number, color: string) => {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i += 1) {
      const rPt = i % 2 === 0 ? gr : gr * 0.87;
      const a = (i / (teeth * 2)) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rPt, Math.sin(a) * rPt);
      else ctx.lineTo(Math.cos(a) * rPt, Math.sin(a) * rPt);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#202938';
    for (let s = 0; s < 5; s += 1) {
      const sa = (s * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * gr * 0.5, Math.sin(sa) * gr * 0.5, gr * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#B8255F';
    ctx.beginPath();
    ctx.arc(0, 0, gr * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Helper converting normalized 16:9 canvas coordinates into movement-local coordinates
  const toLocal = (nx: number, ny: number): [number, number] => [nx * width - cx, ny * height - cy];

  // 1. Twin Barrels centered around (0.50, 0.28)
  const [bx, by] = toLocal(0.5, 0.28);
  drawGear(bx - innerR * 0.24, by + innerR * 0.02, innerR * 0.26, 32, t * 0.18, '#D7BA7A');
  drawGear(bx + innerR * 0.24, by + innerR * 0.02, innerR * 0.26, 32, -t * 0.18, '#E4CA8D');
  drawGear(0, 0, innerR * 0.24, 24, t * 0.42, '#C7A261');

  // 2. Sculpted Cotes de Geneve bridge over upper right / center right (0.69, 0.43)
  const drawBridge = (drawPath: () => void) => {
    ctx.save();
    drawPath();
    const bGrad = ctx.createLinearGradient(-innerR, -innerR, innerR, innerR);
    bGrad.addColorStop(0, '#D4DCE7');
    bGrad.addColorStop(0.5, '#9CA8B9');
    bGrad.addColorStop(1, '#758092');
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = innerR * 0.055;
    for (let x = -innerR; x <= innerR; x += innerR * 0.13) {
      ctx.beginPath();
      ctx.moveTo(x, -innerR);
      ctx.lineTo(x, innerR);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Main barrel bridge
  drawBridge(() => {
    ctx.beginPath();
    ctx.moveTo(-innerR * 0.72, -innerR * 0.44);
    ctx.quadraticCurveTo(0, -innerR * 0.18, innerR * 0.74, -innerR * 0.42);
    ctx.arc(0, 0, innerR * 0.94, -0.46, -Math.PI + 0.46, true);
    ctx.closePath();
  });

  // Right Cotes de Geneve train bridge covering (0.69, 0.43)
  const [brX, brY] = toLocal(0.69, 0.43);
  drawBridge(() => {
    ctx.beginPath();
    ctx.moveTo(innerR * 0.14, -innerR * 0.24);
    ctx.quadraticCurveTo(brX, brY - innerR * 0.34, innerR * 0.88, -innerR * 0.08);
    ctx.arc(0, 0, innerR * 0.94, -0.08, 0.92, false);
    ctx.quadraticCurveTo(innerR * 0.28, innerR * 0.42, innerR * 0.14, -innerR * 0.24);
    ctx.closePath();
  });

  // 3. Jewels & blued screws cluster centered around (0.31, 0.34)
  const [jx, jy] = toLocal(0.31, 0.34);
  const screwList = [
    [jx, jy],
    [jx - innerR * 0.14, jy - innerR * 0.14],
    [jx + innerR * 0.16, jy - innerR * 0.22],
    [brX - innerR * 0.1, brY + innerR * 0.14],
    [brX + innerR * 0.12, brY - innerR * 0.1],
    [bx, by - innerR * 0.18],
  ];
  for (const [sx, sy] of screwList) {
    ctx.fillStyle = '#1B57B5';
    ctx.beginPath();
    ctx.arc(sx, sy, innerR * 0.042, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9AC2F8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx - innerR * 0.028, sy - innerR * 0.01);
    ctx.lineTo(sx + innerR * 0.028, sy + innerR * 0.01);
    ctx.stroke();
  }

  // Ruby chatons
  const jewelList = [
    [jx + innerR * 0.08, jy + innerR * 0.05],
    [brX, brY],
    [0, 0],
  ];
  for (const [rx, ry] of jewelList) {
    ctx.fillStyle = '#E5C37E';
    ctx.beginPath();
    ctx.arc(rx, ry, innerR * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C2225C';
    ctx.beginPath();
    ctx.arc(rx, ry, innerR * 0.038, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Free-sprung Balance Wheel & Breguet Hairspring at (0.34, 0.56)
  const [balX, balY] = toLocal(0.34, 0.56);
  const balR = innerR * 0.25;
  const balOsc = reducedMotion ? 0.3 : Math.sin(t * Math.PI * 8) * 1.1;
  ctx.save();
  ctx.translate(balX, balY);
  ctx.rotate(balOsc);
  ctx.strokeStyle = '#DEC083';
  ctx.lineWidth = innerR * 0.026;
  ctx.beginPath();
  ctx.arc(0, 0, balR, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * balR, Math.sin(a) * balR);
    ctx.stroke();
    // White gold timing weight
    ctx.fillStyle = '#F2F6FC';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * balR * 0.85, Math.sin(a) * balR * 0.85, innerR * 0.024, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hairspring coil
  ctx.strokeStyle = '#70A8EC';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let s = 0; s < 60; s += 1) {
    const sa = (s / 60) * Math.PI * 6;
    const sr = (s / 60) * balR * 0.48;
    if (s === 0) ctx.moveTo(0, 0);
    else ctx.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
  }
  ctx.stroke();
  ctx.restore();

  // 5. Flying Tourbillon Cage at (0.50, 0.72)
  const [tx, ty] = toLocal(0.5, 0.72);
  const tourR = innerR * 0.26;
  ctx.fillStyle = '#070D17';
  ctx.beginPath();
  ctx.arc(tx, ty, tourR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D6DFEA';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate((t % 60) * ((Math.PI * 2) / 60));
  ctx.strokeStyle = '#E8EEF5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, tourR * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * tourR * 0.78, Math.sin(a) * tourR * 0.78);
    ctx.stroke();
  }
  ctx.fillStyle = '#C2225C';
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.036, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  // Active hotspot subtle optical highlight ring
  const active = CALIBER_HOTSPOTS.find((h) => h.id === activeHotspotId);
  if (active) {
    const [hx, hy] = toLocal(active.x, active.y);
    ctx.strokeStyle = 'rgba(107, 164, 235, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hx, hy, innerR * 0.28, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
