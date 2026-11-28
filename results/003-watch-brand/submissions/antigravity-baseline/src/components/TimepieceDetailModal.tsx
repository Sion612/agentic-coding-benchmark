import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Compass, Cpu, Plus, Search, Sparkles, X } from 'lucide-react';
import type { Locale, Timepiece } from '../types/horology';
import { UI_COPY, t } from '../data/i18n';

interface TimepieceDetailModalProps {
  piece: Timepiece | null;
  locale: Locale;
  isCompared: boolean;
  onClose: () => void;
  onToggleCompare: (piece: Timepiece) => void;
  onBookViewing: (piece: Timepiece) => void;
  onCustomizeFromPiece: (piece: Timepiece) => void;
}

type InspectionMode = 'dial' | 'calibre' | 'wrist';

export function TimepieceDetailModal({
  piece,
  locale,
  isCompared,
  onClose,
  onToggleCompare,
  onBookViewing,
  onCustomizeFromPiece,
}: TimepieceDetailModalProps) {
  const [mode, setMode] = useState<InspectionMode>('dial');
  const [loupeEnabled, setLoupeEnabled] = useState(true);
  const [loupePos, setLoupePos] = useState({ x: 50, y: 48, active: false });
  const [wristSizeCm, setWristSizeCm] = useState<15.5 | 17.0 | 18.5>(17.0);
  const dialStageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!piece) return;
    setMode('dial');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [piece, onClose]);

  if (!piece) return null;

  const handleLoupeMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = dialStageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    setLoupePos({ x, y, active: true });
  };

  // Approximate wrist top-down width in mm (typically ~3.25x circumference-derived span)
  const wristWidthMm = wristSizeCm === 15.5 ? 50 : wristSizeCm === 17.0 ? 55 : 61;
  const lugCoveragePct = Math.min(96, Math.round((piece.lugToLugMm / wristWidthMm) * 100));

  const specs = [
    { label: t(UI_COPY.detail.specCalibre, locale), value: piece.calibre },
    {
      label: t(UI_COPY.detail.specDimensions, locale),
      value: `Ø ${piece.diameterMm} mm × ${piece.thicknessMm} mm (L2L ${piece.lugToLugMm} mm)`,
    },
    {
      label: t(UI_COPY.detail.specComponents, locale),
      value: `${piece.components} / ${piece.jewels} Rubis`,
    },
    {
      label: t(UI_COPY.detail.specFrequency, locale),
      value: `${piece.frequencyVph.toLocaleString()} vph (${piece.frequencyHz} Hz)`,
    },
    { label: t(UI_COPY.detail.specReserve, locale), value: `${piece.powerReserveHours} h` },
    { label: t(UI_COPY.detail.specMaterial, locale), value: t(piece.caseMaterial, locale) },
    { label: t(UI_COPY.detail.specDial, locale), value: t(piece.dialFinish, locale) },
    { label: t(UI_COPY.detail.specStrap, locale), value: t(piece.strap, locale) },
    { label: t(UI_COPY.detail.specEdition, locale), value: t(piece.editionLabel, locale) },
    { label: t(UI_COPY.detail.specWater, locale), value: piece.waterResistance },
    { label: t(UI_COPY.detail.specCert, locale), value: t(piece.certification, locale) },
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0B0D]/90 backdrop-blur-xl p-3 sm:p-6 lg:p-10"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.35 }}
          onClick={(e) => e.stopPropagation()}
          className="relative grid max-h-[92vh] w-full max-w-6xl grid-cols-1 overflow-y-auto border border-[#C8A878]/30 bg-[#0D0E12] lg:grid-cols-12 lg:overflow-hidden"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection salon"
            className="absolute right-4 top-4 z-30 flex h-10 w-10 items-center justify-center border border-[#C8A878]/30 bg-[#0A0B0D]/80 text-[#F3EFE6] transition-colors hover:border-[#C8A878] hover:text-[#DFC295]"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Left: Interactive Horological Inspection Stage */}
          <div className="flex flex-col border-b border-[#C8A878]/20 bg-[#090A0D] p-5 sm:p-7 lg:col-span-6 lg:border-b-0 lg:border-r">
            {/* Mode Switcher */}
            <div className="flex flex-wrap items-center gap-2 pr-12">
              <button
                type="button"
                onClick={() => setMode('dial')}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] tracking-[0.12em] transition-colors ${
                  mode === 'dial'
                    ? 'border-[#C8A878] bg-[#C8A878] text-[#0A0B0D] font-medium'
                    : 'border-[#C8A878]/25 text-[#9C968B] hover:text-[#F3EFE6]'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                <span>{t(UI_COPY.detail.modeDial, locale)}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('calibre')}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] tracking-[0.12em] transition-colors ${
                  mode === 'calibre'
                    ? 'border-[#C8A878] bg-[#C8A878] text-[#0A0B0D] font-medium'
                    : 'border-[#C8A878]/25 text-[#9C968B] hover:text-[#F3EFE6]'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>{t(UI_COPY.detail.modeCalibre, locale)}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('wrist')}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] tracking-[0.12em] transition-colors ${
                  mode === 'wrist'
                    ? 'border-[#C8A878] bg-[#C8A878] text-[#0A0B0D] font-medium'
                    : 'border-[#C8A878]/25 text-[#9C968B] hover:text-[#F3EFE6]'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>{t(UI_COPY.detail.modeWrist, locale)}</span>
              </button>
            </div>

            {/* Stage Content */}
            <div className="mt-5 flex-1 flex flex-col justify-center">
              {mode === 'dial' && (
                <div>
                  <div
                    ref={dialStageRef}
                    onMouseMove={handleLoupeMove}
                    onMouseEnter={() => setLoupePos((p) => ({ ...p, active: true }))}
                    onMouseLeave={() => setLoupePos((p) => ({ ...p, active: false }))}
                    className={`relative mx-auto aspect-[3/4] max-h-[500px] w-full overflow-hidden border border-[#C8A878]/18 bg-[#0D0E12] ${
                      loupeEnabled ? 'cursor-crosshair' : ''
                    }`}
                  >
                    <img
                      src={piece.image}
                      alt={t(piece.name, locale)}
                      className="h-full w-full object-cover object-center"
                    />

                    {/* 2.6x Watchmaker's Brass Loupe Lens */}
                    {loupeEnabled && loupePos.active && (
                      <div
                        className="pointer-events-none absolute h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#C8A878] shadow-[0_0_40px_rgba(0,0,0,0.85),inset_0_0_18px_rgba(200,168,120,0.28)]"
                        style={{
                          left: `${loupePos.x}%`,
                          top: `${loupePos.y}%`,
                          backgroundImage: `url(${piece.image})`,
                          backgroundRepeat: 'no-repeat',
                          backgroundSize: '260% 260%',
                          backgroundPosition: `${loupePos.x}% ${loupePos.y}%`,
                        }}
                      >
                        <div className="absolute inset-0 rounded-full border border-[#F3EFE6]/15" />
                        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-[#0A0B0D]/80 px-1.5 py-0.5 font-mono text-[9px] text-[#DFC295]">
                          2.6× LOUPE
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-[#9C968B]">{t(UI_COPY.detail.loupeHint, locale)}</p>
                    <button
                      type="button"
                      onClick={() => setLoupeEnabled((v) => !v)}
                      className={`shrink-0 border px-3 py-1 font-mono text-[10px] tracking-[0.14em] transition-colors ${
                        loupeEnabled
                          ? 'border-[#C8A878] text-[#DFC295]'
                          : 'border-[#C8A878]/25 text-[#9C968B]'
                      }`}
                    >
                      {t(UI_COPY.detail.loupeToggle, locale)}: {loupeEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'calibre' && (
                <div className="flex flex-col items-center justify-center border border-[#C8A878]/18 bg-[#0D0E12] p-6">
                  <svg viewBox="0 0 360 360" className="w-full max-w-[360px]">
                    <defs>
                      <radialGradient id="calibrePlate" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#1B1E26" />
                        <stop offset="85%" stopColor="#101217" />
                        <stop offset="100%" stopColor="#090A0D" />
                      </radialGradient>
                    </defs>
                    <circle cx="180" cy="180" r="154" fill="url(#calibrePlate)" stroke="#C8A878" strokeOpacity="0.45" strokeWidth="1.5" />
                    <circle cx="180" cy="180" r="144" fill="none" stroke="#C8A878" strokeOpacity="0.18" strokeDasharray="3 5" />

                    {/* Côtes de Genève architectural bridge lines */}
                    {Array.from({ length: 14 }).map((_, i) => (
                      <line
                        key={i}
                        x1={56 + i * 18}
                        y1={64}
                        x2={56 + i * 18}
                        y2={210}
                        stroke="#F3EFE6"
                        strokeOpacity="0.06"
                        strokeWidth="1"
                      />
                    ))}

                    {/* Twin Mainspring Barrels */}
                    <g opacity="0.9">
                      <circle cx="128" cy="128" r="46" fill="none" stroke="#C8A878" strokeWidth="1.2" strokeDasharray="6 3" />
                      <circle cx="128" cy="128" r="18" fill="#161920" stroke="#C8A878" strokeWidth="1" />
                      <circle cx="232" cy="128" r="46" fill="none" stroke="#C8A878" strokeWidth="1.2" strokeDasharray="6 3" />
                      <circle cx="232" cy="128" r="18" fill="#161920" stroke="#C8A878" strokeWidth="1" />
                    </g>

                    {/* Going Train Center Wheel */}
                    <circle cx="180" cy="180" r="34" fill="none" stroke="#DFC295" strokeOpacity="0.5" strokeWidth="1.2" />
                    <circle cx="180" cy="180" r="8" fill="#9E2A3B" stroke="#C8A878" strokeWidth="1.2" />

                    {/* Oscillating Balance Wheel at 6 o'clock */}
                    <g>
                      <circle cx="180" cy="258" r="36" fill="none" stroke="#C8A878" strokeWidth="2">
                        <animateTransform
                          attributeName="transform"
                          type="rotate"
                          values="-22 180 258; 22 180 258; -22 180 258"
                          dur={`${1 / piece.frequencyHz}s`}
                          repeatCount="indefinite"
                        />
                      </circle>
                      <line x1="144" y1="258" x2="216" y2="258" stroke="#C8A878" strokeWidth="1.5">
                        <animateTransform
                          attributeName="transform"
                          type="rotate"
                          values="-22 180 258; 22 180 258; -22 180 258"
                          dur={`${1 / piece.frequencyHz}s`}
                          repeatCount="indefinite"
                        />
                      </line>
                      <circle cx="180" cy="258" r="5" fill="#9E2A3B" stroke="#DFC295" strokeWidth="1" />
                    </g>

                    {/* Blued Steel Screws */}
                    {[
                      [88, 178],
                      [272, 178],
                      [180, 68],
                      [122, 232],
                      [238, 232],
                    ].map(([cx, cy], idx) => (
                      <circle key={idx} cx={cx} cy={cy} r="4" fill="#2D5A8E" stroke="#C8A878" strokeOpacity="0.6" strokeWidth="0.8" />
                    ))}

                    <text x="180" y="34" textAnchor="middle" fill="#C8A878" fontSize="9" fontFamily="JetBrains Mono" letterSpacing="3">
                      {piece.calibre.toUpperCase()} · {piece.components} PARTS
                    </text>
                  </svg>
                  <p className="mt-3 text-center font-mono text-[11px] tracking-[0.14em] text-[#9C968B]">
                    {piece.frequencyVph.toLocaleString()} vph · {piece.jewels} Jewels · {piece.powerReserveHours}h Reserve
                  </p>
                </div>
              )}

              {mode === 'wrist' && (
                <div className="border border-[#C8A878]/18 bg-[#0D0E12] p-6">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A878]">
                    {t(UI_COPY.detail.wristSelect, locale)}
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {([15.5, 17.0, 18.5] as const).map((cm) => (
                      <button
                        key={cm}
                        type="button"
                        onClick={() => setWristSizeCm(cm)}
                        className={`border py-2 px-2 text-center font-mono text-[11px] transition-colors ${
                          wristSizeCm === cm
                            ? 'border-[#C8A878] bg-[#C8A878]/15 text-[#DFC295]'
                            : 'border-[#C8A878]/20 text-[#9C968B] hover:text-[#F3EFE6]'
                        }`}
                      >
                        {cm} cm
                      </button>
                    ))}
                  </div>

                  {/* Proportional Architectural Wrist Silhouette */}
                  <div className="relative mt-6 flex h-72 items-center justify-center overflow-hidden border border-[#C8A878]/12 bg-[#090A0D]">
                    {/* Wrist arm band horizontally representing wrist top-down width */}
                    <div
                      className="relative flex items-center justify-center border-y border-[#C8A878]/30 bg-[#171920] transition-all duration-300"
                      style={{
                        width: '100%',
                        height: `${Math.round(wristWidthMm * 3.1)}px`,
                      }}
                    >
                      <span className="absolute left-4 top-2 font-mono text-[9px] tracking-[0.16em] text-[#9C968B]">
                        WRIST {wristSizeCm} CM (~{wristWidthMm} MM SPAN)
                      </span>

                      {/* Watch Lugs & Case scaled proportionally to wrist height */}
                      <div
                        className="relative flex items-center justify-center transition-all duration-300"
                        style={{
                          height: `${Math.round(piece.lugToLugMm * 3.1)}px`,
                          width: `${Math.round(piece.diameterMm * 3.1)}px`,
                        }}
                      >
                        {/* Strap vertical band */}
                        <div className="absolute inset-y-0 w-1/2 border-x border-[#C8A878]/30 bg-[#1E1A16]" />
                        {/* Case */}
                        <div
                          className="relative z-10 flex items-center justify-center rounded-full border-2 border-[#C8A878] bg-[#0D0E12] shadow-[0_12px_30px_rgba(0,0,0,0.85)]"
                          style={{
                            width: `${Math.round(piece.diameterMm * 3.1)}px`,
                            height: `${Math.round(piece.diameterMm * 3.1)}px`,
                          }}
                        >
                          <img
                            src={piece.image}
                            alt=""
                            className="h-[82%] w-[82%] rounded-full object-cover"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-[#9C968B]">
                      {t(UI_COPY.detail.lugRatio, locale)}:{' '}
                      <strong className="text-[#DFC295] tabular-nums">{lugCoveragePct}%</strong>
                    </span>
                    <span className="text-[#DFC295]">
                      {lugCoveragePct <= 86
                        ? t(UI_COPY.detail.fitVerdictIdeal, locale)
                        : t(UI_COPY.detail.fitVerdictPresence, locale)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Horological Dossier */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:max-h-[92vh] lg:overflow-y-auto">
            <div>
              <div className="flex items-center gap-3 pr-10">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8A878]">
                  {t(piece.familyLabel, locale)}
                </span>
                <span className="h-3 w-px bg-[#C8A878]/30" />
                <span className="font-mono text-[10px] tracking-[0.18em] text-[#9C968B]">
                  {piece.reference}
                </span>
              </div>

              <h2 className="mt-3 font-serif text-3xl leading-tight text-[#F3EFE6] sm:text-4xl">
                {t(piece.name, locale)}
              </h2>
              <p className="mt-1.5 text-sm text-[#C8A878]">{t(piece.subtitle, locale)}</p>

              <p className="mt-5 text-sm leading-relaxed text-[#D4CEC2]">
                {t(piece.story, locale)}
              </p>

              {/* Spec Table */}
              <div className="mt-6 border-t border-[#C8A878]/20">
                {specs.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-12 gap-2 border-b border-[#C8A878]/12 py-2.5 text-xs"
                  >
                    <span className="col-span-5 text-[#9C968B]">{row.label}</span>
                    <span className="col-span-7 text-right font-mono text-[11px] text-[#F3EFE6]">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* Artisanal Finishing Note */}
              <div className="mt-5 border border-[#C8A878]/20 bg-[#111318] p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A878]">
                  {t(UI_COPY.detail.finishingTitle, locale)}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#C2BCB0]">
                  {t(piece.finishingNotes, locale)}
                </p>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-7 border-t border-[#C8A878]/20 pt-5">
              <div className="mb-4 flex items-baseline justify-between">
                <span className="text-xs text-[#9C968B]">{t(UI_COPY.atelier.estimateLabel, locale)}</span>
                <span className="font-mono text-base text-[#DFC295]">
                  {t(piece.priceDisplay, locale)}
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onBookViewing(piece)}
                  className="flex-1 bg-[#C8A878] py-3.5 px-5 text-xs font-medium uppercase tracking-[0.2em] text-[#0A0B0D] transition-colors hover:bg-[#DFC295]"
                >
                  {t(UI_COPY.detail.requestViewing, locale)}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleCompare(piece)}
                  className={`inline-flex items-center justify-center gap-2 border px-4 py-3.5 text-xs uppercase tracking-[0.16em] transition-colors ${
                    isCompared
                      ? 'border-[#C8A878] bg-[#C8A878]/15 text-[#DFC295]'
                      : 'border-[#C8A878]/35 text-[#F3EFE6] hover:border-[#C8A878]'
                  }`}
                >
                  {isCompared ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>{t(isCompared ? UI_COPY.collections.addedCompare : UI_COPY.collections.addCompare, locale)}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onCustomizeFromPiece(piece)}
                  className="inline-flex items-center justify-center gap-2 border border-[#C8A878]/35 px-4 py-3.5 text-xs uppercase tracking-[0.14em] text-[#DFC295] transition-colors hover:border-[#C8A878]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t(UI_COPY.detail.inspireBespoke, locale)}</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
