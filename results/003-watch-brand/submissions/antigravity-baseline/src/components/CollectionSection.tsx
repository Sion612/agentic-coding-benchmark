import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CaseMaterialId, CollectionFamily, Locale, Timepiece } from '../types/horology';
import { UI_COPY, t } from '../data/i18n';
import { WatchCard } from './WatchCard';

interface CollectionSectionProps {
  timepieces: Timepiece[];
  locale: Locale;
  compareIds: string[];
  onInspect: (piece: Timepiece) => void;
  onToggleCompare: (piece: Timepiece) => void;
}

type SortKey = 'featured' | 'reserve' | 'diameter' | 'edition';

export function CollectionSection({
  timepieces,
  locale,
  compareIds,
  onInspect,
  onToggleCompare,
}: CollectionSectionProps) {
  const [familyFilter, setFamilyFilter] = useState<'all' | CollectionFamily>('all');
  const [materialFilter, setMaterialFilter] = useState<'all' | CaseMaterialId>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');

  const familyOptions: Array<{ id: 'all' | CollectionFamily; label: { zh: string; en: string } }> = [
    { id: 'all', label: UI_COPY.collections.filterAll },
    { id: 'souverain', label: { zh: '陀飞轮', en: 'Tourbillon' } },
    { id: 'celeste', label: { zh: '万年历', en: 'Perpetual' } },
    { id: 'chronometre', label: { zh: '天文台', en: 'Chronomètre' } },
    { id: 'regate', label: { zh: '双追针', en: 'Rattrapante' } },
    { id: 'lumiere', label: { zh: '瞬跳逆跳', en: 'Jumping Hour' } },
    { id: 'nocturne', label: { zh: '三问报时', en: 'Repeater' } },
  ];

  const materialOptions: Array<{ id: 'all' | CaseMaterialId; label: { zh: string; en: string } }> = [
    { id: 'all', label: UI_COPY.collections.materialAll },
    { id: 'rose-gold', label: { zh: '18K 玫瑰金', en: 'Rose Gold' } },
    { id: 'platinum', label: { zh: '950 铂金', en: 'Platinum' } },
    { id: 'white-gold', label: { zh: '18K 白金', en: 'White Gold' } },
    { id: 'titanium', label: { zh: '五级钛金属', en: 'Titanium' } },
    { id: 'ceramic', label: { zh: '黑曜陶瓷', en: 'Ceramic' } },
  ];

  const filtered = useMemo(() => {
    const items = timepieces.filter((p) => {
      if (familyFilter !== 'all' && p.family !== familyFilter) return false;
      if (materialFilter !== 'all' && p.caseMaterialId !== materialFilter) return false;
      return true;
    });

    if (sortBy === 'reserve') {
      return [...items].sort((a, b) => b.powerReserveHours - a.powerReserveHours);
    }
    if (sortBy === 'diameter') {
      return [...items].sort((a, b) => a.diameterMm - b.diameterMm);
    }
    if (sortBy === 'edition') {
      return [...items].sort((a, b) => (a.editionSize ?? 999) - (b.editionSize ?? 999));
    }
    return items;
  }, [timepieces, familyFilter, materialFilter, sortBy]);

  const hasActiveFilter = familyFilter !== 'all' || materialFilter !== 'all' || sortBy !== 'featured';

  return (
    <section id="collections" className="relative bg-[#0A0B0D] py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="flex flex-col gap-6 border-b border-[#C8A878]/18 pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#C8A878]">
              {t(UI_COPY.collections.eyebrow, locale)}
            </p>
            <h2 className="mt-3 font-serif text-4xl font-normal tracking-[-0.01em] text-[#F3EFE6] sm:text-5xl">
              {t(UI_COPY.collections.title, locale)}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#9C968B] sm:text-base">
              {t(UI_COPY.collections.subtitle, locale)}
            </p>
          </div>

          <div className="font-mono text-xs tracking-[0.18em] text-[#9C968B]">
            <span className="text-[#DFC295] tabular-nums">0{filtered.length}</span> / 0{timepieces.length}{' '}
            {locale === 'zh' ? '典藏时计' : 'CREATIONS'}
          </div>
        </div>

        {/* Filter & Sort Controls */}
        <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Family Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {familyOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFamilyFilter(opt.id)}
                className={`border px-3.5 py-1.5 text-[11px] tracking-[0.14em] transition-all ${
                  familyFilter === opt.id
                    ? 'border-[#C8A878] bg-[#C8A878] text-[#0A0B0D] font-medium'
                    : 'border-[#C8A878]/20 bg-[#111318] text-[#9C968B] hover:border-[#C8A878]/50 hover:text-[#F3EFE6]'
                }`}
              >
                {t(opt.label, locale)}
              </button>
            ))}
          </div>

          {/* Material + Sort Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by case material"
              value={materialFilter}
              onChange={(e) => setMaterialFilter(e.target.value as 'all' | CaseMaterialId)}
              className="border border-[#C8A878]/25 bg-[#111318] px-3.5 py-2 text-xs text-[#F3EFE6] focus:border-[#C8A878] focus:outline-none"
            >
              {materialOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {t(m.label, locale)}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort timepieces"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="border border-[#C8A878]/25 bg-[#111318] px-3.5 py-2 text-xs text-[#F3EFE6] focus:border-[#C8A878] focus:outline-none"
            >
              <option value="featured">{t(UI_COPY.collections.sortFeatured, locale)}</option>
              <option value="reserve">{t(UI_COPY.collections.sortReserve, locale)}</option>
              <option value="diameter">{t(UI_COPY.collections.sortDiameter, locale)}</option>
              <option value="edition">{t(UI_COPY.collections.sortEdition, locale)}</option>
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setFamilyFilter('all');
                  setMaterialFilter('all');
                  setSortBy('featured');
                }}
                className="inline-flex items-center gap-1.5 border border-[#C8A878]/25 px-3 py-2 text-xs text-[#C8A878] transition-colors hover:border-[#C8A878]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t(UI_COPY.collections.resetFilters, locale)}</span>
              </button>
            )}
          </div>
        </div>

        {/* Timepieces Grid */}
        {filtered.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((piece, idx) => (
              <WatchCard
                key={piece.id}
                piece={piece}
                locale={locale}
                isCompared={compareIds.includes(piece.id)}
                onInspect={onInspect}
                onToggleCompare={onToggleCompare}
                index={idx}
              />
            ))}
          </div>
        ) : (
          <div className="mt-12 border border-[#C8A878]/20 bg-[#111318] py-16 text-center">
            <p className="text-sm text-[#9C968B]">{t(UI_COPY.collections.emptyState, locale)}</p>
            <button
              type="button"
              onClick={() => {
                setFamilyFilter('all');
                setMaterialFilter('all');
              }}
              className="mt-4 border border-[#C8A878] px-5 py-2 text-xs uppercase tracking-[0.18em] text-[#C8A878] hover:bg-[#C8A878] hover:text-[#0A0B0D]"
            >
              {t(UI_COPY.collections.resetFilters, locale)}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
