import { AnimatePresence, motion } from 'framer-motion';
import { Scale, Trash2, X } from 'lucide-react';
import type { Locale, Timepiece } from '../types/horology';
import { UI_COPY, t } from '../data/i18n';

interface CompareDrawerProps {
  items: Timepiece[];
  locale: Locale;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onBookPiece: (piece: Timepiece) => void;
}

export function CompareDrawer({
  items,
  locale,
  isOpen,
  onOpen,
  onClose,
  onRemove,
  onClear,
  onBookPiece,
}: CompareDrawerProps) {
  if (items.length === 0) return null;

  const maxReserve = Math.max(...items.map((p) => p.powerReserveHours));
  const minThickness = Math.min(...items.map((p) => p.thicknessMm));

  return (
    <>
      {/* Floating Compact Tray */}
      {!isOpen && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-4 left-1/2 z-40 flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between gap-4 border border-[#C8A878]/45 bg-[#0D0E12]/95 px-4 py-2.5 shadow-[0_16px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl lg:left-8 lg:translate-x-0"
        >
          <div className="flex items-center gap-3">
            <Scale className="h-4 w-4 text-[#C8A878]" />
            <span className="text-xs text-[#F3EFE6]">
              {t(UI_COPY.collections.compareBarText, locale)}{' '}
              <span className="font-mono text-[#DFC295]">({items.length}/3)</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              className="px-2.5 py-1.5 text-[11px] text-[#9C968B] hover:text-[#F3EFE6]"
            >
              {t(UI_COPY.collections.clearCompare, locale)}
            </button>
            <button
              type="button"
              onClick={onOpen}
              className="bg-[#C8A878] px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#0A0B0D] hover:bg-[#DFC295]"
            >
              {t(UI_COPY.collections.openCompare, locale)}
            </button>
          </div>
        </motion.div>
      )}

      {/* Side-by-Side Comparison Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0B0D]/90 backdrop-blur-xl p-4 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-5xl overflow-auto border border-[#C8A878]/35 bg-[#0D0E12] p-6 sm:p-8"
            >
              <div className="flex items-center justify-between border-b border-[#C8A878]/20 pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8A878]">
                    HOROLOGICAL COMPARISON
                  </p>
                  <h3 className="mt-1 font-serif text-2xl text-[#F3EFE6]">
                    {t(UI_COPY.collections.openCompare, locale)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close comparison"
                  className="flex h-9 w-9 items-center justify-center border border-[#C8A878]/30 text-[#F3EFE6] hover:border-[#C8A878]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#C8A878]/20">
                      <th className="w-36 pb-4 font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                        SPEC
                      </th>
                      {items.map((piece) => (
                        <th key={piece.id} className="pb-3 px-3 align-top">
                          <div className="relative aspect-[3/4] w-20 overflow-hidden border border-[#C8A878]/20 bg-[#0A0B0D]">
                            <img src={piece.image} alt={t(piece.name, locale)} className="h-full w-full object-cover" />
                          </div>
                          <p className="mt-2 font-serif text-base font-normal text-[#F3EFE6]">
                            {t(piece.name, locale)}
                          </p>
                          <p className="font-mono text-[10px] text-[#C8A878]">{piece.reference}</p>
                          <button
                            type="button"
                            onClick={() => onRemove(piece.id)}
                            className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-[#9C968B] hover:text-[#DFC295]"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>{locale === 'zh' ? '移除' : 'Remove'}</span>
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C8A878]/12 font-mono">
                    <tr>
                      <td className="py-2 text-[#9C968B]">{t(UI_COPY.detail.specCalibre, locale)}</td>
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-2 text-[#F3EFE6]">{p.calibre}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 text-[#9C968B]">{t(UI_COPY.detail.specMaterial, locale)}</td>
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-2 text-[#F3EFE6]">{t(p.caseMaterial, locale)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 text-[#9C968B]">{t(UI_COPY.detail.specDimensions, locale)}</td>
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-2 text-[#F3EFE6]">
                          Ø {p.diameterMm} ×{' '}
                          <span className={p.thicknessMm === minThickness ? 'text-[#DFC295] font-medium' : ''}>
                            {p.thicknessMm} mm
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 text-[#9C968B]">{t(UI_COPY.detail.specReserve, locale)}</td>
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-2">
                          <span className={p.powerReserveHours === maxReserve ? 'text-[#DFC295] font-medium' : 'text-[#F3EFE6]'}>
                            {p.powerReserveHours} h
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 text-[#9C968B]">{t(UI_COPY.detail.specFrequency, locale)}</td>
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-2 text-[#F3EFE6]">
                          {p.frequencyVph.toLocaleString()} vph ({p.frequencyHz} Hz)
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 text-[#9C968B]">{t(UI_COPY.detail.specComponents, locale)}</td>
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-2 text-[#F3EFE6]">
                          {p.components} / {p.jewels} Rubis
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 text-[#9C968B]">{t(UI_COPY.detail.specEdition, locale)}</td>
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-2 text-[#F3EFE6]">{t(p.editionLabel, locale)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 text-[#9C968B]">{t(UI_COPY.atelier.estimateLabel, locale)}</td>
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-2 text-[#DFC295]">{t(p.priceDisplay, locale)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3" />
                      {items.map((p) => (
                        <td key={p.id} className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onBookPiece(p);
                            }}
                            className="border border-[#C8A878]/60 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#DFC295] hover:bg-[#C8A878] hover:text-[#0A0B0D]"
                          >
                            {t(UI_COPY.detail.requestViewing, locale)}
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
