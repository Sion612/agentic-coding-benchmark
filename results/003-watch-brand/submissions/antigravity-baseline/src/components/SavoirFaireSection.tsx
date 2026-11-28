import { useState } from 'react';
import { motion } from 'framer-motion';
import type { CraftPillar, Locale } from '../types/horology';
import { CRAFT_PILLARS, HERITAGE_MILESTONES } from '../data/heritage';
import { UI_COPY, t } from '../data/i18n';

interface SavoirFaireSectionProps {
  locale: Locale;
}

function CraftVectorIllustration({ id }: { id: CraftPillar['id'] }) {
  if (id === 'anglage') {
    return (
      <svg viewBox="0 0 220 140" className="h-32 w-full">
        <path d="M 24 102 L 88 38 L 194 38 L 146 102 Z" fill="none" stroke="#161513" strokeWidth="1.2" />
        <path d="M 32 98 L 92 43 L 184 43" fill="none" stroke="#9A7847" strokeWidth="2.2" />
        <circle cx="122" cy="70" r="14" fill="none" stroke="#161513" strokeWidth="1" />
        <circle cx="122" cy="70" r="5" fill="#9A7847" />
        <line x1="60" y1="30" x2="96" y2="54" stroke="#9A7847" strokeDasharray="3 3" strokeWidth="1" />
      </svg>
    );
  }
  if (id === 'guillochage') {
    return (
      <svg viewBox="0 0 220 140" className="h-32 w-full">
        <circle cx="110" cy="70" r="52" fill="none" stroke="#161513" strokeWidth="1.2" />
        {[14, 24, 34, 44].map((r) => (
          <circle key={r} cx="110" cy="70" r={r} fill="none" stroke="#9A7847" strokeWidth="0.9" strokeDasharray="3 3" />
        ))}
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={110 + Math.cos(a) * 14}
              y1={70 + Math.sin(a) * 14}
              x2={110 + Math.cos(a) * 52}
              y2={70 + Math.sin(a) * 52}
              stroke="#161513"
              strokeOpacity="0.3"
              strokeWidth="0.8"
            />
          );
        })}
      </svg>
    );
  }
  if (id === 'email') {
    return (
      <svg viewBox="0 0 220 140" className="h-32 w-full">
        <ellipse cx="110" cy="72" rx="68" ry="44" fill="#EAE3D5" stroke="#161513" strokeWidth="1.2" />
        <ellipse cx="110" cy="72" rx="54" ry="34" fill="none" stroke="#9A7847" strokeWidth="1" />
        <path d="M 65 92 Q 110 38 155 92" fill="none" stroke="#9A7847" strokeWidth="1.4" />
        <text x="110" y="76" textAnchor="middle" fill="#161513" fontSize="11" fontFamily="JetBrains Mono">
          820°C × 8
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 220 140" className="h-32 w-full">
      <path d="M 35 72 Q 72 28 110 72 T 185 72" fill="none" stroke="#161513" strokeWidth="1.4" />
      <path d="M 48 86 Q 82 52 110 86 T 172 86" fill="none" stroke="#9A7847" strokeWidth="1.2" />
      <circle cx="110" cy="72" r="4" fill="#9A7847" />
    </svg>
  );
}

