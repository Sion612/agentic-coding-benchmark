import { useEffect, useMemo, useState } from 'react';
import { BookmarkCheck, Check, Clock, Eye, RotateCw, Sparkles } from 'lucide-react';
import type {
  BespokeComplicationId,
  BespokeConfig,
  BespokeDialId,
  BespokeHandsId,
  BespokeMetalId,
  BespokeStrapId,
  Locale,
  SavedBespoke,
} from '../types/horology';
import { UI_COPY, t } from '../data/i18n';
import { BespokeWatchRenderer } from './BespokeWatchRenderer';

interface BespokeAtelierProps {
  locale: Locale;
  config: BespokeConfig;
  onChangeConfig: (next: BespokeConfig) => void;
  onCommission: (summary: string) => void;
}

const METAL_OPTIONS: Array<{ id: BespokeMetalId; code: string; price: number; swatch: string; label: { zh: string; en: string } }> = [
  { id: 'rose-gold', code: '5N', price: 68000, swatch: '#C8A878', label: { zh: '18K 5N 玫瑰金', en: '18K 5N Rose Gold' } },
  { id: 'platinum', code: 'PT', price: 82000, swatch: '#D6D9DF', label: { zh: '950 铂金', en: '950 Platinum' } },
  { id: 'white-gold', code: 'WG', price: 66000, swatch: '#C7CBD1', label: { zh: '18K 白金', en: '18K White Gold' } },
  { id: 'titanium', code: 'TI', price: 59000, swatch: '#8D939C', label: { zh: '五级钛金属', en: 'Grade 5 Titanium' } },
];

const DIAL_OPTIONS: Array<{ id: BespokeDialId; code: string; price: number; swatch: string; label: { zh: string; en: string } }> = [
  { id: 'aventurine', code: 'AV', price: 14000, swatch: '#14233F', label: { zh: '威尼斯星尘砂金石', en: 'Midnight Aventurine' } },
  { id: 'grand-feu-ivory', code: 'GF', price: 16500, swatch: '#EFE7D6', label: { zh: '大明火象牙白珐琅', en: 'Grand Feu Ivory' } },
  { id: 'obsidian-guilloche', code: 'OG', price: 12500, swatch: '#181A20', label: { zh: '黑曜石玫瑰玑镂', en: 'Obsidian Guilloché' } },
  { id: 'smoked-salmon', code: 'SS', price: 13500, swatch: '#C48365', label: { zh: '烟熏三文鱼太阳纹', en: 'Smoked Salmon' } },
  { id: 'emerald-lacquer', code: 'EM', price: 15000, swatch: '#14382C', label: { zh: '深祖母绿大漆', en: 'Emerald Lacquer' } },
];

const COMP_OPTIONS: Array<{ id: BespokeComplicationId; code: string; price: number; label: { zh: string; en: string } }> = [
  { id: 'tourbillon', code: 'TB', price: 88000, label: { zh: '一分钟飞行陀飞轮', en: 'Flying Tourbillon' } },
  { id: 'moonphase', code: 'MP', price: 29000, label: { zh: '122年精密天文月相', en: 'Astronomical Moonphase' } },
  { id: 'small-seconds', code: 'SS', price: 8000, label: { zh: '经典偏心小秒盘', en: 'Recessed Small Seconds' } },
];

const HANDS_OPTIONS: Array<{ id: BespokeHandsId; label: { zh: string; en: string } }> = [
  { id: 'blued-breguet', label: { zh: '烤蓝宝玑针', en: 'Blued Breguet' } },
  { id: 'rose-dauphine', label: { zh: '18K金剑形针', en: 'Gold Dauphine' } },
  { id: 'rhodium-feuille', label: { zh: '镀铑柳叶针', en: 'Rhodium Feuille' } },
];

const STRAP_OPTIONS: Array<{ id: BespokeStrapId; price: number; label: { zh: string; en: string } }> = [
  { id: 'espresso-alligator', price: 0, label: { zh: '浓缩咖啡鳄鱼皮', en: 'Espresso Alligator' } },
  { id: 'navy-alligator', price: 0, label: { zh: '午夜蓝鳄鱼皮', en: 'Midnight Alligator' } },
  { id: 'cognac-alligator', price: 0, label: { zh: '干邑棕鳄鱼皮', en: 'Cognac Alligator' } },
  { id: 'satin-bracelet', price: 9500, label: { zh: '一体式缎面链带', en: 'Satin Bracelet' } },
];

const STORAGE_KEY = 'maison_valencour_bespoke_v1';

