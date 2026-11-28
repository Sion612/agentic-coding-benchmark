import { useState } from 'react';
import { Check } from 'lucide-react';
import type { Locale } from '../types/horology';
import { UI_COPY, t } from '../data/i18n';

interface FooterProps {
  locale: Locale;
  onToggleLocale: (next: Locale) => void;
}

export function Footer({ locale, onToggleLocale }: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="border-t border-[#C8A878]/18 bg-[#0A0B0D] py-16 text-[#9C968B]">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 border-b border-[#C8A878]/15 pb-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <p className="font-serif text-2xl tracking-[0.3em] text-[#F3EFE6]">
              {UI_COPY.brand.name}
            </p>
            <p className="mt-1 font-mono text-[10px] tracking-[0.24em] text-[#C8A878]">
              {t(UI_COPY.brand.sub, locale)}
            </p>
            <p className="mt-5 max-w-sm text-xs leading-relaxed text-[#9C968B]">
              {locale === 'zh'
                ? '独立日内瓦高级制表世家。自 1847 年起专注大复杂机械腕表研发、手工润饰与私人孤品定制。'
                : 'Independent Geneva Manufacture dedicated since 1847 to grand complications, hand anglage, and bespoke collector commissions.'}
            </p>
          </div>

          {/* Navigation Links */}
          <div className="grid grid-cols-2 gap-8 text-xs lg:col-span-4">
            <div className="space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A878]">
                {locale === 'zh' ? '探索世家' : 'THE MAISON'}
              </p>
              <a href="#collections" className="block hover:text-[#F3EFE6]">
                {t(UI_COPY.nav.collections, locale)}
              </a>
              <a href="#calibre" className="block hover:text-[#F3EFE6]">
                {t(UI_COPY.nav.calibre, locale)}
              </a>
              <a href="#atelier" className="block hover:text-[#F3EFE6]">
                {t(UI_COPY.nav.atelier, locale)}
              </a>
              <a href="#savoir-faire" className="block hover:text-[#F3EFE6]">
                {t(UI_COPY.nav.savoir, locale)}
              </a>
            </div>
            <div className="space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A878]">
                {locale === 'zh' ? '全球礼遇' : 'CLIENT SERVICES'}
              </p>
              <a href="#boutiques" className="block hover:text-[#F3EFE6]">
                {t(UI_COPY.nav.boutiques, locale)}
              </a>
              <span className="block text-[#5C574E]">Poinçon de Genève</span>
              <span className="block text-[#5C574E]">Vallée de Joux Manufacture</span>
            </div>
          </div>

          {/* Chronicle Newsletter */}
          <div className="lg:col-span-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C8A878]">
              CHRONIQUES DE GENÈVE
            </p>
            <p className="mt-2 text-xs text-[#F3EFE6]">
              {t(UI_COPY.footer.newsletterTitle, locale)}
            </p>

            {subscribed ? (
              <div className="mt-4 inline-flex items-center gap-2 border border-[#C8A878]/40 bg-[#111318] px-4 py-3 text-xs text-[#DFC295]">
                <Check className="h-4 w-4 text-[#C8A878]" />
                <span>{t(UI_COPY.footer.newsletterSuccess, locale)}</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="mt-4 flex">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t(UI_COPY.footer.newsletterPlaceholder, locale)}
                  className="flex-1 border border-[#C8A878]/25 bg-[#111318] px-3.5 py-2.5 text-xs text-[#F3EFE6] placeholder:text-[#5C574E] focus:border-[#C8A878] focus:outline-none"
                />
                <button
                  type="submit"
                  className="border border-l-0 border-[#C8A878]/60 bg-[#C8A878]/15 px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#DFC295] hover:bg-[#C8A878] hover:text-[#0A0B0D]"
                >
                  {t(UI_COPY.footer.newsletterBtn, locale)}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Copyright & Language Bar */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 text-[11px] sm:flex-row sm:items-center">
          <p className="font-mono tracking-wide text-[#5C574E]">
            {t(UI_COPY.footer.rights, locale)}
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onToggleLocale('zh')}
              className={`font-mono ${locale === 'zh' ? 'text-[#DFC295]' : 'text-[#5C574E] hover:text-[#9C968B]'}`}
            >
              简体中文
            </button>
            <span className="text-[#5C574E]">/</span>
            <button
              type="button"
              onClick={() => onToggleLocale('en')}
              className={`font-mono ${locale === 'en' ? 'text-[#DFC295]' : 'text-[#5C574E] hover:text-[#9C968B]'}`}
            >
              ENGLISH
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
