import { useEffect, useRef, useState } from 'react';
import type { BespokeConfig } from '../types/horology';

interface BespokeWatchRendererProps {
  config: BespokeConfig;
  viewSide: 'front' | 'back';
  liveTime: boolean;
}

const METAL_PALETTES = {
  'rose-gold': { rim1: '#E5C697', rim2: '#A88250', rim3: '#C8A878', crown: '#C8A878' },
  platinum: { rim1: '#F1F3F6', rim2: '#9BA2AD', rim3: '#D6D9DF', crown: '#CFD4DC' },
  'white-gold': { rim1: '#E8EBEF', rim2: '#8F959F', rim3: '#C7CBD1', crown: '#C7CBD1' },
  titanium: { rim1: '#B5BAC2', rim2: '#636973', rim3: '#8D939C', crown: '#8D939C' },
} as const;

const DIAL_PALETTES = {
  aventurine: { bg1: '#162542', bg2: '#080E1C', indexColor: '#E5D3B3', subRing: '#C8A878' },
  'grand-feu-ivory': { bg1: '#F5EFE2', bg2: '#E2D8C4', indexColor: '#1B1A17', subRing: '#8B6D43' },
  'obsidian-guilloche': { bg1: '#1C1E24', bg2: '#0B0C0F', indexColor: '#DFC295', subRing: '#C8A878' },
  'smoked-salmon': { bg1: '#D99E7F', bg2: '#7A4C38', indexColor: '#1A1412', subRing: '#F3EFE6' },
  'emerald-lacquer': { bg1: '#173E31', bg2: '#081914', indexColor: '#DFC295', subRing: '#C8A878' },
} as const;

const STRAP_PALETTES = {
  'espresso-alligator': { main: '#2B1E18', stitch: '#523C30' },
  'navy-alligator': { main: '#162133', stitch: '#2D4161' },
  'cognac-alligator': { main: '#6E3F24', stitch: '#995E3B' },
  'satin-bracelet': { main: '#7C828B', stitch: '#A8AEB8' },
} as const;