export function BespokeAtelier({
  locale,
  config,
  onChangeConfig,
  onCommission,
}: BespokeAtelierProps) {
  const [viewSide, setViewSide] = useState<'front' | 'back'>('front');
  const [liveTime, setLiveTime] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [savedList, setSavedList] = useState<SavedBespoke[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedBespoke[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedList));
    } catch {
      // ignore storage quota errors
    }
  }, [savedList]);

  const { reference, priceChf, summaryText } = useMemo(() => {
    const m = METAL_OPTIONS.find((x) => x.id === config.metal)!;
    const d = DIAL_OPTIONS.find((x) => x.id === config.dial)!;
    const c = COMP_OPTIONS.find((x) => x.id === config.complication)!;
    const s = STRAP_OPTIONS.find((x) => x.id === config.strap)!;
    const total = m.price + d.price + c.price + s.price;
    const ref = `VC-SM-${m.code}-${d.code}-${c.code}`;
    const summary = `${ref} · ${t(m.label, locale)} / ${t(d.label, locale)} / ${t(c.label, locale)}${
      config.engraving.trim() ? ` · "${config.engraving.trim()}"` : ''
    }`;
    return { reference: ref, priceChf: total, summaryText: summary };
  }, [config, locale]);

  const handleSave = () => {
    const entry: SavedBespoke = {
      id: `${Date.now()}`,
      reference,
      createdAt: new Date().toISOString(),
      config: { ...config },
      priceChf,
    };
    setSavedList((prev) => [entry, ...prev].slice(0, 4));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <section id="atelier" className="relative bg-[#0A0B0D] py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="border-b border-[#C8A878]/18 pb-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#C8A878]">
            {t(UI_COPY.atelier.eyebrow, locale)}
          </p>
          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="font-serif text-4xl font-normal text-[#F3EFE6] sm:text-5xl">
              {t(UI_COPY.atelier.title, locale)}
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[#9C968B]">
              {t(UI_COPY.atelier.subtitle, locale)}
            </p>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Interactive Layered Watch Renderer */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex border border-[#C8A878]/25 bg-[#111318] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewSide('front')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs transition-colors ${
                    viewSide === 'front' ? 'bg-[#C8A878] text-[#0A0B0D] font-medium' : 'text-[#9C968B] hover:text-[#F3EFE6]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{t(UI_COPY.atelier.viewFront, locale)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewSide('back')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs transition-colors ${
                    viewSide === 'back' ? 'bg-[#C8A878] text-[#0A0B0D] font-medium' : 'text-[#9C968B] hover:text-[#F3EFE6]'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>{t(UI_COPY.atelier.viewBack, locale)}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setLiveTime((v) => !v)}
                className="inline-flex items-center gap-1.5 border border-[#C8A878]/25 bg-[#111318] px-3 py-1.5 font-mono text-[11px] text-[#DFC295] hover:border-[#C8A878]"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{liveTime ? t(UI_COPY.atelier.timeLive, locale) : t(UI_COPY.atelier.timeStudio, locale)}</span>
              </button>
            </div>

            <BespokeWatchRenderer config={config} viewSide={viewSide} liveTime={liveTime} />

            {/* Reference & Valuation Footer Card */}
            <div className="grid grid-cols-1 gap-4 border border-[#C8A878]/25 bg-[#111318] p-5 sm:grid-cols-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">
                  {t(UI_COPY.atelier.refLabel, locale)}
                </p>
                <p className="mt-1 font-mono text-base tracking-[0.14em] text-[#DFC295]">{reference}</p>
              </div>
              <div className="sm:text-right">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">
                  {t(UI_COPY.atelier.estimateLabel, locale)}
                </p>
                <p className="mt-1 font-mono text-base tabular-nums text-[#F3EFE6]">
                  CHF {priceChf.toLocaleString()}
                </p>
              </div>
              <div className="sm:col-span-2 border-t border-[#C8A878]/15 pt-3 flex items-center justify-between text-xs text-[#9C968B]">
                <span>{t(UI_COPY.atelier.leadTimeLabel, locale)}</span>
                <span className="text-[#F3EFE6]">{t(UI_COPY.atelier.leadTimeValue, locale)}</span>
              </div>
            </div>
          </div>

          {/* Right: 6-Step Configurator Panel */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            {/* 01 Metal */}
            <div className="border border-[#C8A878]/18 bg-[#111318] p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8A878]">
                {t(UI_COPY.atelier.stepMetal, locale)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {METAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, metal: opt.id })}
                    className={`flex items-center gap-3 border p-3 text-left transition-colors ${
                      config.metal === opt.id
                        ? 'border-[#C8A878] bg-[#C8A878]/12'
                        : 'border-[#C8A878]/18 hover:border-[#C8A878]/45'
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-white/25"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span className="text-xs text-[#F3EFE6]">{t(opt.label, locale)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 02 Dial */}
            <div className="border border-[#C8A878]/18 bg-[#111318] p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8A878]">
                {t(UI_COPY.atelier.stepDial, locale)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {DIAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setViewSide('front');
                      onChangeConfig({ ...config, dial: opt.id });
                    }}
                    className={`flex items-center gap-2.5 border p-2.5 text-left transition-colors ${
                      config.dial === opt.id
                        ? 'border-[#C8A878] bg-[#C8A878]/12'
                        : 'border-[#C8A878]/18 hover:border-[#C8A878]/45'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-white/25"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span className="text-[11px] text-[#F3EFE6]">{t(opt.label, locale)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 03 Complication */}
            <div className="border border-[#C8A878]/18 bg-[#111318] p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8A878]">
                {t(UI_COPY.atelier.stepComp, locale)}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {COMP_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setViewSide('front');
                      onChangeConfig({ ...config, complication: opt.id });
                    }}
                    className={`border p-3 text-left transition-colors ${
                      config.complication === opt.id
                        ? 'border-[#C8A878] bg-[#C8A878]/12 text-[#DFC295]'
                        : 'border-[#C8A878]/18 text-[#F3EFE6] hover:border-[#C8A878]/45'
                    }`}
                  >
                    <span className="block text-xs">{t(opt.label, locale)}</span>
                    <span className="mt-1 block font-mono text-[10px] text-[#9C968B]">
                      + CHF {opt.price.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 04 Hands & 05 Strap */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="border border-[#C8A878]/18 bg-[#111318] p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8A878]">
                  {t(UI_COPY.atelier.stepHands, locale)}
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  {HANDS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setViewSide('front');
                        onChangeConfig({ ...config, hands: opt.id });
                      }}
                      className={`border px-3 py-2 text-left text-xs transition-colors ${
                        config.hands === opt.id
                          ? 'border-[#C8A878] bg-[#C8A878]/12 text-[#DFC295]'
                          : 'border-[#C8A878]/18 text-[#F3EFE6] hover:border-[#C8A878]/45'
                      }`}
                    >
                      {t(opt.label, locale)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-[#C8A878]/18 bg-[#111318] p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8A878]">
                  {t(UI_COPY.atelier.stepStrap, locale)}
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  {STRAP_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, strap: opt.id })}
                      className={`border px-3 py-2 text-left text-xs transition-colors ${
                        config.strap === opt.id
                          ? 'border-[#C8A878] bg-[#C8A878]/12 text-[#DFC295]'
                          : 'border-[#C8A878]/18 text-[#F3EFE6] hover:border-[#C8A878]/45'
                      }`}
                    >
                      {t(opt.label, locale)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 06 Caseback Engraving */}
            <div className="border border-[#C8A878]/18 bg-[#111318] p-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8A878]">
                  {t(UI_COPY.atelier.stepEngraving, locale)}
                </p>
                <span className="font-mono text-[10px] text-[#9C968B]">
                  {config.engraving.length}/28
                </span>
              </div>
              <input
                type="text"
                maxLength={28}
                value={config.engraving}
                onFocus={() => setViewSide('back')}
                onChange={(e) => {
                  setViewSide('back');
                  onChangeConfig({ ...config, engraving: e.target.value });
                }}
                placeholder={t(UI_COPY.atelier.engravingPlaceholder, locale)}
                className="mt-3 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-4 py-2.5 font-serif text-sm tracking-[0.12em] text-[#F3EFE6] placeholder:text-[#5C574E] focus:border-[#C8A878] focus:outline-none"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-2 border border-[#C8A878]/45 bg-[#111318] px-5 py-3.5 text-xs uppercase tracking-[0.16em] text-[#F3EFE6] transition-colors hover:border-[#C8A878] hover:text-[#DFC295]"
              >
                {savedNotice ? <Check className="h-4 w-4 text-[#C8A878]" /> : <BookmarkCheck className="h-4 w-4 text-[#C8A878]" />}
                <span>{savedNotice ? t(UI_COPY.atelier.savedToast, locale) : t(UI_COPY.atelier.saveBtn, locale)}</span>
              </button>

              <button
                type="button"
                onClick={() => onCommission(summaryText)}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#C8A878] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-[#0A0B0D] transition-colors hover:bg-[#DFC295]"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t(UI_COPY.atelier.commissionBtn, locale)}</span>
              </button>
            </div>

            {/* Saved Creations Pills */}
            {savedList.length > 0 && (
              <div className="border-t border-[#C8A878]/15 pt-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">
                  {t(UI_COPY.atelier.savedListLabel, locale)}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {savedList.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeConfig(item.config)}
                      className="border border-[#C8A878]/30 bg-[#111318] px-3 py-1.5 font-mono text-[11px] text-[#DFC295] hover:border-[#C8A878]"
                    >
                      {item.reference} · CHF {item.priceChf.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
