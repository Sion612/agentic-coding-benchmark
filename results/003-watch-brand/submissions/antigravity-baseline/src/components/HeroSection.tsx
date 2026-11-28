import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ChevronDown } from 'lucide-react';
import type { Locale } from '../types/horology';
import { UI_COPY, t } from '../data/i18n';

interface HeroSectionProps {
  locale: Locale;
  onExploreCollections: () => void;
  onExploreCalibre: () => void;
}

export function HeroSection({
  locale,
  onExploreCollections,
  onExploreCalibre,
}: HeroSectionProps) {
  const [genevaClock, setGenevaClock] = useState('');

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Europe/Zurich',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
        setGenevaClock(formatted);
      } catch {
        setGenevaClock('10:10:00');
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      id="hero"
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#0A0B0D] pt-20"
    >
      {/* Background Studio Macro Watch Photography */}
      <div className="pointer-events-none absolute inset-0">
        <img
          src="/images/hero-chronographe.jpg"
          alt="Maison Valencour Souverain Tourbillon"
          className="h-full w-full object-cover object-center lg:object-right opacity-90"
        />
        {/* Left & Bottom Obsidian Atmospheric Scrims for ultra-high editorial legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0D] via-[#0A0B0D]/80 to-[#0A0B0D]/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0B0D] via-transparent to-[#0A0B0D]/60" />
      </div>

      {/* Main Editorial Grid */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-5 py-16 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          {/* Eyebrow + Hairline */}
          <div className="mb-6 flex items-center gap-4">
            <span className="h-px w-10 bg-[#C8A878]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#C8A878]">
              {t(UI_COPY.hero.eyebrow, locale)}
            </span>
          </div>

          {/* Manifesto Display Headline */}
          <h1 className="font-serif text-4xl leading-[1.08] font-normal tracking-[-0.015em] text-[#F3EFE6] sm:text-6xl lg:text-[4.5rem]">
            <span className="block">{t(UI_COPY.hero.titleLine1, locale)}</span>
            <span className="block italic text-[#DFC295]">{t(UI_COPY.hero.titleLine2, locale)}</span>
          </h1>

          {/* Editorial Subheadline */}
          <p className="mt-7 max-w-xl text-sm leading-relaxed text-[#C2BCB0] sm:text-base sm:leading-[1.8]">
            {t(UI_COPY.hero.subtitle, locale)}
          </p>

          {/* Action Pair */}
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreCollections}
              className="group inline-flex items-center gap-3 bg-[#C8A878] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#0A0B0D] transition-all hover:bg-[#DFC295]"
            >
              <span>{t(UI_COPY.hero.ctaPrimary, locale)}</span>
              <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>

            <button
              type="button"
              onClick={onExploreCalibre}
              className="inline-flex items-center gap-2.5 border border-[#C8A878]/45 bg-[#0A0B0D]/60 backdrop-blur-md px-6 py-3.5 text-xs uppercase tracking-[0.2em] text-[#F3EFE6] transition-all hover:border-[#C8A878] hover:text-[#DFC295]"
            >
              <span>{t(UI_COPY.hero.ctaSecondary, locale)}</span>
            </button>
          </div>

          {/* Subtle Flagship Tag */}
          <div className="mt-12 inline-flex items-center gap-4 border-l border-[#C8A878]/45 pl-4">
            <div>
              <p className="font-mono text-[10px] tracking-[0.24em] text-[#C8A878]">
                {t(UI_COPY.hero.featuredTag, locale)}
              </p>
              <p className="mt-0.5 font-serif text-base text-[#F3EFE6]/90">
                {t(UI_COPY.hero.featuredName, locale)}
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom Live Geneva Telemetry Strip */}
      <div className="relative z-10 border-t border-[#C8A878]/18 bg-[#0A0B0D]/80 backdrop-blur-md">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-4 px-5 py-4 sm:px-8 lg:grid-cols-4 lg:px-12">
          <div className="flex items-center gap-3">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C8A878] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C8A878]" />
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">
                {t(UI_COPY.hero.genevaTime, locale)}
              </p>
              <p className="font-mono text-xs tabular-nums tracking-[0.14em] text-[#F3EFE6]">
                {genevaClock || '10:10:00'} CET
              </p>
            </div>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">
              {t(UI_COPY.hero.frequencyLabel, locale)}
            </p>
            <p className="whitespace-nowrap font-mono text-xs tabular-nums tracking-[0.12em] text-[#F3EFE6]">
              21,600 vph · 3.0 Hz
            </p>
          </div>

          <div className="hidden lg:block">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">
              {t(UI_COPY.hero.hallmarkLabel, locale)}
            </p>
            <p className="font-mono text-xs tracking-[0.12em] text-[#DFC295]">
              {t(UI_COPY.hero.hallmarkValue, locale)}
            </p>
          </div>

          <div className="flex items-center justify-end">
            <a
              href="#collections"
              className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#9C968B] transition-colors hover:text-[#C8A878]"
            >
              <span>{t(UI_COPY.hero.scrollCue, locale)}</span>
              <ChevronDown className="h-3.5 w-3.5 animate-bounce" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
