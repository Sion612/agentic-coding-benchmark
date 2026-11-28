import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, X } from 'lucide-react';
import type { AppointmentBooking, Locale } from '../types/horology';
import { BOUTIQUE_SALONS } from '../data/heritage';
import { TIMEPIECES } from '../data/timepieces';
import { UI_COPY, t } from '../data/i18n';

interface AppointmentModalProps {
  isOpen: boolean;
  locale: Locale;
  selectedSalonId: string;
  onSelectSalon: (id: string) => void;
  preselectedInterest: string;
  onClose: () => void;
  onCreateBooking: (booking: AppointmentBooking) => void;
  latestBooking: AppointmentBooking | null;
  onResetBooking: () => void;
}

export function AppointmentModal({
  isOpen,
  locale,
  selectedSalonId,
  onSelectSalon,
  preselectedInterest,
  onClose,
  onCreateBooking,
  latestBooking,
  onResetBooking,
}: AppointmentModalProps) {
  const [interest, setInterest] = useState(preselectedInterest || TIMEPIECES[0].reference);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-12');
  const [preferredTime, setPreferredTime] = useState('14:30');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (preselectedInterest) setInterest(preselectedInterest);
  }, [preselectedInterest]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientEmail.includes('@')) {
      setErrorMsg(
        locale === 'zh'
          ? '请填写您的尊称姓名与有效电子邮箱。'
          : 'Please provide your name and a valid email address.'
      );
      return;
    }
    setErrorMsg('');
    const code = `MV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    onCreateBooking({
      id: `${Date.now()}`,
      invitationCode: code,
      salonId: selectedSalonId,
      timepieceSummary: interest,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      preferredDate,
      preferredTime,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0B0D]/90 backdrop-blur-xl p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl border border-[#C8A878]/35 bg-[#111318] p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking dialog"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center border border-[#C8A878]/25 text-[#F3EFE6] hover:border-[#C8A878]"
            >
              <X className="h-4 w-4" />
            </button>

            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8A878]">
              SALON CONCIERGE · GENÈVE 1847
            </p>
            <h3 className="mt-2 font-serif text-3xl text-[#F3EFE6]">
              {t(UI_COPY.boutiques.formTitle, locale)}
            </h3>

            {latestBooking ? (
              <div className="mt-6 border border-[#C8A878]/40 bg-[#0A0B0D] p-6">
                <div className="flex items-center gap-2 text-[#C8A878]">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em]">
                    {t(UI_COPY.boutiques.invitationTitle, locale)}
                  </span>
                </div>
                <p className="mt-3 font-serif text-2xl text-[#F3EFE6]">{latestBooking.clientName}</p>
                <p className="mt-1.5 text-xs text-[#9C968B]">
                  {t(UI_COPY.boutiques.invitationNote, locale)}
                </p>
                <div className="mt-4 space-y-2 border-y border-[#C8A878]/20 py-4 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#9C968B]">CODE</span>
                    <span className="text-[#DFC295]">{latestBooking.invitationCode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9C968B]">DATE</span>
                    <span className="text-[#F3EFE6]">
                      {latestBooking.preferredDate} · {latestBooking.preferredTime}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#9C968B]">PIECE</span>
                    <span className="text-right text-[#F3EFE6]">{latestBooking.timepieceSummary}</span>
                  </div>
                </div>
                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={onResetBooking}
                    className="flex-1 border border-[#C8A878]/40 py-2.5 text-xs uppercase tracking-[0.16em] text-[#DFC295]"
                  >
                    {t(UI_COPY.boutiques.newBookingBtn, locale)}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 bg-[#C8A878] py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#0A0B0D]"
                  >
                    {locale === 'zh' ? '完成' : 'Done'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                    {t(UI_COPY.boutiques.fieldSalon, locale)}
                  </label>
                  <select
                    value={selectedSalonId}
                    onChange={(e) => onSelectSalon(e.target.value)}
                    className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 text-xs text-[#F3EFE6] focus:border-[#C8A878] focus:outline-none"
                  >
                    {BOUTIQUE_SALONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {t(s.city, locale)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                    {t(UI_COPY.boutiques.fieldPiece, locale)}
                  </label>
                  <input
                    type="text"
                    value={interest}
                    onChange={(e) => setInterest(e.target.value)}
                    className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 text-xs text-[#DFC295] focus:border-[#C8A878] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                      {t(UI_COPY.boutiques.fieldName, locale)}
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 text-xs text-[#F3EFE6] focus:border-[#C8A878] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                      {t(UI_COPY.boutiques.fieldEmail, locale)}
                    </label>
                    <input
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 text-xs text-[#F3EFE6] focus:border-[#C8A878] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                      {t(UI_COPY.boutiques.fieldDate, locale)}
                    </label>
                    <input
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 font-mono text-xs text-[#F3EFE6] focus:border-[#C8A878] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                      {t(UI_COPY.boutiques.fieldTime, locale)}
                    </label>
                    <select
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 font-mono text-xs text-[#F3EFE6] focus:border-[#C8A878] focus:outline-none"
                    >
                      <option value="11:00">11:00</option>
                      <option value="14:30">14:30</option>
                      <option value="16:30">16:30</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                    {t(UI_COPY.boutiques.fieldNotes, locale)}
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 text-xs text-[#F3EFE6] focus:border-[#C8A878] focus:outline-none"
                  />
                </div>

                {errorMsg && <p className="text-xs text-[#E28A7A]">{errorMsg}</p>}

                <button
                  type="submit"
                  className="w-full bg-[#C8A878] py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#0A0B0D] hover:bg-[#DFC295]"
                >
                  {t(UI_COPY.boutiques.submitBtn, locale)}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
