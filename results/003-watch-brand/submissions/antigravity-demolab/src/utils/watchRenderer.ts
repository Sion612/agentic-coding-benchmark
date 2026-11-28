import type {
  StudioCaseId,
  StudioDialId,
  StudioStrapId,
  WatchPreset,
} from '../data/timepieces';

export interface RenderWatchOptions {
  preset?: WatchPreset;
  dialId?: StudioDialId;
  caseId?: StudioCaseId;
  strapId?: StudioStrapId;
  nightMode?: boolean;
  nowMs?: number;
  powerReserveHours?: number;
  backgroundColor?: string;
  showShadow?: boolean;
  /** Offset from center for zoomed framing (e.g. hero composition) */
  scaleMultiplier?: number;
  /** Optional pointer light angle in radians */
  lightAngle?: number;
}

export interface RenderCasebackOptions {
  caseId: StudioCaseId;
  strapId: StudioStrapId;
  nowMs: number;
  powerReserveHours: number;
  rotorAngle: number;
  nightMode?: boolean;
  lightAngle?: number;
}

interface MetalPalette {
  light: string;
  mid: string;
  dark: string;
  bevel: string;
}

interface DialPalette {
  inner: string;
  outer: string;
  marker: string;
  subText: string;
  handMain: string;
  handSec: string;
  isDark: boolean;
  pattern: 'guilloche' | 'enamel' | 'frosted' | 'sunburst' | 'bicompax' | 'dualtime';
}

function getMetalPalette(tone: string): MetalPalette {
  switch (tone) {
    case 'rose-gold':
      return {
        light: '#F1D4BA',
        mid: '#C9916B',
        dark: '#6D472F',
        bevel: '#FBE5D0',
      };
    case 'titanium':
      return {
        light: '#C2C9D2',
        mid: '#7E8794',
        dark: '#3D444E',
        bevel: '#DCE1E8',
      };
    case 'white-gold':
      return {
        light: '#F1F3F6',
        mid: '#B6BDC7',
        dark: '#5C6470',
        bevel: '#FFFFFF',
      };
    case 'steel-platinum':
      return {
        light: '#ECF0F5',
        mid: '#9AA5B4',
        dark: '#46505E',
        bevel: '#FFFFFF',
      };
    case 'platinum':
    default:
      return {
        light: '#F4F7FA',
        mid: '#AEB8C5',
        dark: '#4F5968',
        bevel: '#FFFFFF',
      };
  }
}

function getDialPalette(dialKey: string): DialPalette {
  switch (dialKey) {
    case 'glacier':
      return {
        inner: '#9AC0E2',
        outer: '#567FA9',
        marker: '#0C1B2E',
        subText: '#1A3452',
        handMain: '#133A70',
        handSec: '#1B4B8A',
        isDark: false,
        pattern: 'guilloche',
      };
    case 'midnight-enamel':
      return {
        inner: '#102749',
        outer: '#071326',
        marker: '#E7ECF2',
        subText: '#9DB4CE',
        handMain: '#EBD3B9',
        handSec: '#D4B08A',
        isDark: true,
        pattern: 'enamel',
      };
    case 'frosted-silver':
      return {
        inner: '#F2F5F8',
        outer: '#D6DEE8',
        marker: '#0F1C2E',
        subText: '#475569',
        handMain: '#1B4B8A',
        handSec: '#1B4B8A',
        isDark: false,
        pattern: 'frosted',
      };
    case 'obsidian':
      return {
        inner: '#1B2331',
        outer: '#090D14',
        marker: '#EBF0F7',
        subText: '#8E9BAE',
        handMain: '#F2F5FA',
        handSec: '#6BA4EB',
        isDark: true,
        pattern: 'sunburst',
      };
    case 'slate-blue':
      return {
        inner: '#3A5372',
        outer: '#1D2D42',
        marker: '#EDF2F7',
        subText: '#B7C7DA',
        handMain: '#F4F7FB',
        handSec: '#6BA4EB',
        isDark: true,
        pattern: 'bicompax',
      };
    case 'silver-blue':
    default:
      return {
        inner: '#DEE6EF',
        outer: '#AEBED1',
        marker: '#0E1C2F',
        subText: '#3E5066',
        handMain: '#162842',
        handSec: '#1B4B8A',
        isDark: false,
        pattern: 'dualtime',
      };
  }
}