export function SavoirFaireSection({ locale }: SavoirFaireSectionProps) {
  const [activePillarId, setActivePillarId] = useState<CraftPillar['id']>('anglage');
  const [activeYear, setActiveYear] = useState(HERITAGE_MILESTONES[0].year);

  const activePillar = CRAFT_PILLARS.find((p) => p.id === activePillarId) ?? CRAFT_PILLARS[0];
  const activeMilestone =
    HERITAGE_MILESTONES.find((m) => m.year === activeYear) ?? HERITAGE_MILESTONES[0];

  const manufactureStats = [
    { value: '1847', label: { zh: '汝山谷创立年份', en: 'Founded in Vallée de Joux' } },
    { value: '680', label: { zh: '年均最高总产量（枚）', en: 'Annual Timepieces Max' } },
    { value: '340 h', label: { zh: '单枚机芯手工润饰耗时', en: 'Hand-Finishing Per Movement' } },
    { value: '100%', label: { zh: '日内瓦自主研发组装', en: 'In-House Geneva Assembly' } },
  ];

  return (
    <section
      id="savoir-faire"
      className="relative border-y border-[#161513]/15 bg-[#F4F0E8] py-24 text-[#161513] sm:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Top Editorial Split */}
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-6"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#9A7847]">
              {t(UI_COPY.savoir.eyebrow, locale)}
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-tight font-normal text-[#161513] sm:text-5xl">
              {t(UI_COPY.savoir.title, locale)}
            </h2>
            <p className="mt-6 text-sm leading-[1.85] text-[#5C574E] sm:text-base">
              {t(UI_COPY.savoir.lead, locale)}
            </p>

            {/* 4 Manufacture Figures */}
            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#161513]/15 pt-8 sm:grid-cols-4">
              {manufactureStats.map((stat) => (
                <div key={stat.value}>
                  <p className="font-serif text-3xl text-[#161513] tabular-nums">{stat.value}</p>
                  <p className="mt-1 text-[11px] text-[#5C574E]">{t(stat.label, locale)}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <figure className="border border-[#161513]/15 bg-[#EAE3D5] p-3 sm:p-4">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src="/images/atelier-craft.jpg"
                  alt={t(UI_COPY.savoir.caption, locale)}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="mt-3 font-mono text-[11px] text-[#5C574E]">
                {t(UI_COPY.savoir.caption, locale)}
              </figcaption>
            </figure>
          </motion.div>
        </div>

        {/* Four Pillars of Métiers d'Art */}
        <div className="mt-20 border-t border-[#161513]/15 pt-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h3 className="font-serif text-3xl text-[#161513]">
              {t(UI_COPY.savoir.pillarsTitle, locale)}
            </h3>
            <div className="flex flex-wrap gap-2">
              {CRAFT_PILLARS.map((pillar) => (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActivePillarId(pillar.id)}
                  className={`border px-4 py-2 text-xs tracking-[0.12em] transition-colors ${
                    pillar.id === activePillarId
                      ? 'border-[#161513] bg-[#161513] text-[#F4F0E8]'
                      : 'border-[#161513]/20 bg-[#EAE3D5]/70 text-[#5C574E] hover:border-[#161513]'
                  }`}
                >
                  {t(pillar.name, locale)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 border border-[#161513]/15 bg-[#EAE3D5]/65 p-6 sm:p-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center border-b border-[#161513]/12 pb-6 lg:col-span-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8">
              <CraftVectorIllustration id={activePillar.id} />
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#161513]/12 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-[10px] text-[#5C574E]">HOURS</span>
                  <span className="text-base text-[#161513]">{activePillar.hoursPerPiece}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#5C574E]">TOLERANCE</span>
                  <span className="text-base text-[#161513]">{activePillar.tolerance}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col justify-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#9A7847]">
                {activePillar.frenchSubtitle}
              </p>
              <h4 className="mt-2 font-serif text-3xl text-[#161513]">
                {t(activePillar.name, locale)}
              </h4>
              <p className="mt-4 text-sm leading-[1.85] text-[#3B3730] sm:text-base">
                {t(activePillar.description, locale)}
              </p>
              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#161513]/12 pt-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#9A7847]">
                    {locale === 'zh' ? '工坊器具' : 'TRADITIONAL TOOLS'}
                  </span>
                  <span className="mt-1 block text-[#5C574E]">{t(activePillar.tools, locale)}</span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#9A7847]">
                    {locale === 'zh' ? '日内瓦印记准则' : 'GENEVA HALLMARK NOTE'}
                  </span>
                  <span className="mt-1 block text-[#5C574E]">{t(activePillar.detailNote, locale)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Maison Heritage Timeline */}
        <div className="mt-20 border-t border-[#161513]/15 pt-16">
          <h3 className="font-serif text-3xl text-[#161513]">
            {t(UI_COPY.savoir.timelineTitle, locale)}
          </h3>

          <div className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {HERITAGE_MILESTONES.map((m) => (
              <button
                key={m.year}
                type="button"
                onClick={() => setActiveYear(m.year)}
                className={`border py-3 px-2 text-center font-mono transition-colors ${
                  m.year === activeYear
                    ? 'border-[#161513] bg-[#161513] text-[#F4F0E8]'
                    : 'border-[#161513]/18 bg-[#EAE3D5]/50 text-[#5C574E] hover:border-[#161513]'
                }`}
              >
                <span className="block text-base tabular-nums">{m.year}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 border border-[#161513]/15 bg-[#EAE3D5]/50 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#9A7847]">
              <span>{activeMilestone.archiveCode}</span>
              <span>{t(activeMilestone.location, locale)}</span>
            </div>
            <h4 className="mt-3 font-serif text-2xl sm:text-3xl text-[#161513]">
              {activeMilestone.year} — {t(activeMilestone.title, locale)}
            </h4>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#3B3730] sm:text-base">
              {t(activeMilestone.summary, locale)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
