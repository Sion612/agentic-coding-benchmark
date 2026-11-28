import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Scale, X } from 'lucide-react';
import type { Locale } from '../types/horology';
import { UI_COPY, t } from '../data/i18n';

interface NavbarProps {
  locale: Locale;
  onToggleLocale: (next: Locale) => void;
  compareCount: number;
  onOpenCompare: () => void;
  onOpenBooking: () => void;
}

export function Navbar({
  locale,
  onToggleLocale,
  compareCount,
  onOpenCompare,
  onOpenBooking,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { href: '#collections', label: t(UI_COPY.nav.collections, locale) },
    { href: '#calibre', label: t(UI_COPY.nav.calibre, locale) },
    { href: '#atelier', label: t(UI_COPY.nav.atelier, locale) },
    { href: '#savoir-faire', label: t(UI_COPY.nav.savoir, locale) },
    { href: '#boutiques', label: t(UI_COPY.nav.boutiques, locale) },
  ];

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${
          scrolled
            ? 'bg-[#0A0B0D]/88 backdrop-blur-xl border-b border-[#C8A878]/18'
            : 'bg-gradient-to-b from-[#0A0B0D]/85 via-[#0A0B0D]/40 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          {/* Left Navigation (Desktop) */}
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
            {navLinks.slice(0, 3).map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="group relative text-[11px] uppercase tracking-[0.2em] text-[#9C968B] transition-colors hover:text-[#F3EFE6]"
              >
                {link.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-0 bg-[#C8A878] transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </nav>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center border border-[#C8A878]/25 text-[#F3EFE6] transition-colors hover:border-[#C8A878] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Center Maison Wordmark */}
          <a
            href="#hero"
            className="flex flex-col items-center text-center group min-w-0"
            aria-label="Maison Valencour Home"
          >
            <span className="whitespace-nowrap font-serif text-sm sm:text-xl tracking-[0.2em] sm:tracking-[0.34em] text-[#F3EFE6] transition-colors group-hover:text-[#DFC295]">
              {UI_COPY.brand.name}
            </span>
            <span className="mt-0.5 whitespace-nowrap font-mono text-[8px] sm:text-[9px] tracking-[0.18em] sm:tracking-[0.28em] text-[#C8A878]/85 uppercase">
              {t(UI_COPY.brand.sub, locale)}
            </span>
          </a>

          {/* Right Navigation & Actions */}
          <div className="flex items-center gap-3 sm:gap-5">
            <nav className="hidden items-center gap-7 lg:flex mr-2" aria-label="Secondary">
              {navLinks.slice(3).map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="group relative text-[11px] uppercase tracking-[0.2em] text-[#9C968B] transition-colors hover:text-[#F3EFE6]"
                >
                  {link.label}
                  <span className="absolute -bottom-1.5 left-0 h-px w-0 bg-[#C8A878] transition-all duration-300 group-hover:w-full" />
                </a>
              ))}
            </nav>

            {compareCount > 0 && (
              <button
                type="button"
                onClick={onOpenCompare}
                className="hidden sm:inline-flex items-center gap-1.5 border border-[#C8A878]/35 bg-[#111318] px-3 py-1.5 text-[11px] tracking-[0.14em] text-[#DFC295] transition-colors hover:border-[#C8A878]"
              >
                <Scale className="h-3.5 w-3.5" />
                <span className="font-mono tabular-nums">{compareCount}/3</span>
              </button>
            )}

            {/* ZH / EN Toggle */}
            <div
              className="inline-flex shrink-0 items-center border border-[#C8A878]/25 bg-[#0D0E12]/80 p-0.5"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onToggleLocale('zh')}
                className={`whitespace-nowrap px-2 py-1 text-[10px] font-medium tracking-[0.1em] transition-colors ${
                  locale === 'zh'
                    ? 'bg-[#C8A878] text-[#0A0B0D]'
                    : 'text-[#C2BCB0] hover:text-[#F3EFE6]'
                }`}
              >
                中文
              </button>
              <button
                type="button"
                onClick={() => onToggleLocale('en')}
                className={`whitespace-nowrap px-2 py-1 text-[10px] font-medium tracking-[0.1em] transition-colors ${
                  locale === 'en'
                    ? 'bg-[#C8A878] text-[#0A0B0D]'
                    : 'text-[#C2BCB0] hover:text-[#F3EFE6]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenBooking}
              className="hidden sm:inline-flex items-center border border-[#C8A878]/60 bg-[#C8A878]/10 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-[#DFC295] transition-all hover:bg-[#C8A878] hover:text-[#0A0B0D]"
            >
              {t(UI_COPY.nav.bookSalon, locale)}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Luxury Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0A0B0D]/98 backdrop-blur-2xl p-6"
          >
            <div className="flex items-center justify-between border-b border-[#C8A878]/20 pb-5">
              <div>
                <p className="font-serif text-lg tracking-[0.3em] text-[#F3EFE6]">{UI_COPY.brand.name}</p>
                <p className="font-mono text-[10px] tracking-[0.22em] text-[#C8A878]">{t(UI_COPY.brand.sub, locale)}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center border border-[#C8A878]/30 text-[#F3EFE6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex flex-col gap-6 my-auto">
              {navLinks.map((link, idx) => (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => handleNavClick(link.href)}
                  className="flex items-baseline gap-4 text-left group"
                >
                  <span className="font-mono text-xs text-[#C8A878]/70">0{idx + 1}</span>
                  <span className="font-serif text-3xl tracking-wide text-[#F3EFE6] group-hover:text-[#C8A878] transition-colors">
                    {link.label}
                  </span>
                </button>
              ))}
            </nav>

            <div className="flex flex-col gap-3 border-t border-[#C8A878]/20 pt-5">
              {compareCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenCompare();
                  }}
                  className="w-full border border-[#C8A878]/35 py-3 text-xs uppercase tracking-[0.2em] text-[#DFC295]"
                >
                  {t(UI_COPY.nav.compare, locale)} ({compareCount}/3)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenBooking();
                }}
                className="w-full bg-[#C8A878] py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#0A0B0D]"
              >
                {t(UI_COPY.nav.bookSalon, locale)}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
