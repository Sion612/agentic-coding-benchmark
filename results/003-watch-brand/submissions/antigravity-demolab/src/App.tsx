import { useMemo, useState } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { HorologyStudio } from './components/HorologyStudio';
import { CollectionSection } from './components/CollectionSection';
import { TimepieceModal } from './components/TimepieceModal';
import { CompareDrawer } from './components/CompareDrawer';
import { CaliberExplorer } from './components/CaliberExplorer';
import { SavoirFaireSection } from './components/SavoirFaireSection';
import { PrivateSalonSection } from './components/PrivateSalonSection';
import { Footer } from './components/Footer';
import { TIMEPIECES, type Timepiece } from './data/timepieces';

export function App() {
  const [inspectedWatch, setInspectedWatch] = useState<Timepiece | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [preselectedWatch, setPreselectedWatch] = useState('');

  const handleToggleCompare = (watchId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(watchId)) {
        return prev.filter((id) => id !== watchId);
      }
      if (prev.length >= 2) return prev;
      return [...prev, watchId];
    });
  };

  const selectedCompareWatches = useMemo(
    () => TIMEPIECES.filter((w) => compareIds.includes(w.id)),
    [compareIds]
  );

  const navigateToSalonWithWatch = (watchSummary: string) => {
    setPreselectedWatch(watchSummary);
    setInspectedWatch(null);
    const salonEl = document.getElementById('salon');
    if (salonEl) {
      salonEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <Header />
      <main>
        <HeroSection />
        <HorologyStudio onReserveCustom={navigateToSalonWithWatch} />
        <CollectionSection
          onInspectWatch={(watch) => setInspectedWatch(watch)}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
        />
        <CaliberExplorer />
        <SavoirFaireSection />
        <PrivateSalonSection preselectedWatch={preselectedWatch} />
      </main>
      <Footer />

      {inspectedWatch && (
        <TimepieceModal
          watch={inspectedWatch}
          onClose={() => setInspectedWatch(null)}
          onBookWatch={navigateToSalonWithWatch}
        />
      )}

      <CompareDrawer
        selectedWatches={selectedCompareWatches}
        onClear={() => setCompareIds([])}
        onRemove={(id) => setCompareIds((prev) => prev.filter((item) => item !== id))}
      />
    </>
  );
}
export default App;