export function BespokeWatchRenderer({
  config,
  viewSide,
  liveTime,
}: BespokeWatchRendererProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      setNow(new Date());
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 10, ry: nx * 12 });
  };

  const metal = METAL_PALETTES[config.metal];
  const dial = DIAL_PALETTES[config.dial];
  const strap = STRAP_PALETTES[config.strap];

  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const secAngle = seconds * 6;
  const minAngle = liveTime ? now.getMinutes() * 6 + seconds * 0.1 : 60;
  const hourAngle = liveTime
    ? ((now.getHours() % 12) + now.getMinutes() / 60) * 30
    : 305;

  const handStroke =
    config.hands === 'blued-breguet'
      ? '#2D5A8E'
      : config.hands === 'rose-dauphine'
        ? '#C8A878'
        : '#D8DCE2';

  const tourbAngle = seconds * 6;
  const balanceOsc = Math.sin(seconds * Math.PI * 6) * 24;

  const engravingText = (config.engraving.trim() || 'MAISON VALENCOUR · PIÈCE UNIQUE').toUpperCase();

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="relative flex h-[480px] sm:h-[560px] w-full items-center justify-center overflow-hidden border border-[#C8A878]/22 bg-[#090A0D]"
    >
      {/* Subtle Radial Studio Aura */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(200,168,120,0.09) 0%, rgba(10,11,13,0) 62%)',
        }}
      />

      <div
        className="transition-transform duration-200 ease-out"
        style={{
          transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        <svg viewBox="0 0 360 460" className="h-[430px] sm:h-[500px] w-auto drop-shadow-[0_24px_45px_rgba(0,0,0,0.85)]">
          <defs>
            <linearGradient id="caseMetalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={metal.rim1} />
              <stop offset="48%" stopColor={metal.rim3} />
              <stop offset="100%" stopColor={metal.rim2} />
            </linearGradient>

            <radialGradient id="dialSurfaceGrad" cx="45%" cy="38%" r="65%">
              <stop offset="0%" stopColor={dial.bg1} />
              <stop offset="100%" stopColor={dial.bg2} />
            </radialGradient>

            <linearGradient id="crystalGlint" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
              <stop offset="38%" stopColor="#FFFFFF" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <path id="casebackArcTop" d="M 88 230 A 92 92 0 1 1 272 230" />
            <path id="casebackArcBottom" d="M 272 230 A 92 92 0 1 1 88 230" />
          </defs>

          {/* Upper & Lower Strap / Bracelet */}
          <g>
            <path d="M 134 32 L 226 32 L 218 120 L 142 120 Z" fill={strap.main} stroke={strap.stitch} strokeWidth="1.2" />
            <path d="M 142 340 L 218 340 L 226 428 L 134 428 Z" fill={strap.main} stroke={strap.stitch} strokeWidth="1.2" />
            {config.strap === 'satin-bracelet' ? (
              <>
                {[54, 76, 98, 360, 382, 404].map((y) => (
                  <line key={y} x1="138" y1={y} x2="222" y2={y} stroke="#23262C" strokeWidth="1.5" />
                ))}
              </>
            ) : (
              <>
                <line x1="145" y1="38" x2="149" y2="112" stroke={strap.stitch} strokeDasharray="3 4" strokeWidth="1" />
                <line x1="215" y1="38" x2="211" y2="112" stroke={strap.stitch} strokeDasharray="3 4" strokeWidth="1" />
                <line x1="149" y1="348" x2="145" y2="422" stroke={strap.stitch} strokeDasharray="3 4" strokeWidth="1" />
                <line x1="211" y1="348" x2="215" y2="422" stroke={strap.stitch} strokeDasharray="3 4" strokeWidth="1" />
              </>
            )}
          </g>

          {/* Sculpted Case Lugs */}
          <path d="M 122 104 L 144 96 L 152 138 L 128 148 Z" fill="url(#caseMetalGrad)" />
          <path d="M 238 104 L 216 96 L 208 138 L 232 148 Z" fill="url(#caseMetalGrad)" />
          <path d="M 128 312 L 152 322 L 144 364 L 122 356 Z" fill="url(#caseMetalGrad)" />
          <path d="M 232 312 L 208 322 L 216 364 L 238 356 Z" fill="url(#caseMetalGrad)" />

          {/* Fluted Crown */}
          <rect x="298" y="214" width="14" height="32" rx="3" fill="url(#caseMetalGrad)" stroke="#0A0B0D" strokeOpacity="0.35" />
          {[218, 223, 228, 233, 238, 243].map((cy) => (
            <line key={cy} x1="300" y1={cy} x2="311" y2={cy} stroke="#0A0B0D" strokeOpacity="0.3" strokeWidth="1" />
          ))}

          {/* Outer Bezel */}
          <circle cx="180" cy="230" r="122" fill="url(#caseMetalGrad)" />
          <circle cx="180" cy="230" r="113" fill="none" stroke="#0A0B0D" strokeOpacity="0.25" strokeWidth="1" />

          {viewSide === 'front' ? (
            <g>
              {/* Main Dial */}
              <circle cx="180" cy="230" r="106" fill="url(#dialSurfaceGrad)" />

              {/* Dial Surface Artistry Details */}
              {config.dial === 'aventurine' && (
                <g opacity="0.85">
                  {[
                    [142, 175], [218, 168], [130, 224], [240, 212], [156, 285],
                    [210, 278], [190, 152], [116, 198], [248, 255], [166, 204],
                    [202, 232], [134, 260], [225, 194], [176, 180], [150, 240],
                  ].map(([sx, sy], i) => (
                    <circle key={i} cx={sx} cy={sy} r={i % 3 === 0 ? 1.2 : 0.7} fill="#F5E5C0" />
                  ))}
                </g>
              )}

              {config.dial === 'obsidian-guilloche' && (
                <g opacity="0.22">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <circle
                      key={i}
                      cx="180"
                      cy="230"
                      r={18 + i * 7.5}
                      fill="none"
                      stroke="#C8A878"
                      strokeWidth="0.6"
                      strokeDasharray="2 3"
                    />
                  ))}
                </g>
              )}

              {/* Railway Minute Track */}
              <circle cx="180" cy="230" r="97" fill="none" stroke={dial.indexColor} strokeOpacity="0.35" strokeWidth="0.8" />
              {Array.from({ length: 60 }).map((_, i) => {
                const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
                const isHour = i % 5 === 0;
                const r1 = isHour ? 86 : 92;
                const r2 = 97;
                return (
                  <line
                    key={i}
                    x1={180 + Math.cos(a) * r1}
                    y1={230 + Math.sin(a) * r1}
                    x2={180 + Math.cos(a) * r2}
                    y2={230 + Math.sin(a) * r2}
                    stroke={dial.indexColor}
                    strokeWidth={isHour ? 1.8 : 0.6}
                    strokeOpacity={isHour ? 0.9 : 0.45}
                  />
                );
              })}

              {/* Brand Lockup */}
              <text
                x="180"
                y="175"
                textAnchor="middle"
                fill={dial.indexColor}
                fontSize="8.5"
                fontFamily="Cormorant Garamond"
                letterSpacing="3"
              >
                VALENCOUR
              </text>
              <text
                x="180"
                y="186"
                textAnchor="middle"
                fill={dial.subRing}
                fontSize="5.5"
                fontFamily="JetBrains Mono"
                letterSpacing="2"
              >
                GENÈVE
              </text>

              {/* 6 o'clock Complication */}
              {config.complication === 'tourbillon' && (
                <g transform="translate(180, 280)">
                  <circle r="28" fill="#0B0C10" stroke={dial.subRing} strokeWidth="1.4" />
                  <g transform={`rotate(${tourbAngle})`}>
                    <circle r="23" fill="none" stroke="#C8A878" strokeWidth="1" />
                    <line x1="-23" y1="0" x2="23" y2="0" stroke="#D8DCE2" strokeWidth="1.4" />
                    <line x1="0" y1="-23" x2="0" y2="23" stroke="#D8DCE2" strokeWidth="1.4" />
                    <g transform={`rotate(${balanceOsc})`}>
                      <circle r="15" fill="none" stroke="#DFC295" strokeWidth="1.8" />
                      <line x1="-15" y1="0" x2="15" y2="0" stroke="#DFC295" strokeWidth="1" />
                    </g>
                    <circle r="3.5" fill="#9E2A3B" stroke="#DFC295" strokeWidth="0.8" />
                  </g>
                </g>
              )}

              {config.complication === 'moonphase' && (
                <g transform="translate(180, 280)">
                  <circle r="27" fill="#0F1B33" stroke={dial.subRing} strokeWidth="1.3" />
                  <circle cx="-6" cy="-4" r="9.5" fill="#DFC295" />
                  <circle cx="-11" cy="-9" r="1.2" fill="#E5C697" opacity="0.7" />
                  <circle cx="11" cy="-8" r="1" fill="#F3EFE6" />
                  <circle cx="14" cy="4" r="0.8" fill="#F3EFE6" />
                  <path d="M -27 6 Q -12 -6 0 4 Q 12 -6 27 6 A 27 27 0 0 1 -27 6 Z" fill={dial.bg2} stroke={dial.subRing} strokeWidth="0.8" />
                </g>
              )}

              {config.complication === 'small-seconds' && (
                <g transform="translate(180, 280)">
                  <circle r="25" fill="none" stroke={dial.subRing} strokeWidth="1" strokeOpacity="0.8" />
                  {Array.from({ length: 12 }).map((_, idx) => {
                    const a = (idx / 12) * Math.PI * 2;
                    return (
                      <line
                        key={idx}
                        x1={Math.cos(a) * 20}
                        y1={Math.sin(a) * 20}
                        x2={Math.cos(a) * 24}
                        y2={Math.sin(a) * 24}
                        stroke={dial.indexColor}
                        strokeWidth="0.8"
                      />
                    );
                  })}
                  <g transform={`rotate(${secAngle})`}>
                    <line x1="0" y1="6" x2="0" y2="-21" stroke={handStroke} strokeWidth="1.2" />
                    <circle r="2.2" fill={handStroke} />
                  </g>
                </g>
              )}

              {/* Hour Hand */}
              <g transform={`rotate(${hourAngle} 180 230)`}>
                {config.hands === 'rose-dauphine' ? (
                  <polygon points="180,170 185,230 180,242 175,230" fill={handStroke} />
                ) : (
                  <>
                    <line x1="180" y1="242" x2="180" y2="174" stroke={handStroke} strokeWidth="2.8" strokeLinecap="round" />
                    {config.hands === 'blued-breguet' && (
                      <circle cx="180" cy="186" r="4.5" fill="none" stroke={handStroke} strokeWidth="1.6" />
                    )}
                  </>
                )}
              </g>

              {/* Minute Hand */}
              <g transform={`rotate(${minAngle} 180 230)`}>
                {config.hands === 'rose-dauphine' ? (
                  <polygon points="180,144 183.5,230 180,244 176.5,230" fill={handStroke} />
                ) : (
                  <>
                    <line x1="180" y1="245" x2="180" y2="146" stroke={handStroke} strokeWidth="2.1" strokeLinecap="round" />
                    {config.hands === 'blued-breguet' && (
                      <circle cx="180" cy="160" r="3.8" fill="none" stroke={handStroke} strokeWidth="1.4" />
                    )}
                  </>
                )}
              </g>

              {/* Center Pin */}
              <circle cx="180" cy="230" r="4" fill={metal.rim1} stroke="#0A0B0D" strokeWidth="0.8" />

              {/* Sapphire Glint Overlay */}
              <circle cx="180" cy="230" r="106" fill="url(#crystalGlint)" className="pointer-events-none" />
            </g>
          ) : (
            /* Sapphire Exhibition Caseback with Live Curved Hand Engraving */
            <g>
              <circle cx="180" cy="230" r="106" fill="#181A20" />
              <circle cx="180" cy="230" r="82" fill="#0B0C10" stroke="#C8A878" strokeOpacity="0.45" strokeWidth="1.2" />

              {/* Exhibition Calibre Silhouette */}
              <circle cx="180" cy="230" r="76" fill="none" stroke="#C8A878" strokeOpacity="0.2" strokeDasharray="3 4" />
              <circle cx="152" cy="202" r="24" fill="#171920" stroke="#C8A878" strokeOpacity="0.6" strokeWidth="1.2" />
              <circle cx="208" cy="202" r="24" fill="#171920" stroke="#C8A878" strokeOpacity="0.6" strokeWidth="1.2" />
              <g transform="translate(180, 266)">
                <g transform={`rotate(${tourbAngle})`}>
                  <circle r="21" fill="none" stroke="#DFC295" strokeWidth="1.4" />
                  <line x1="-20" y1="0" x2="20" y2="0" stroke="#C8A878" strokeWidth="1.2" />
                  <circle r="3" fill="#9E2A3B" />
                </g>
              </g>

              {/* Top Curved Custom Engraving */}
              <text
                fill={metal.rim1}
                fontSize="8.2"
                fontFamily="Cormorant Garamond"
                letterSpacing="2.4"
              >
                <textPath href="#casebackArcTop" startOffset="50%" textAnchor="middle">
                  {engravingText}
                </textPath>
              </text>

              {/* Bottom Manufacture Hallmark */}
              <text
                fill="#C8A878"
                fontSize="7"
                fontFamily="JetBrains Mono"
                letterSpacing="2"
              >
                <textPath href="#casebackArcBottom" startOffset="50%" textAnchor="middle">
                  ATELIER SUR-MESURE · GENÈVE
                </textPath>
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