function drawStrap(
  ctx: CanvasRenderingContext2D,
  r: number,
  strapTone: string,
  metal: MetalPalette
): void {
  const strapW = r * 0.86;
  const strapH = r * 1.48;

  if (strapTone === 'metal-bracelet' || strapTone === 'titanium-bracelet') {
    // 3-link brushed architectural bracelet
    const linkCount = 5;
    const linkH = (strapH * 0.56) / linkCount;
    for (const dir of [-1, 1]) {
      for (let i = 0; i < linkCount; i += 1) {
        const yBase = dir * (r * 0.86 + i * linkH);
        const yTop = dir < 0 ? yBase - linkH + 1.5 : yBase;
        const wFactor = 1 - i * 0.035;
        const w = strapW * wFactor;
        const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        grad.addColorStop(0, metal.dark);
        grad.addColorStop(0.18, metal.mid);
        grad.addColorStop(0.32, metal.light);
        grad.addColorStop(0.5, metal.mid);
        grad.addColorStop(0.68, metal.light);
        grad.addColorStop(0.84, metal.mid);
        grad.addColorStop(1, metal.dark);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(-w / 2, yTop, w, linkH - 2, 3);
        ctx.fill();

        // Center link polished chamfer lines
        ctx.strokeStyle = metal.bevel;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-w * 0.2, yTop + 1);
        ctx.lineTo(-w * 0.2, yTop + linkH - 3);
        ctx.moveTo(w * 0.2, yTop + 1);
        ctx.lineTo(w * 0.2, yTop + linkH - 3);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    return;
  }

  let baseColor = '#16263F';
  let edgeColor = '#0A1220';
  let stitchColor = 'rgba(180, 200, 224, 0.36)';
  const isAlligator = strapTone.includes('alligator');

  if (strapTone === 'slate-calf' || strapTone === 'charcoal-calf') {
    baseColor = '#3A424E';
    edgeColor = '#1C222B';
    stitchColor = 'rgba(220, 226, 234, 0.32)';
  } else if (strapTone === 'black-alligator') {
    baseColor = '#181C24';
    edgeColor = '#090B0F';
    stitchColor = 'rgba(180, 190, 205, 0.28)';
  }

  for (const dir of [-1, 1]) {
    const startY = dir * r * 0.84;
    const endY = dir * (r * 0.84 + strapH * 0.62);
    const y0 = Math.min(startY, endY);
    const h = Math.abs(endY - startY);

    const grad = ctx.createLinearGradient(-strapW / 2, 0, strapW / 2, 0);
    grad.addColorStop(0, edgeColor);
    grad.addColorStop(0.22, baseColor);
    grad.addColorStop(0.5, baseColor);
    grad.addColorStop(0.78, baseColor);
    grad.addColorStop(1, edgeColor);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-strapW * 0.5, startY);
    ctx.lineTo(strapW * 0.5, startY);
    ctx.lineTo(strapW * 0.44, endY);
    ctx.lineTo(-strapW * 0.44, endY);
    ctx.closePath();
    ctx.fill();

    // Alligator scale lines
    if (isAlligator) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 1.2;
      const rows = 5;
      for (let i = 1; i < rows; i += 1) {
        const py = y0 + (h * i) / rows;
        ctx.beginPath();
        ctx.moveTo(-strapW * 0.36, py);
        ctx.quadraticCurveTo(0, py + dir * 4, strapW * 0.36, py);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(0, y0 + h);
      ctx.stroke();
    }

    // Saddle stitching
    ctx.strokeStyle = stitchColor;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(-strapW * 0.41, startY + dir * 8);
    ctx.lineTo(-strapW * 0.36, endY - dir * 8);
    ctx.moveTo(strapW * 0.41, startY + dir * 8);
    ctx.lineTo(strapW * 0.36, endY - dir * 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawCaseAndLugs(
  ctx: CanvasRenderingContext2D,
  r: number,
  metal: MetalPalette,
  lightAngle: number,
  hasChronoPushers: boolean
): void {
  // Sculpted tapered lugs (4)
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      ctx.save();
      ctx.scale(sx, sy);
      const lugGrad = ctx.createLinearGradient(r * 0.35, r * 0.78, r * 0.58, r * 1.32);
      lugGrad.addColorStop(0, metal.dark);
      lugGrad.addColorStop(0.35, metal.mid);
      lugGrad.addColorStop(0.65, metal.light);
      lugGrad.addColorStop(1, metal.mid);

      ctx.fillStyle = lugGrad;
      ctx.beginPath();
      ctx.moveTo(r * 0.36, r * 0.85);
      ctx.quadraticCurveTo(r * 0.44, r * 1.16, r * 0.45, r * 1.33);
      ctx.lineTo(r * 0.57, r * 1.31);
      ctx.quadraticCurveTo(r * 0.68, r * 1.04, r * 0.78, r * 0.68);
      ctx.closePath();
      ctx.fill();

      // Lug chamfer line
      ctx.strokeStyle = metal.bevel;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.43, r * 0.92);
      ctx.lineTo(r * 0.49, r * 1.31);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  // Fluted winding crown at 3 o'clock
  const crownW = r * 0.12;
  const crownH = r * 0.26;
  const crownGrad = ctx.createLinearGradient(0, -crownH / 2, 0, crownH / 2);
  crownGrad.addColorStop(0, metal.dark);
  crownGrad.addColorStop(0.28, metal.light);
  crownGrad.addColorStop(0.55, metal.mid);
  crownGrad.addColorStop(0.8, metal.light);
  crownGrad.addColorStop(1, metal.dark);
  ctx.fillStyle = crownGrad;
  ctx.beginPath();
  ctx.roundRect(r * 0.97, -crownH / 2, crownW, crownH, 3);
  ctx.fill();

  // Crown flutes
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  for (let i = -3; i <= 3; i += 1) {
    const cy = (i * crownH) / 8;
    ctx.beginPath();
    ctx.moveTo(r * 0.99, cy);
    ctx.lineTo(r * 0.97 + crownW - 1, cy);
    ctx.stroke();
  }

  // Chronograph rectangular pushers (2 & 4 o'clock)
  if (hasChronoPushers) {
    for (const ang of [-Math.PI / 6, Math.PI / 6]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = crownGrad;
      ctx.beginPath();
      ctx.roundRect(r * 0.97, -r * 0.065, r * 0.11, r * 0.13, 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Outer bezel metallic ring
  const lx = Math.cos(lightAngle);
  const ly = Math.sin(lightAngle);
  const bezelGrad = ctx.createLinearGradient(-r * lx, -r * ly, r * lx, r * ly);
  bezelGrad.addColorStop(0, metal.bevel);
  bezelGrad.addColorStop(0.25, metal.light);
  bezelGrad.addColorStop(0.55, metal.mid);
  bezelGrad.addColorStop(0.8, metal.dark);
  bezelGrad.addColorStop(1, metal.light);

  ctx.fillStyle = bezelGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner stepped bezel bevel
  const innerBezelGrad = ctx.createLinearGradient(r * lx, r * ly, -r * lx, -r * ly);
  innerBezelGrad.addColorStop(0, metal.light);
  innerBezelGrad.addColorStop(0.5, metal.dark);
  innerBezelGrad.addColorStop(1, metal.bevel);

  ctx.fillStyle = innerBezelGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.915, 0, Math.PI * 2);
  ctx.fill();
}

function drawDialSurface(
  ctx: CanvasRenderingContext2D,
  dialR: number,
  dial: DialPalette,
  nightMode: boolean,
  lightAngle: number
): void {
  const grad = ctx.createRadialGradient(
    Math.cos(lightAngle) * dialR * 0.22,
    Math.sin(lightAngle) * dialR * 0.22,
    dialR * 0.05,
    0,
    0,
    dialR
  );
  if (nightMode) {
    grad.addColorStop(0, '#0C172B');
    grad.addColorStop(1, '#040914');
  } else {
    grad.addColorStop(0, dial.inner);
    grad.addColorStop(1, dial.outer);
  }
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, dialR, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, dialR, 0, Math.PI * 2);
  ctx.clip();

  if (dial.pattern === 'guilloche') {
    // Rose-engine wave engine-turning pattern
    ctx.strokeStyle = nightMode ? 'rgba(107, 164, 235, 0.08)' : 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 0.8;
    const rings = 14;
    for (let ring = 1; ring <= rings; ring += 1) {
      const baseR = (dialR * 0.85 * ring) / rings;
      ctx.beginPath();
      const steps = 120;
      for (let i = 0; i <= steps; i += 1) {
        const theta = (i / steps) * Math.PI * 2;
        const wave = Math.sin(theta * 36 + ring * 0.5) * (dialR * 0.012);
        const px = Math.cos(theta) * (baseR + wave);
        const py = Math.sin(theta) * (baseR + wave);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    // Fine radial rays
    ctx.strokeStyle = nightMode ? 'rgba(107, 164, 235, 0.05)' : 'rgba(12, 27, 46, 0.08)';
    for (let i = 0; i < 72; i += 1) {
      const a = (i / 72) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * dialR * 0.14, Math.sin(a) * dialR * 0.14);
      ctx.lineTo(Math.cos(a) * dialR * 0.88, Math.sin(a) * dialR * 0.88);
      ctx.stroke();
    }
  } else if (dial.pattern === 'sunburst' || dial.pattern === 'bicompax' || dial.pattern === 'dualtime') {
    // Anisotropic sunburst satin brushing
    for (let i = 0; i < 96; i += 1) {
      const a = (i / 96) * Math.PI * 2;
      const highlight = Math.pow(Math.abs(Math.cos(a - lightAngle)), 4);
      ctx.strokeStyle = nightMode
        ? `rgba(100, 160, 235, ${highlight * 0.06})`
        : dial.isDark
          ? `rgba(255, 255, 255, ${highlight * 0.11})`
          : `rgba(255, 255, 255, ${highlight * 0.25})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * dialR, Math.sin(a) * dialR);
      ctx.stroke();
    }
  } else if (dial.pattern === 'frosted') {
    // Subtle silver grain concentric ring
    ctx.strokeStyle = nightMode ? 'rgba(255,255,255,0.04)' : 'rgba(15, 28, 46, 0.08)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, dialR * 0.89, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, dialR * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle rehaut inner shadow
  const rehaut = ctx.createRadialGradient(0, 0, dialR * 0.86, 0, 0, dialR);
  rehaut.addColorStop(0, 'rgba(0, 0, 0, 0)');
  rehaut.addColorStop(1, 'rgba(4, 9, 18, 0.42)');
  ctx.fillStyle = rehaut;
  ctx.beginPath();
  ctx.arc(0, 0, dialR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawIndicesAndSignature(
  ctx: CanvasRenderingContext2D,
  dialR: number,
  dial: DialPalette,
  nightMode: boolean,
  hasOpenSix: boolean,
  isDualTime: boolean
): void {
  // Minute / seconds chapter track
  ctx.strokeStyle = nightMode ? 'rgba(163, 178, 198, 0.25)' : dial.subText;
  ctx.globalAlpha = nightMode ? 0.55 : 0.48;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(0, 0, dialR * 0.89, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const rOut = dialR * 0.89;
    const rIn = isHour ? dialR * 0.84 : dialR * 0.865;
    ctx.strokeStyle = nightMode ? 'rgba(180, 210, 245, 0.4)' : dial.marker;
    ctx.lineWidth = isHour ? 1.2 : 0.7;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
    ctx.stroke();
  }

  // Applied faceted baton hour markers
  for (let h = 0; h < 12; h += 1) {
    if (hasOpenSix && h === 6) continue;
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    const isCardinal = h % 3 === 0;
    const rOuter = dialR * 0.82;
    const len = isCardinal ? dialR * 0.14 : dialR * 0.11;
    const halfW = isCardinal ? dialR * 0.022 : dialR * 0.014;

    ctx.save();
    ctx.rotate(a);

    if (nightMode) {
      ctx.shadowColor = '#64D2FF';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#9FE8FF';
    } else {
      ctx.fillStyle = dial.isDark ? '#E9EEF4' : '#182A42';
    }

    ctx.beginPath();
    ctx.moveTo(rOuter - len, 0);
    ctx.lineTo(rOuter - len + dialR * 0.025, -halfW);
    ctx.lineTo(rOuter, -halfW * 0.8);
    ctx.lineTo(rOuter, halfW * 0.8);
    ctx.lineTo(rOuter - len + dialR * 0.025, halfW);
    ctx.closePath();
    ctx.fill();

    // Faceted highlight on non-night mode
    if (!nightMode) {
      ctx.fillStyle = dial.isDark ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(rOuter - len, 0);
      ctx.lineTo(rOuter - len + dialR * 0.025, -halfW);
      ctx.lineTo(rOuter, -halfW * 0.8);
      ctx.lineTo(rOuter, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  // Dual-time 24h numerals around inner ring
  if (isDualTime) {
    ctx.save();
    ctx.font = `500 ${Math.max(8, dialR * 0.068)}px "Noto Sans SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = nightMode ? '#7CC4F8' : dial.subText;
    for (let hr = 2; hr <= 24; hr += 2) {
      const a = (hr / 24) * Math.PI * 2 - Math.PI / 2;
      const rr = dialR * 0.62;
      ctx.fillText(String(hr), Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.restore();
  }

  // Subtle dial brand mark
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = nightMode ? 'rgba(180, 210, 240, 0.72)' : dial.marker;
  ctx.font = `600 ${Math.max(9, dialR * 0.088)}px "Noto Serif SC", serif`;
  ctx.fillText('ROCHEMONT', 0, -dialR * 0.42);
  ctx.font = `400 ${Math.max(7, dialR * 0.052)}px "Noto Sans SC", sans-serif`;
  ctx.fillStyle = nightMode ? 'rgba(150, 185, 220, 0.55)' : dial.subText;
  ctx.fillText('GENÈVE', 0, -dialR * 0.31);
  ctx.restore();
}

function drawFlyingTourbillon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  apertureR: number,
  nowMs: number,
  powerReserve: number,
  nightMode: boolean
): void {
  // Recessed dark pit
  const pitGrad = ctx.createRadialGradient(cx, cy, apertureR * 0.2, cx, cy, apertureR);
  pitGrad.addColorStop(0, '#09111E');
  pitGrad.addColorStop(1, '#04080F');
  ctx.fillStyle = pitGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, apertureR, 0, Math.PI * 2);
  ctx.fill();

  // Polished chamfered bridge frame around aperture
  ctx.strokeStyle = nightMode ? '#3E5A7D' : '#CFD6DF';
  ctx.lineWidth = Math.max(1.5, apertureR * 0.09);
  ctx.beginPath();
  ctx.arc(cx, cy, apertureR, 0, Math.PI * 2);
  ctx.stroke();

  const isRunning = powerReserve > 0;
  const cageAngle = isRunning ? ((nowMs / 1000) % 60) * ((Math.PI * 2) / 60) : 0.4;
  const ampScale = Math.min(1, Math.max(0.25, powerReserve / 48));
  const balanceOsc = isRunning ? Math.sin((nowMs / 1000) * Math.PI * 8) * 1.15 * ampScale : 0;

  // Inner brass escapement wheel hint
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-cageAngle * 3);
  ctx.strokeStyle = '#C99A5B';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, apertureR * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Balance wheel oscillating inside cage
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(cageAngle + balanceOsc);
  ctx.strokeStyle = '#D5B076';
  ctx.lineWidth = Math.max(1.4, apertureR * 0.075);
  ctx.beginPath();
  ctx.arc(0, 0, apertureR * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Spokes
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    const sa = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sa) * apertureR * 0.62, Math.sin(sa) * apertureR * 0.62);
    ctx.stroke();
  }
  ctx.restore();

  // Rotating 3-arm flying tourbillon titanium carriage
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(cageAngle);
  ctx.strokeStyle = '#E2E7EE';
  ctx.lineWidth = Math.max(1.5, apertureR * 0.085);
  ctx.beginPath();
  ctx.arc(0, 0, apertureR * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 3; i += 1) {
    const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * apertureR * 0.82, Math.sin(a) * apertureR * 0.82);
    ctx.stroke();
  }

  // Blued seconds indicator screw on carriage arm
  ctx.fillStyle = nightMode ? '#64D2FF' : '#2E72C6';
  ctx.beginPath();
  ctx.arc(0, -apertureR * 0.82, Math.max(2, apertureR * 0.1), 0, Math.PI * 2);
  ctx.fill();

  // Center ruby cap jewel
  ctx.fillStyle = '#B8255F';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.2, apertureR * 0.12), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMoonphase(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  subR: number,
  nowMs: number,
  nightMode: boolean
): void {
  // Recessed starry night sky disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, subR, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#071429';
  ctx.fillRect(cx - subR, cy - subR, subR * 2, subR * 2);

  // Subtle stars
  ctx.fillStyle = '#F7E7C6';
  const starOffsets = [
    [-0.45, -0.35],
    [0.42, -0.38],
    [0.12, -0.58],
    [-0.25, -0.1],
    [0.52, -0.05],
  ];
  for (const [sx, sy] of starOffsets) {
    ctx.beginPath();
    ctx.arc(cx + sx * subR, cy + sy * subR, Math.max(0.8, subR * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden moon rotating slowly with lunar phase / demo time
  const phaseAngle = ((nowMs / 1000) * 0.02) % (Math.PI * 2);
  const mx = cx + Math.sin(phaseAngle) * subR * 0.28;
  const my = cy - subR * 0.22;
  ctx.fillStyle = nightMode ? '#9FE8FF' : '#E5C17B';
  ctx.beginPath();
  ctx.arc(mx, my, subR * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Lower occultation lobes
  ctx.fillStyle = nightMode ? '#0F223D' : '#132A4B';
  ctx.beginPath();
  ctx.arc(cx - subR * 0.42, cy + subR * 0.46, subR * 0.54, 0, Math.PI * 2);
  ctx.arc(cx + subR * 0.42, cy + subR * 0.46, subR * 0.54, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = nightMode ? '#355075' : '#C99A5B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, subR, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSubdialsForPreset(
  ctx: CanvasRenderingContext2D,
  preset: WatchPreset | undefined,
  dialR: number,
  dial: DialPalette,
  nowMs: number,
  powerReserve: number,
  nightMode: boolean,
  isStudio: boolean
): void {
  const date = new Date(nowMs);
  const seconds = date.getSeconds() + date.getMilliseconds() / 1000;

  if (isStudio || preset === 'glacier-tourbillon') {
    drawFlyingTourbillon(ctx, 0, dialR * 0.48, dialR * 0.25, nowMs, powerReserve, nightMode);

    // Studio power reserve arc at 9 o'clock
    if (isStudio) {
      const prX = -dialR * 0.45;
      const prY = 0;
      const prR = dialR * 0.16;
      const ratio = Math.min(1, Math.max(0, powerReserve / 72));
      ctx.strokeStyle = nightMode ? 'rgba(160, 195, 235, 0.22)' : 'rgba(20, 40, 70, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(prX, prY, prR, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();

      ctx.strokeStyle = nightMode ? '#64D2FF' : dial.handMain;
      ctx.beginPath();
      ctx.arc(prX, prY, prR, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * ratio);
      ctx.stroke();

      // Tiny power reserve needle
      const needleAng = Math.PI * 0.75 + Math.PI * 1.5 * ratio;
      ctx.beginPath();
      ctx.moveTo(prX, prY);
      ctx.lineTo(prX + Math.cos(needleAng) * prR * 0.85, prY + Math.sin(needleAng) * prR * 0.85);
      ctx.stroke();
    }
    return;
  }

  if (preset === 'meridien-perpetual') {
    drawMoonphase(ctx, 0, dialR * 0.48, dialR * 0.22, nowMs, nightMode);
    // Left & right recessed perpetual subdials
    for (const sx of [-dialR * 0.44, dialR * 0.44]) {
      ctx.strokeStyle = 'rgba(235, 211, 185, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, 0, dialR * 0.19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = dial.handMain;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + (sx < 0 ? 0 : dialR * 0.12), sx < 0 ? -dialR * 0.13 : -dialR * 0.05);
      ctx.stroke();
    }
    return;
  }

  if (preset === 'aube-ultrathin') {
    const sy = dialR * 0.47;
    const sr = dialR * 0.21;
    ctx.strokeStyle = dial.subText;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, sy, sr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const secAng = (seconds / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = dial.handMain;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(Math.cos(secAng) * sr * 0.85, sy + Math.sin(secAng) * sr * 0.85);
    ctx.stroke();
    ctx.fillStyle = dial.handMain;
    ctx.beginPath();
    ctx.arc(0, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (preset === 'vespera-chrono') {
    // Bicompax chronograph subdials at 9 and 3 o'clock
    for (const [idx, sx] of [-dialR * 0.42, dialR * 0.42].entries()) {
      const sr = dialR * 0.21;
      ctx.fillStyle = nightMode ? '#09111F' : 'rgba(12, 21, 36, 0.36)';
      ctx.beginPath();
      ctx.arc(sx, 0, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 232, 245, 0.42)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      const handA = idx === 0 ? (seconds / 60) * Math.PI * 2 - Math.PI / 2 : -Math.PI / 2 + 0.6;
      ctx.strokeStyle = idx === 0 ? '#6BA4EB' : '#F4F7FB';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + Math.cos(handA) * sr * 0.84, Math.sin(handA) * sr * 0.84);
      ctx.stroke();
    }
    return;
  }

  if (preset === 'leman-dualtime') {
    // Beveled date aperture at 3 o'clock and day/night dot at 9 o'clock
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(dialR * 0.56, -dialR * 0.08, dialR * 0.16, dialR * 0.16, 2);
    ctx.fill();
    ctx.strokeStyle = '#6D7B8E';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#0E1C2F';
    ctx.font = `600 ${Math.max(8, dialR * 0.09)}px "Noto Sans SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(date.getDate()), dialR * 0.64, 0.5);

    // Day/Night indicator at 9 o'clock
    const isDaytime = date.getHours() >= 6 && date.getHours() < 18;
    ctx.fillStyle = isDaytime ? '#D6B16A' : '#182C4C';
    ctx.beginPath();
    ctx.arc(-dialR * 0.46, 0, dialR * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6D7B8E';
    ctx.stroke();
  }
}

function drawHands(
  ctx: CanvasRenderingContext2D,
  dialR: number,
  dial: DialPalette,
  nowMs: number,
  nightMode: boolean,
  isDualTime: boolean,
  hasSubSeconds: boolean
): void {
  const date = new Date(nowMs);
  const ms = date.getMilliseconds();
  const sec = date.getSeconds() + ms / 1000;
  const min = date.getMinutes() + sec / 60;
  const hr = (date.getHours() % 12) + min / 60;

  const secAng = (sec / 60) * Math.PI * 2 - Math.PI / 2;
  const minAng = (min / 60) * Math.PI * 2 - Math.PI / 2;
  const hrAng = (hr / 12) * Math.PI * 2 - Math.PI / 2;

  // Dual-time GMT skeleton arrow hand
  if (isDualTime) {
    const gmtHr = ((date.getUTCHours() + 1) % 24) + min / 60;
    const gmtAng = (gmtHr / 24) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.rotate(gmtAng);
    ctx.strokeStyle = nightMode ? '#64D2FF' : '#1B4B8A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-dialR * 0.12, 0);
    ctx.lineTo(dialR * 0.58, 0);
    ctx.stroke();
    ctx.fillStyle = nightMode ? '#64D2FF' : '#1B4B8A';
    ctx.beginPath();
    ctx.moveTo(dialR * 0.72, 0);
    ctx.lineTo(dialR * 0.57, -dialR * 0.045);
    ctx.lineTo(dialR * 0.57, dialR * 0.045);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Hour Hand (Dauphine / Lancet)
  ctx.save();
  ctx.rotate(hrAng);
  ctx.shadowColor = nightMode ? '#64D2FF' : 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = nightMode ? 12 : 4;
  ctx.shadowOffsetY = nightMode ? 0 : 2;
  ctx.fillStyle = nightMode ? '#9FE8FF' : dial.handMain;
  ctx.beginPath();
  ctx.moveTo(-dialR * 0.12, 0);
  ctx.lineTo(0, -dialR * 0.036);
  ctx.lineTo(dialR * 0.54, 0);
  ctx.lineTo(0, dialR * 0.036);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Minute Hand
  ctx.save();
  ctx.rotate(minAng);
  ctx.shadowColor = nightMode ? '#64D2FF' : 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = nightMode ? 12 : 4;
  ctx.shadowOffsetY = nightMode ? 0 : 2;
  ctx.fillStyle = nightMode ? '#9FE8FF' : dial.handMain;
  ctx.beginPath();
  ctx.moveTo(-dialR * 0.14, 0);
  ctx.lineTo(0, -dialR * 0.028);
  ctx.lineTo(dialR * 0.81, 0);
  ctx.lineTo(0, dialR * 0.028);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Central sweep seconds hand (for pieces without dedicated small seconds)
  if (!hasSubSeconds) {
    ctx.save();
    ctx.rotate(secAng);
    ctx.strokeStyle = nightMode ? '#64D2FF' : dial.handSec;
    ctx.lineWidth = Math.max(1.2, dialR * 0.011);
    ctx.beginPath();
    ctx.moveTo(-dialR * 0.2, 0);
    ctx.lineTo(dialR * 0.86, 0);
    ctx.stroke();

    // Counterweight
    ctx.fillStyle = nightMode ? '#64D2FF' : dial.handSec;
    ctx.beginPath();
    ctx.arc(-dialR * 0.17, 0, dialR * 0.026, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Polished center pinion cap
  ctx.fillStyle = nightMode ? '#E2EFFC' : '#D9E0E8';
  ctx.beginPath();
  ctx.arc(0, 0, dialR * 0.036, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

export function renderTimepiece(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: RenderWatchOptions
): void {
  const {
    preset,
    dialId = 'glacier',
    caseId = 'platinum',
    strapId = 'midnight-alligator',
    nightMode = false,
    nowMs = Date.now(),
    powerReserveHours = 72,
    backgroundColor,
    showShadow = true,
    scaleMultiplier = 1,
    lightAngle = -Math.PI * 0.68,
  } = options;

  ctx.clearRect(0, 0, width, height);
  if (backgroundColor) {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  let effectiveMetal = caseId;
  let effectiveDial = dialId as string;
  let effectiveStrap = strapId as string;
  const isStudio = !preset;

  if (preset === 'glacier-tourbillon') {
    effectiveMetal = 'platinum';
    effectiveDial = 'glacier';
    effectiveStrap = 'midnight-alligator';
  } else if (preset === 'meridien-perpetual') {
    effectiveMetal = 'rose-gold';
    effectiveDial = 'midnight-enamel';
    effectiveStrap = 'midnight-alligator';
  } else if (preset === 'aube-ultrathin') {
    effectiveMetal = 'platinum';
    effectiveDial = 'frosted-silver';
    effectiveStrap = 'slate-calf';
  } else if (preset === 'nocturne-enamel') {
    effectiveMetal = 'platinum';
    effectiveDial = 'obsidian';
    effectiveStrap = 'black-alligator';
  } else if (preset === 'vespera-chrono') {
    effectiveMetal = 'titanium';
    effectiveDial = 'slate-blue';
    effectiveStrap = 'metal-bracelet';
  } else if (preset === 'leman-dualtime') {
    effectiveMetal = 'titanium';
    effectiveDial = 'silver-blue';
    effectiveStrap = 'slate-calf';
  }

  const metal = getMetalPalette(
    preset === 'nocturne-enamel'
      ? 'white-gold'
      : preset === 'leman-dualtime'
        ? 'steel-platinum'
        : effectiveMetal
  );
  const dial = getDialPalette(effectiveDial);

  const watchR = Math.min(width, height) * 0.255 * scaleMultiplier;
  const cx = width * 0.5;
  const cy = height * 0.5;

  ctx.save();
  ctx.translate(cx, cy);

  if (showShadow) {
    const shadow = ctx.createRadialGradient(0, watchR * 0.14, watchR * 0.4, 0, watchR * 0.14, watchR * 1.42);
    shadow.addColorStop(0, nightMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(10, 19, 34, 0.18)');
    shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(0, watchR * 0.14, watchR * 1.42, 0, Math.PI * 2);
    ctx.fill();
  }

  drawStrap(ctx, watchR, effectiveStrap, metal);
  drawCaseAndLugs(ctx, watchR, metal, lightAngle, preset === 'vespera-chrono');

  const dialR = watchR * 0.855;
  drawDialSurface(ctx, dialR, dial, nightMode, lightAngle);

  const hasOpenSix = isStudio || preset === 'glacier-tourbillon' || preset === 'meridien-perpetual' || preset === 'aube-ultrathin';
  const isDualTime = preset === 'leman-dualtime';
  drawIndicesAndSignature(ctx, dialR, dial, nightMode, hasOpenSix, isDualTime);

  drawSubdialsForPreset(ctx, preset, dialR, dial, nowMs, powerReserveHours, nightMode, isStudio);

  const hasSubSeconds = preset === 'aube-ultrathin' || isStudio || preset === 'glacier-tourbillon';
  drawHands(ctx, dialR, dial, nowMs, nightMode, isDualTime, hasSubSeconds);

  // Domed sapphire crystal glare streak
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, dialR, 0, Math.PI * 2);
  ctx.clip();
  const glare = ctx.createLinearGradient(-dialR * 0.8, -dialR * 0.8, dialR * 0.4, dialR * 0.4);
  glare.addColorStop(0, nightMode ? 'rgba(140, 185, 242, 0.08)' : 'rgba(255, 255, 255, 0.18)');
  glare.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glare;
  ctx.fillRect(-dialR, -dialR, dialR * 2, dialR * 2);
  ctx.restore();

  ctx.restore();
}

export function renderCaseback(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: RenderCasebackOptions
): void {
  const { caseId, strapId, nowMs, powerReserveHours, rotorAngle, nightMode = false, lightAngle = -Math.PI * 0.65 } = options;
  ctx.clearRect(0, 0, width, height);

  const metal = getMetalPalette(caseId);
  const watchR = Math.min(width, height) * 0.255;
  const cx = width * 0.5;
  const cy = height * 0.5;

  ctx.save();
  ctx.translate(cx, cy);

  drawStrap(ctx, watchR, strapId, metal);
  drawCaseAndLugs(ctx, watchR, metal, lightAngle, false);

  // Sapphire exhibition ring + movement pit
  const mvR = watchR * 0.84;
  ctx.fillStyle = '#0D1522';
  ctx.beginPath();
  ctx.arc(0, 0, mvR, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, mvR, 0, Math.PI * 2);
  ctx.clip();

  // Perlage spotted mainplate background
  ctx.fillStyle = '#6A7382';
  ctx.beginPath();
  ctx.arc(0, 0, mvR, 0, Math.PI * 2);
  ctx.fill();

  for (let row = -5; row <= 5; row += 1) {
    for (let col = -5; col <= 5; col += 1) {
      const px = col * mvR * 0.18;
      const py = row * mvR * 0.18;
      ctx.strokeStyle = 'rgba(235, 240, 248, 0.22)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(px, py, mvR * 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Twin brass gear train wheels rotating smoothly
  const isRunning = powerReserveHours > 0;
  const spin = isRunning ? (nowMs / 1000) * 0.45 : 0;

  const drawGear = (gx: number, gy: number, gr: number, teeth: number, angle: number, color: string) => {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i += 1) {
      const rPt = i % 2 === 0 ? gr : gr * 0.86;
      const a = (i / (teeth * 2)) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rPt, Math.sin(a) * rPt);
      else ctx.lineTo(Math.cos(a) * rPt, Math.sin(a) * rPt);
    }
    ctx.closePath();
    ctx.fill();

    // Cutout spokes
    ctx.fillStyle = '#2B3340';
    for (let s = 0; s < 5; s += 1) {
      const sa = (s * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(sa) * gr * 0.48, Math.sin(sa) * gr * 0.48, gr * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#B8255F';
    ctx.beginPath();
    ctx.arc(0, 0, gr * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawGear(-mvR * 0.34, -mvR * 0.28, mvR * 0.24, 24, spin, '#D2B06F');
  drawGear(mvR * 0.12, -mvR * 0.38, mvR * 0.28, 28, -spin * 0.85, '#DFC388');
  drawGear(mvR * 0.28, mvR * 0.04, mvR * 0.2, 20, spin * 1.2, '#C8A464');

  // Rhodium Cotes de Geneve bridges with beveled edge
  const drawBridge = (pathFn: () => void) => {
    ctx.save();
    pathFn();
    const bGrad = ctx.createLinearGradient(-mvR, -mvR, mvR, mvR);
    bGrad.addColorStop(0, '#CBD3DF');
    bGrad.addColorStop(0.5, '#9BA6B6');
    bGrad.addColorStop(1, '#798495');
    ctx.fillStyle = bGrad;
    ctx.fill();

    // Beveled edge highlight
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.clip();
    // Vertical Cotes de Geneve stripes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = mvR * 0.06;
    for (let x = -mvR; x <= mvR; x += mvR * 0.14) {
      ctx.beginPath();
      ctx.moveTo(x, -mvR);
      ctx.lineTo(x, mvR);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawBridge(() => {
    ctx.beginPath();
    ctx.moveTo(-mvR * 0.85, -mvR * 0.48);
    ctx.quadraticCurveTo(0, -mvR * 0.08, mvR * 0.88, -mvR * 0.38);
    ctx.arc(0, 0, mvR * 0.94, -0.4, -Math.PI + 0.5, true);
    ctx.closePath();
  });

  drawBridge(() => {
    ctx.beginPath();
    ctx.moveTo(mvR * 0.08, -mvR * 0.02);
    ctx.quadraticCurveTo(mvR * 0.5, mvR * 0.08, mvR * 0.84, mvR * 0.32);
    ctx.arc(0, 0, mvR * 0.94, 0.34, 1.38, false);
    ctx.quadraticCurveTo(mvR * 0.16, mvR * 0.45, mvR * 0.08, -mvR * 0.02);
    ctx.closePath();
  });

  // Live beating balance wheel at 6 o'clock back view
  drawFlyingTourbillon(ctx, -mvR * 0.18, mvR * 0.45, mvR * 0.28, nowMs, powerReserveHours, nightMode);

  // Thermally blued screws + ruby jewels
  const screwCoords = [
    [-mvR * 0.56, -mvR * 0.42],
    [0, -mvR * 0.56],
    [mvR * 0.54, -mvR * 0.42],
    [mvR * 0.52, mvR * 0.36],
    [-mvR * 0.48, mvR * 0.34],
  ];
  for (const [sx, sy] of screwCoords) {
    ctx.fillStyle = '#1D5BB8';
    ctx.beginPath();
    ctx.arc(sx, sy, mvR * 0.036, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9BC2F6';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(sx - mvR * 0.024, sy - mvR * 0.01);
    ctx.lineTo(sx + mvR * 0.024, sy + mvR * 0.01);
    ctx.stroke();
  }

  // Semi-circular openworked oscillating weight (rotates on winding!)
  ctx.save();
  ctx.rotate(rotorAngle);
  ctx.globalAlpha = 0.9;
  const rotorGrad = ctx.createRadialGradient(0, 0, mvR * 0.3, 0, 0, mvR * 0.92);
  rotorGrad.addColorStop(0, 'rgba(20, 30, 48, 0.1)');
  rotorGrad.addColorStop(0.65, '#C8A568');
  rotorGrad.addColorStop(1, '#E9C88B');
  ctx.fillStyle = rotorGrad;
  ctx.beginPath();
  ctx.arc(0, 0, mvR * 0.92, 0.18, Math.PI - 0.18);
  ctx.lineTo(Math.cos(Math.PI - 0.18) * mvR * 0.68, Math.sin(Math.PI - 0.18) * mvR * 0.68);
  ctx.arc(0, 0, mvR * 0.68, Math.PI - 0.18, 0.18, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#F7E7C4';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Rotor spoke arms
  ctx.strokeStyle = '#D5B275';
  ctx.lineWidth = mvR * 0.045;
  for (const sa of [Math.PI * 0.3, Math.PI * 0.5, Math.PI * 0.7]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(sa) * mvR * 0.72, Math.sin(sa) * mvR * 0.72);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();

  // Exhibition sapphire inner bezel engraving
  ctx.strokeStyle = metal.mid;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, mvR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}
