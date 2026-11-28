import { useMemo, useState } from 'react';
import type { AppointmentBooking, BespokeConfig, Locale, Timepiece } from './types/horology';
import { TIMEPIECES } from './data/timepieces';
import { t } from './data/i18n';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CollectionSection } from './components/CollectionSection';
import { TimepieceDetailModal } from './components/TimepieceDetailModal';
import { CompareDrawer } from './components/CompareDrawer';
import { CalibreExplorer } from './components/CalibreExplorer';
import { BespokeAtelier } from './components/BespokeAtelier';
import { SavoirFaireSection } from './components/SavoirFaireSection';
import { BoutiquesSection } from './components/BoutiquesSection';
import { AppointmentModal } from './components/AppointmentModal';
import { Footer } from './components/Footer';

const BOOKING_STORAGE_KEY = 'maison_valencour_bookings_v1';

export default function App() {
  const [locale, setLocale] = useState<Locale>('zh');
  const [inspectedPiece, setInspectedPiece] = useState<Timepiece | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const [bespokeConfig, setBespokeConfig] = useState<BespokeConfig>({
    metal: 'rose-gold',
    dial: 'aventurine',
    complication: 'tourbillon',
    hands: 'blued-breguet',
    strap: 'espresso-alligator',
    engraving: 'POUR L’ÉTERNITÉ',
  });

  const [selectedSalonId, setSelectedSalonId] = useState('shanghai');
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [preselectedInterest, setPreselectedInterest] = useState(
    `${TIMEPIECES[0].reference} · ${TIMEPIECES[0].name.zh}`
  );
  const [latestBooking, setLatestBooking] = useState<AppointmentBooking | null>(() => {
    try {
      const raw = localStorage.getItem(BOOKING_STORAGE_KEY);
      if (!raw) return null;
      const list = JSON.parse(raw) as AppointmentBooking[];
      return list[0] ?? null;
    } catch {
      return null;
    }
  });

  const compareItems = useMemo(
    () => TIMEPIECES.filter((p) => compareIds.includes(p.id)),
    [compareIds]
  );

  const handleToggleCompare = (piece: Timepiece) => {
    setCompareIds((prev) => {
      if (prev.includes(piece.id)) {
        return prev.filter((id) => id !== piece.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), piece.id];
      }
      return [...prev, piece.id];
    });
  };

  const handleBookFromPiece = (piece: Timepiece) => {
    setInspectedPiece(null);
    setLatestBooking(null);
    setPreselectedInterest(`${piece.reference} · ${t(piece.name, locale)}`);
    setBookingModalOpen(true);
  };

  const handleCustomizeFromPiece = (piece: Timepiece) => {
    setInspectedPiece(null);
    const mappedMetal =
      piece.caseMaterialId === 'ceramic' ? 'rose-gold' : piece.caseMaterialId;
    const mappedDial =
      piece.family === 'celeste'
        ? 'aventurine'
        : piece.family === 'chronometre'
          ? 'grand-feu-ivory'
          : piece.family === 'lumiere'
            ? 'smoked-salmon'
            : 'obsidian-guilloche';
    const mappedComp =
      piece.complication === 'tourbillon'
        ? 'tourbillon'
        : piece.complication === 'perpetual-calendar'
          ? 'moonphase'
          : 'small-seconds';

    setBespokeConfig((prev) => ({
      ...prev,
      metal: mappedMetal,
      dial: mappedDial,
      complication: mappedComp,
    }));
    document.getElementById('atelier')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCommissionBespoke = (summary: string) => {
    setLatestBooking(null);
    setPreselectedInterest(summary);
    setBookingModalOpen(true);
  };

  const handleCreateBooking = (booking: AppointmentBooking) => {
    setLatestBooking(booking);
    try {
      const raw = localStorage.getItem(BOOKING_STORAGE_KEY);
      const existing = raw ? (JSON.parse(raw) as AppointmentBooking[]) : [];
      localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify([booking, ...existing].slice(0, 10)));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F3EFE6]">
      <Navbar
        locale={locale}
        onToggleLocale={setLocale}
        compareCount={compareIds.length}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenBooking={() => {
          setLatestBooking(null);
          setBookingModalOpen(true);
        }}
      />

      <main>
        <HeroSection
          locale={locale}
          onExploreCollections={() =>
            document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' })
          }
          onExploreCalibre={() =>
            document.getElementById('calibre')?.scrollIntoView({ behavior: 'smooth' })
          }
        />

        <CollectionSection
          timepieces={TIMEPIECES}
          locale={locale}
          compareIds={compareIds}
          onInspect={setInspectedPiece}
          onToggleCompare={handleToggleCompare}
        />

        <CalibreExplorer locale={locale} />

        <BespokeAtelier
          locale={locale}
          config={bespokeConfig}
          onChangeConfig={setBespokeConfig}
          onCommission={handleCommissionBespoke}
        />

        <SavoirFaireSection locale={locale} />

        <BoutiquesSection
          locale={locale}
          selectedSalonId={selectedSalonId}
          onSelectSalon={setSelectedSalonId}
          preselectedInterest={preselectedInterest}
          onCreateBooking={handleCreateBooking}
          latestBooking={latestBooking}
          onResetBooking={() => setLatestBooking(null)}
        />
      </main>

      <Footer locale={locale} onToggleLocale={setLocale} />

      <TimepieceDetailModal
        piece={inspectedPiece}
        locale={locale}
        isCompared={inspectedPiece ? compareIds.includes(inspectedPiece.id) : false}
        onClose={() => setInspectedPiece(null)}
        onToggleCompare={handleToggleCompare}
        onBookViewing={handleBookFromPiece}
        onCustomizeFromPiece={handleCustomizeFromPiece}
      />

      <CompareDrawer
        items={compareItems}
        locale={locale}
        isOpen={compareOpen}
        onOpen={() => setCompareOpen(true)}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onClear={() => {
          setCompareIds([]);
          setCompareOpen(false);
        }}
        onBookPiece={handleBookFromPiece}
      />

      <AppointmentModal
        isOpen={bookingModalOpen}
        locale={locale}
        selectedSalonId={selectedSalonId}
        onSelectSalon={setSelectedSalonId}
        preselectedInterest={preselectedInterest}
        onClose={() => setBookingModalOpen(false)}
        onCreateBooking={handleCreateBooking}
        latestBooking={latestBooking}
        onResetBooking={() => setLatestBooking(null)}
      />
    </div>
  );
}
