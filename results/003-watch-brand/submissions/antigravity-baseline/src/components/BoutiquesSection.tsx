import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, Phone } from 'lucide-react';
import type { AppointmentBooking, Locale } from '../types/horology';
import { BOUTIQUE_SALONS } from '../data/heritage';
import { TIMEPIECES } from '../data/timepieces';
import { UI_COPY, t } from '../data/i18n';

interface BoutiquesSectionProps {
  locale: Locale;
  selectedSalonId: string;
  onSelectSalon: (id: string) => void;
  preselectedInterest: string;
  onCreateBooking: (booking: AppointmentBooking) => void;
  latestBooking: AppointmentBooking | null;
  onResetBooking: () => void;
}

function getCityTime(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '10:10:00';
  }
}

export function BoutiquesSection({
  locale,
  selectedSalonId,
  onSelectSalon,
  preselectedInterest,
  onCreateBooking,
  latestBooking,
  onResetBooking,
}: BoutiquesSectionProps) {
  const [, setTick] = useState(0);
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
    const id = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeSalon = BOUTIQUE_SALONS.find((s) => s.id === selectedSalonId) ?? BOUTIQUE_SALONS[0];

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
    <section id="boutiques" className="relative bg-[#0D0E12] py-24 sm:py-32">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="border-b border-[#C8A878]/18 pb-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#C8A878]">
            {t(UI_COPY.boutiques.eyebrow, locale)}
          </p>
          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="font-serif text-4xl font-normal text-[#F3EFE6] sm:text-5xl">
              {t(UI_COPY.boutiques.title, locale)}
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[#9C968B]">
              {t(UI_COPY.boutiques.subtitle, locale)}
            </p>
          </div>
        </div>

        {/* Main Grid: 5 Salons List + Consultation Form */}
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Global Salons Selector & Live Details */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {BOUTIQUE_SALONS.map((salon) => {
                const isSelected = salon.id === selectedSalonId;
                return (
                  <button
                    key={salon.id}
                    type="button"
                    onClick={() => onSelectSalon(salon.id)}
                    className={`border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-[#C8A878] bg-[#C8A878]/12'
                        : 'border-[#C8A878]/18 bg-[#111318] hover:border-[#C8A878]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-lg text-[#F3EFE6]">{t(salon.city, locale)}</span>
                      <span className="font-mono text-xs tabular-nums text-[#DFC295]">
                        {getCityTime(salon.timezone)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#9C968B]">
                      {t(salon.flagshipTag, locale)}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Salon Dossier */}
            <div className="flex-1 border border-[#C8A878]/25 bg-[#111318] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C8A878]/15 pb-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#C8A878]">
                    {t(activeSalon.flagshipTag, locale)}
                  </span>
                  <h3 className="mt-1 font-serif text-3xl text-[#F3EFE6]">
                    {t(activeSalon.city, locale)}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#9C968B]">
                    {t(UI_COPY.boutiques.localTime, locale)}
                  </span>
                  <span className="font-mono text-lg tabular-nums text-[#DFC295]">
                    {getCityTime(activeSalon.timezone)}
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-3 text-xs text-[#C2BCB0]">
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A878]" />
                  <span>{t(activeSalon.address, locale)}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A878]" />
                  <span>{t(activeSalon.hours, locale)}</span>
                </p>
                <p className="flex items-start gap-2.5 font-mono">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A878]" />
                  <span>{activeSalon.phone}</span>
                </p>
              </div>

              <div className="mt-6 border-t border-[#C8A878]/15 pt-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9C968B]">
                  {locale === 'zh' ? '私享礼遇服务' : 'SALON SERVICES'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeSalon.services.map((srv, idx) => (
                    <span
                      key={idx}
                      className="border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-1.5 text-[11px] text-[#DFC295]"
                    >
                      {t(srv, locale)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Private Consultation Form or Confirmed Invitation */}
          <div className="lg:col-span-6 border border-[#C8A878]/28 bg-[#111318] p-6 sm:p-8">
            {latestBooking ? (
              <div className="flex h-full flex-col justify-between border border-[#C8A878]/45 bg-[#0A0B0D] p-6 sm:p-8">
                <div>
                  <div className="flex items-center gap-3 text-[#C8A878]">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-mono text-[11px] uppercase tracking-[0.22em]">
                      {t(UI_COPY.boutiques.invitationTitle, locale)}
                    </span>
                  </div>

                  <p className="mt-4 font-serif text-3xl text-[#F3EFE6]">
                    {latestBooking.clientName}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#9C968B]">
                    {t(UI_COPY.boutiques.invitationNote, locale)}
                  </p>

                  <div className="mt-6 space-y-3 border-y border-[#C8A878]/20 py-5 font-mono text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#9C968B]">INVITATION CODE</span>
                      <span className="text-[#DFC295] font-semibold tracking-[0.16em]">
                        {latestBooking.invitationCode}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9C968B]">SALON</span>
                      <span className="text-[#F3EFE6]">
                        {t(
                          (BOUTIQUE_SALONS.find((s) => s.id === latestBooking.salonId) ?? BOUTIQUE_SALONS[0]).city,
                          locale
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9C968B]">DATE & TIME</span>
                      <span className="text-[#F3EFE6]">
                        {latestBooking.preferredDate} · {latestBooking.preferredTime}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#9C968B] shrink-0">SELECTION</span>
                      <span className="text-right text-[#F3EFE6]">{latestBooking.timepieceSummary}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onResetBooking}
                  className="mt-6 w-full border border-[#C8A878]/50 py-3 text-xs uppercase tracking-[0.2em] text-[#DFC295] hover:bg-[#C8A878] hover:text-[#0A0B0D]"
                >
                  {t(UI_COPY.boutiques.newBookingBtn, locale)}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#C8A878]/15 pb-4">
                  <h3 className="font-serif text-2xl text-[#F3EFE6]">
                    {t(UI_COPY.boutiques.formTitle, locale)}
                  </h3>
                  <Calendar className="h-4 w-4 text-[#C8A878]" />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                      {t(UI_COPY.boutiques.fieldName, locale)}
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder={locale === 'zh' ? '例如：陈先生 / Ms. Lin' : 'e.g. Henri Laurent'}
                      className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 text-xs text-[#F3EFE6] placeholder:text-[#5C574E] focus:border-[#C8A878] focus:outline-none"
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
                      placeholder="collector@domain.com"
                      className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2.5 text-xs text-[#F3EFE6] placeholder:text-[#5C574E] focus:border-[#C8A878] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                      <option value="18:30">18:30 (Evening Private)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#9C968B]">
                    {t(UI_COPY.boutiques.fieldNotes, locale)}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      locale === 'zh'
                        ? '如希望重点体验三问声学暗室或与驻店制表师会面...'
                        : 'Request acoustic chamber demonstration or master watchmaker briefing...'
                    }
                    className="mt-1.5 w-full border border-[#C8A878]/25 bg-[#0A0B0D] px-3 py-2 text-xs text-[#F3EFE6] placeholder:text-[#5C574E] focus:border-[#C8A878] focus:outline-none"
                  />
                </div>

                {errorMsg && <p className="text-xs text-[#E28A7A]">{errorMsg}</p>}

                <button
                  type="submit"
                  className="w-full bg-[#C8A878] py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#0A0B0D] transition-colors hover:bg-[#DFC295]"
                >
                  {t(UI_COPY.boutiques.submitBtn, locale)}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
