import { useEffect, useRef, useState } from 'react';
import { BellRing, Layers, RotateCw, Volume2, VolumeX } from 'lucide-react';
import type { CalibreHotspot, Locale } from '../types/horology';
import { CALIBRE_HOTSPOTS, CALIBRE_LAYERS } from '../data/calibre';
import { UI_COPY, t } from '../data/i18n';
import { horologyAudio } from '../utils/horologyAudio';
import { CalibreCanvas } from './CalibreCanvas';

interface CalibreExplorerProps {
  locale: Locale;
}

const FREQUENCY_OPTIONS = [
  { hz: 2.5, vph: '18,000' },
  { hz: 3, vph: '21,600' },
  { hz: 4, vph: '28,800' },
  { hz: 5, vph: '36,000' },
];

export function CalibreExplorer({ locale }: CalibreExplorerProps) {
  const [explodePct, setExplodePct] = useState(24);
  const [frequencyHz, setFrequencyHz] = useState(3);
  const [powerReserve, setPowerReserve] = useState(60);
  const [activeHotspot, setActiveHotspot] = useState<CalibreHotspot>(CALIBRE_HOTSPOTS[1]);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [windPulse, setWindPulse] = useState(0);
  const [chimeStatus, setChimeStatus] = useState<{ active: boolean; text: string }>({
    active: false,
    text: '',
  });
  const cancelChimeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (soundEnabled && powerReserve > 0) {
      horologyAudio.setEscapementHz(frequencyHz);
    } else if (powerReserve === 0 && soundEnabled) {
      horologyAudio.stopEscapementTick();
      setSoundEnabled(false);
    }
  }, [frequencyHz, powerReserve, soundEnabled]);

  useEffect(() => {
    return () => {
      horologyAudio.stopEscapementTick();
      cancelChimeRef.current?.();
    };
  }, []);

  const toggleEscapementSound = () => {
    if (powerReserve === 0) return;
    if (soundEnabled) {
      horologyAudio.stopEscapementTick();
      setSoundEnabled(false);
    } else {
      horologyAudio.startEscapementTick(frequencyHz);
      setSoundEnabled(true);
    }
  };

  const handleWindCrown = () => {
    horologyAudio.playCrownWindingClick();
    setWindPulse((p) => p + 1);
    setPowerReserve((prev) => Math.min(72, prev + 12));
  };

  const handleDrainToggle = () => {
    if (powerReserve > 0) {
      horologyAudio.stopEscapementTick();
      setSoundEnabled(false);
      setPowerReserve(0);
    } else {
      horologyAudio.playCrownWindingClick();
      setPowerReserve(48);
    }
  };

  const handleTriggerChime = () => {
    if (chimeStatus.active) {
      cancelChimeRef.current?.();
      setChimeStatus({ active: false, text: '' });
      return;
    }
    const cancel = horologyAudio.playMinuteRepeaterChime(new Date(), (ev) => {
      setChimeStatus({ active: ev.active, text: ev.text });
    });
    cancelChimeRef.current = cancel;
  };

  return (
    <section id="calibre" className="relative border-y border-[#C8A878]/18 bg-[#0D0E12] py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col gap-6 border-b border-[#C8A878]/18 pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#C8A878]">
              {t(UI_COPY.calibreLab.eyebrow, locale)}
            </p>
            <h2 className="mt-3 font-serif text-4xl font-normal text-[#F3EFE6] sm:text-5xl">
              {t(UI_COPY.calibreLab.title, locale)}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#9C968B] sm:text-base">
              {t(UI_COPY.calibreLab.subtitle, locale)}
            </p>
          </div>

          <div className="flex flex-wrap gap-6 font-mono text-xs">
            <div>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">COMPONENTS</span>
              <span className="text-lg text-[#DFC295] tabular-nums">348</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">JEWELS</span>
              <span className="text-lg text-[#DFC295] tabular-nums">33 RUBIS</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">ANGLES</span>
              <span className="text-lg text-[#DFC295] tabular-nums">26 HAND-CUT</span>
            </div>
          </div>
        </div>

        {/* Main Split Interactive Lab */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Live Canvas Mechanical Simulation */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <CalibreCanvas
              explodePct={explodePct}
              frequencyHz={frequencyHz}
              powerReserveHours={powerReserve}
              isChiming={chimeStatus.active}
              windPulse={windPulse}
              activeHotspotId={activeHotspot.id}
              onSelectHotspot={setActiveHotspot}
            />

            {/* Layer Legend Strip */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {CALIBRE_LAYERS.map((layer) => {
                const isActiveLayer = activeHotspot.layerIndex === layer.index;
                return (
                  <button
                    key={layer.code}
                    type="button"
                    onClick={() => {
                      const match = CALIBRE_HOTSPOTS.find((h) => h.layerIndex === layer.index);
                      if (match) setActiveHotspot(match);
                      if (explodePct < 35) setExplodePct(65);
                    }}
                    className={`border p-2.5 text-left transition-colors ${
                      isActiveLayer
                        ? 'border-[#C8A878] bg-[#C8A878]/10'
                        : 'border-[#C8A878]/15 bg-[#111318] hover:border-[#C8A878]/40'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-[#C8A878]">{layer.code}</span>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-[#F3EFE6]">
                      {t(layer.name, locale)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Horological Control & Inspection Console */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Active Hotspot Dossier Card */}
            <div className="border border-[#C8A878]/30 bg-[#111318] p-6">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8A878]">
                  COMPONENT {activeHotspot.code} · L{activeHotspot.layerIndex + 1}
                </span>
                <div className="flex gap-1.5">
                  {CALIBRE_HOTSPOTS.map((spot) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspot(spot)}
                      className={`h-6 w-6 font-mono text-[10px] border transition-colors ${
                        spot.id === activeHotspot.id
                          ? 'border-[#C8A878] bg-[#C8A878] text-[#0A0B0D] font-semibold'
                          : 'border-[#C8A878]/20 text-[#9C968B] hover:border-[#C8A878]/60'
                      }`}
                    >
                      {spot.code}
                    </button>
                  ))}
                </div>
              </div>

              <h3 className="mt-3 font-serif text-2xl text-[#F3EFE6]">
                {t(activeHotspot.title, locale)}
              </h3>
              <p className="mt-1 text-xs text-[#C8A878]">{t(activeHotspot.subtitle, locale)}</p>
              <p className="mt-3 text-xs leading-relaxed text-[#C2BCB0]">
                {t(activeHotspot.description, locale)}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#C8A878]/15 pt-4 font-mono text-[11px]">
                <div>
                  <span className="block text-[9px] uppercase text-[#9C968B]">
                    {t(UI_COPY.calibreLab.toleranceLabel, locale)}
                  </span>
                  <span className="text-[#F3EFE6]">{activeHotspot.tolerance}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-[#9C968B]">
                    {t(UI_COPY.calibreLab.hoursLabel, locale)}
                  </span>
                  <span className="text-[#F3EFE6]">{activeHotspot.handHours} h</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-[#9C968B]">
                    {t(UI_COPY.calibreLab.metallurgyLabel, locale)}
                  </span>
                  <span className="line-clamp-1 text-[#DFC295]" title={t(activeHotspot.metallurgy, locale)}>
                    {t(activeHotspot.metallurgy, locale)}
                  </span>
                </div>
              </div>
            </div>

            {/* Exploded View Depth Control */}
            <div className="border border-[#C8A878]/20 bg-[#111318] p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs text-[#F3EFE6]">
                  <Layers className="h-3.5 w-3.5 text-[#C8A878]" />
                  {t(UI_COPY.calibreLab.explodeLabel, locale)}
                </span>
                <span className="font-mono text-xs tabular-nums text-[#DFC295]">{explodePct}%</span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                aria-label="Exploded view separation"
                className="horology-slider mt-4 w-full"
              />

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { pct: 0, label: UI_COPY.calibreLab.presetAssembled },
                  { pct: 48, label: UI_COPY.calibreLab.presetCutaway },
                  { pct: 100, label: UI_COPY.calibreLab.presetExploded },
                ].map((preset) => (
                  <button
                    key={preset.pct}
                    type="button"
                    onClick={() => setExplodePct(preset.pct)}
                    className={`border py-1.5 text-[11px] transition-colors ${
                      Math.abs(explodePct - preset.pct) <= 8
                        ? 'border-[#C8A878] bg-[#C8A878]/15 text-[#DFC295]'
                        : 'border-[#C8A878]/20 text-[#9C968B] hover:text-[#F3EFE6]'
                    }`}
                  >
                    {t(preset.label, locale)}
                  </button>
                ))}
              </div>
            </div>

            {/* Frequency & Power Reserve Controls */}
            <div className="border border-[#C8A878]/20 bg-[#111318] p-5">
              <p className="text-xs text-[#F3EFE6]">{t(UI_COPY.calibreLab.freqTitle, locale)}</p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {FREQUENCY_OPTIONS.map((opt) => (
                  <button
                    key={opt.hz}
                    type="button"
                    onClick={() => setFrequencyHz(opt.hz)}
                    className={`border py-2 px-1 text-center font-mono transition-colors ${
                      frequencyHz === opt.hz
                        ? 'border-[#C8A878] bg-[#C8A878] text-[#0A0B0D]'
                        : 'border-[#C8A878]/20 text-[#9C968B] hover:text-[#F3EFE6]'
                    }`}
                  >
                    <span className="block text-xs font-medium">{opt.hz} Hz</span>
                    <span className="block text-[9px] opacity-80">{opt.vph}</span>
                  </button>
                ))}
              </div>

              {/* Power Reserve Bar & Crown Winding */}
              <div className="mt-5 border-t border-[#C8A878]/15 pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9C968B]">{t(UI_COPY.calibreLab.reserveTitle, locale)}</span>
                  <span className="font-mono tabular-nums text-[#DFC295]">{powerReserve} / 72 h</span>
                </div>
                <div className="mt-2 h-1.5 w-full bg-[#090A0D] overflow-hidden">
                  <div
                    className="h-full bg-[#C8A878] transition-all duration-300"
                    style={{ width: `${(powerReserve / 72) * 100}%` }}
                  />
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={handleWindCrown}
                    className="flex-1 inline-flex items-center justify-center gap-2 border border-[#C8A878]/60 bg-[#C8A878]/10 py-2.5 px-3 text-xs text-[#DFC295] transition-colors hover:bg-[#C8A878] hover:text-[#0A0B0D]"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>{t(UI_COPY.calibreLab.windBtn, locale)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDrainToggle}
                    className="border border-[#C8A878]/25 px-3 py-2.5 text-xs text-[#9C968B] transition-colors hover:border-[#C8A878]/60 hover:text-[#F3EFE6]"
                  >
                    {powerReserve > 0
                      ? t(UI_COPY.calibreLab.drainBtn, locale)
                      : locale === 'zh'
                        ? '恢复储能'
                        : 'Restore'}
                  </button>
                </div>
              </div>
            </div>

            {/* Acoustic Escapement & Minute Repeater Audio */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={toggleEscapementSound}
                disabled={powerReserve === 0}
                className={`inline-flex items-center justify-center gap-2 border py-3 px-4 text-xs transition-colors ${
                  soundEnabled
                    ? 'border-[#C8A878] bg-[#C8A878] text-[#0A0B0D] font-medium'
                    : 'border-[#C8A878]/35 bg-[#111318] text-[#F3EFE6] hover:border-[#C8A878]'
                } disabled:opacity-40`}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span>
                  {soundEnabled
                    ? t(UI_COPY.calibreLab.soundEscapementOn, locale)
                    : t(UI_COPY.calibreLab.soundEscapement, locale)}
                </span>
              </button>

              <button
                type="button"
                onClick={handleTriggerChime}
                className={`inline-flex items-center justify-center gap-2 border py-3 px-4 text-xs transition-colors ${
                  chimeStatus.active
                    ? 'border-[#DFC295] bg-[#C8A878]/20 text-[#DFC295]'
                    : 'border-[#C8A878]/35 bg-[#111318] text-[#DFC295] hover:border-[#C8A878]'
                }`}
              >
                <BellRing className={`h-4 w-4 ${chimeStatus.active ? 'animate-pulse' : ''}`} />
                <span>
                  {chimeStatus.active
                    ? `♪ ${chimeStatus.text}`
                    : t(UI_COPY.calibreLab.chimeBtn, locale)}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
