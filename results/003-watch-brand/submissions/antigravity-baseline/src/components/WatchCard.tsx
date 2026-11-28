import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Eye, Plus } from 'lucide-react';
import type { Locale, Timepiece } from '../types/horology';
import { UI_COPY, t } from '../data/i18n';

interface WatchCardProps {
  piece: Timepiece;
  locale: Locale;
  isCompared: boolean;
  onInspect: (piece: Timepiece) => void;
  onToggleCompare: (piece: Timepiece) => void;
  index: number;
}

export function WatchCard({
  piece,
  locale,
  isCompared,
  onInspect,
  onToggleCompare,
  index,
}: WatchCardProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [glint, setGlint] = useState({ x: 50, y: 35, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setGlint({ x, y, active: true });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: (index % 3) * 0.08 }}
      className="group flex flex-col border border-[#C8A878]/18 bg-[#111318] transition-colors duration-500 hover:border-[#C8A878]/50"
    >
      {/* Recessed Studio Photography Stage */}
      <div
        ref={stageRef}
        onClick={() => onInspect(piece)}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setGlint((prev) => ({ ...prev, active: false }))}
        className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden bg-[#0D0E12]"
      >
        <img
          src={piece.image}
          alt={t(piece.name, locale)}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />

        {/* Subtle radial edge vignette to blend studio backdrop seamlessly */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, transparent 56%, rgba(13, 14, 18, 0.72) 100%)',
          }}
        />

        {/* Sapphire Crystal Specular Glint on Hover */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: glint.active ? 1 : 0,
            background: `radial-gradient(240px circle at ${glint.x}% ${glint.y}%, rgba(223, 194, 149, 0.14), transparent 70%)`,
          }}
        />

        {/* Top Badges */}
        <div className="absolute inset-x-4 top-4 flex items-center justify-between">
          <span className="border border-[#C8A878]/30 bg-[#0A0B0D]/80 backdrop-blur-sm px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-[#DFC295]">
            {piece.reference}
          </span>
          <span className="bg-[#0A0B0D]/80 backdrop-blur-sm px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[#9C968B]">
            {piece.calibre}
          </span>
        </div>

        {/* Bottom Subtle Inspect Cue */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#0A0B0D]/90 via-[#0A0B0D]/40 to-transparent px-5 pb-4 pt-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#DFC295]">
            <Eye className="h-3.5 w-3.5" />
            {t(UI_COPY.collections.exploreBtn, locale)}
          </span>
          <span className="font-mono text-[10px] text-[#9C968B]">
            {t(piece.editionLabel, locale)}
          </span>
        </div>
      </div>

      {/* Editorial Metadata Body */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8A878]">
            {t(piece.familyLabel, locale)}
          </p>
          <h3
            onClick={() => onInspect(piece)}
            className="mt-2 cursor-pointer font-serif text-2xl leading-snug text-[#F3EFE6] transition-colors group-hover:text-[#DFC295]"
          >
            {t(piece.name, locale)}
          </h3>
          <p className="mt-1.5 text-xs text-[#9C968B]">{t(piece.subtitle, locale)}</p>
        </div>

        <div className="mt-6">
          {/* Telemetry Bar */}
          <div className="grid grid-cols-3 border-y border-[#C8A878]/15 py-3 text-center font-mono text-[11px] tabular-nums">
            <div>
              <span className="block text-[9px] uppercase tracking-[0.16em] text-[#9C968B]">Ø</span>
              <span className="text-[#F3EFE6]">{piece.diameterMm} mm</span>
            </div>
            <div className="border-x border-[#C8A878]/15">
              <span className="block text-[9px] uppercase tracking-[0.16em] text-[#9C968B]">RESERVE</span>
              <span className="text-[#F3EFE6]">{piece.powerReserveHours} h</span>
            </div>
            <div>
              <span className="block text-[9px] uppercase tracking-[0.16em] text-[#9C968B]">FREQ</span>
              <span className="text-[#F3EFE6]">{piece.frequencyHz} Hz</span>
            </div>
          </div>

          {/* Price + Action Row */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-mono text-xs text-[#DFC295]">
              {t(piece.priceDisplay, locale)}
            </span>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleCompare(piece)}
                className={`inline-flex whitespace-nowrap items-center gap-1.5 border px-2.5 py-1.5 text-[10px] uppercase tracking-[0.12em] transition-colors ${
                  isCompared
                    ? 'border-[#C8A878] bg-[#C8A878]/15 text-[#DFC295]'
                    : 'border-[#C8A878]/25 text-[#9C968B] hover:border-[#C8A878]/60 hover:text-[#F3EFE6]'
                }`}
              >
                {isCompared ? <Check className="h-3 w-3 shrink-0" /> : <Plus className="h-3 w-3 shrink-0" />}
                <span>{t(isCompared ? UI_COPY.collections.addedCompare : UI_COPY.collections.addCompare, locale)}</span>
              </button>

              <button
                type="button"
                onClick={() => onInspect(piece)}
                className="whitespace-nowrap border border-[#C8A878]/50 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-[#F3EFE6] transition-all hover:bg-[#C8A878] hover:text-[#0A0B0D]"
              >
                {t(UI_COPY.collections.exploreBtn, locale)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
