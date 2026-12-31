import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Instagram,
  Mail,
  Phone,
  Search,
  Send,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { getUiLabels, type SupportedLocale } from '../i18n/locale';
import { copyTextToClipboard } from '../lib/clipboard';
import type { DomainItem, SiteSettings } from '../shared/types';
import { AlliageLogo } from './AlliageLogo';
import { FacebookIcon, LinkedInIcon } from './ShareButtons';

interface FooterProps {
  siteSettings: SiteSettings;
  domains: DomainItem[];
  locale: SupportedLocale;
  hasBottomBanner?: boolean;
  onNavigate: (to: string) => void;
  onOpenCookieSettings: () => void;
  onOpenSearch: () => void;
}

type MobileSectionId = 'portal' | 'network' | 'domains';

export function Footer({
  siteSettings,
  domains,
  locale,
  hasBottomBanner = false,
  onNavigate,
  onOpenCookieSettings,
  onOpenSearch,
}: FooterProps) {
  const featuredDomains = domains.slice(0, 5);
  const domainsCountPadded = String(domains.length).padStart(2, '0');
  const labels = getUiLabels(locale);
  const [openMobileSection, setOpenMobileSection] =
    useState<MobileSectionId | null>(null);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const toggleMobileSection = (id: MobileSectionId) => {
    setOpenMobileSection((prev) => (prev === id ? null : id));
  };

  const handleCopy = async (value: string, field: 'email' | 'phone') => {
    const copied = await copyTextToClipboard(value);
    if (copied) {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiedField(field);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedField(null);
        copyTimerRef.current = null;
      }, 2000);
    }
  };

  const portalLinks = [
    { path: '/', label: labels.nav.home },
    { path: '/a-propos', label: labels.nav.about },
    { path: '/le-reseau', label: labels.nav.network },
    { path: '/nos-actions', label: labels.nav.actions },
    { path: '/almanach', label: labels.nav.almanach },
  ];

  const networkLinks = [
    { path: '/actualites', label: labels.nav.news },
    { path: '/evenements', label: labels.nav.events },
    { path: '/espace-presse', label: labels.nav.press },
    { path: '/rejoindre', label: labels.nav.join },
    { path: '/admin', label: 'Espace admin' },
  ];

  const socialItems = [
    {
      key: 'linkedin',
      label: 'LinkedIn',
      ariaLabel: 'ALLIAGE sur LinkedIn',
      href: siteSettings.socialLinks.linkedin?.trim(),
      hoverClass:
        'hover:border-[#074FA9] hover:bg-[#074FA9] hover:text-white focus-visible:border-[#074FA9]',
      icon: <LinkedInIcon className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      ariaLabel: 'ALLIAGE sur Instagram',
      href: siteSettings.socialLinks.instagram?.trim(),
      hoverClass:
        'hover:border-[#090C14] hover:bg-[#090C14] hover:text-white focus-visible:border-[#090C14]',
      icon: <Instagram className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    {
      key: 'facebook',
      label: 'Facebook',
      ariaLabel: 'ALLIAGE sur Facebook',
      href: siteSettings.socialLinks.facebook?.trim(),
      hoverClass:
        'hover:border-[#074FA9] hover:bg-[#074FA9] hover:text-white focus-visible:border-[#074FA9]',
      icon: <FacebookIcon className="h-3.5 w-3.5 shrink-0" />,
    },
  ].filter(
    (item) =>
      item.href &&
      (item.href.startsWith('https://') || item.href.startsWith('http://'))
  );

  const navLink = (path: string, label: string, extraClass = '') => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(path);
      }}
      className={`group inline-flex min-h-[44px] md:min-h-[34px] w-full items-center justify-between md:justify-start gap-1.5 py-1 text-[13.5px] leading-snug text-[#4A5060] transition-colors duration-150 hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074FA9] ${extraClass}`}
    >
      <span className="truncate group-hover:underline underline-offset-4 decoration-[#074FA9]/40">
        {label}
      </span>
      <ArrowRight
        className="h-3.5 w-3.5 shrink-0 text-slate-300 md:hidden"
        aria-hidden="true"
      />
    </a>
  );

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative border-t border-slate-200 bg-white text-[#090C14]">
      {/* Signature 3px tricolor hairline */}
      <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
        <span className="bg-[#058F37]" />
        <span className="bg-[#E10407]" />
        <span className="bg-[#074FA9]" />
      </div>

      {/* Architectural Full-Bleed-to-Hairline Footer Grid (zero dead voids) */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 md:items-stretch xl:grid-cols-[minmax(0,336px)_minmax(0,1fr)_minmax(0,280px)]">
          {/* Zone 1: Institutional Identity, Mandate & Unified Social Bar */}
          <div className="flex flex-col justify-between gap-5 py-6 sm:py-7 md:col-span-7 md:border-r md:border-slate-200 md:pr-7 md:py-8 xl:col-span-1 xl:pr-8 xl:py-9">
            <div className="space-y-3.5">
              <div className="flex items-center gap-3.5">
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/');
                  }}
                  aria-label="ALLIAGE — Retour à l’accueil"
                  className="inline-flex shrink-0 items-center justify-center border border-slate-200 bg-white p-1.5 transition-colors duration-150 hover:border-[#074FA9] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#074FA9]"
                >
                  <AlliageLogo
                    layout="full"
                    className="h-[64px] w-[64px] sm:h-[74px] sm:w-[74px]"
                  />
                </a>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#04762D]">
                    Maroc · France
                  </p>
                  <p className="mt-0.5 font-serif text-[19px] font-semibold leading-tight text-[#090C14] sm:text-xl">
                    {siteSettings.slogan}
                  </p>
                </div>
              </div>

              <p className="max-w-sm text-[13.5px] leading-relaxed text-[#4A5060]">
                Réseau indépendant de la société civile rapprochant le Maroc et
                la France par la culture, la diplomatie citoyenne,
                l’entrepreneuriat, le sport, la jeunesse et la solidarité.
              </p>

              <p className="text-xs font-medium text-[#090C14] tabular-nums">
                Fondation 28 août 2026 <span aria-hidden="true" className="text-slate-300">·</span> Rabat &amp; Paris
              </p>
            </div>

            {socialItems.length > 0 && (
              <div
                aria-label="Réseaux officiels ALLIAGE"
                className="flex items-center gap-1.5 pt-1"
              >
                <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4A5060]/80">
                  Suivre
                </span>
                {socialItems.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.ariaLabel}
                    title={item.label}
                    className={`group relative inline-flex h-8 w-8 items-center justify-center border border-slate-200 bg-[#F7F8FA] text-[#090C14] transition-all duration-150 ${item.hoverClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074FA9]`}
                  >
                    {item.icon}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 bg-[#090C14] px-1.5 py-0.5 text-[10px] font-medium leading-none text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 whitespace-nowrap"
                    >
                      {item.label}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Zone 2: Navigation Index (Compact accordions on mobile, balanced 3-col on tablet/desktop) */}
          <div className="border-t border-slate-200 md:order-3 md:col-span-12 md:py-7 xl:order-2 xl:col-span-1 xl:border-t-0 xl:border-r xl:border-slate-200 xl:px-8 xl:py-9">
            {/* Mobile Progressive Accordions (< 768px) */}
            <div className="divide-y divide-slate-200 md:hidden">
              <div>
                <button
                  type="button"
                  onClick={() => toggleMobileSection('portal')}
                  aria-expanded={openMobileSection === 'portal'}
                  className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#090C14]"
                >
                  <span>Le Portail</span>
                  <span className="inline-flex items-center gap-2.5">
                    <span className="font-mono text-[11px] font-normal text-[#4A5060] tabular-nums">
                      {String(portalLinks.length).padStart(2, '0')}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#4A5060] transition-transform duration-150 ${
                        openMobileSection === 'portal'
                          ? 'rotate-180 text-[#074FA9]'
                          : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
                {openMobileSection === 'portal' && (
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 pb-1">
                    {portalLinks.map((item) => (
                      <li key={item.path}>{navLink(item.path, item.label)}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => toggleMobileSection('network')}
                  aria-expanded={openMobileSection === 'network'}
                  className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#090C14]"
                >
                  <span>Vie du réseau</span>
                  <span className="inline-flex items-center gap-2.5">
                    <span className="font-mono text-[11px] font-normal text-[#4A5060] tabular-nums">
                      {String(networkLinks.length).padStart(2, '0')}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#4A5060] transition-transform duration-150 ${
                        openMobileSection === 'network'
                          ? 'rotate-180 text-[#074FA9]'
                          : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
                {openMobileSection === 'network' && (
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 pb-1">
                    {networkLinks.map((item) => (
                      <li key={item.path}>{navLink(item.path, item.label)}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => toggleMobileSection('domains')}
                  aria-expanded={openMobileSection === 'domains'}
                  className="flex min-h-[48px] w-full items-center justify-between py-2 text-left text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#090C14]"
                >
                  <span>Champs d’action</span>
                  <span className="inline-flex items-center gap-2.5">
                    <span className="font-mono text-[11px] font-normal text-[#4A5060] tabular-nums">
                      {domainsCountPadded}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#4A5060] transition-transform duration-150 ${
                        openMobileSection === 'domains'
                          ? 'rotate-180 text-[#074FA9]'
                          : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
                {openMobileSection === 'domains' && (
                  <div className="grid grid-cols-2 gap-x-4 border-t border-slate-100 py-1">
                    {featuredDomains.map((domain) => (
                      <div key={domain.id}>
                        {navLink(
                          `/nos-actions?domaine=${domain.id}`,
                          domain.name
                        )}
                      </div>
                    ))}
                    <div>
                      {navLink(
                        '/nos-actions',
                        `Les ${domains.length} domaines`,
                        'font-medium text-[#074FA9]'
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tablet & Desktop Balanced 3-Column Index (768px+) */}
            <div className="hidden md:grid md:h-full md:grid-cols-3 md:gap-x-6 xl:gap-x-7">
              <div className="flex min-w-0 flex-col">
                <h2 className="border-b border-slate-200 pb-2.5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#090C14] whitespace-nowrap">
                  Le Portail
                </h2>
                <ul className="mt-2.5 space-y-0.5">
                  {portalLinks.map((item) => (
                    <li key={item.path}>
                      {navLink(item.path, item.label)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex min-w-0 flex-col">
                <h2 className="border-b border-slate-200 pb-2.5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#090C14] whitespace-nowrap">
                  Vie du réseau
                </h2>
                <ul className="mt-2.5 space-y-0.5">
                  {networkLinks.map((item) => (
                    <li key={item.path}>
                      {navLink(item.path, item.label)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex min-w-0 flex-col">
                <h2 className="border-b border-slate-200 pb-2.5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#090C14] whitespace-nowrap">
                  Champs d’action
                </h2>
                <ul className="mt-2.5 space-y-0.5">
                  {featuredDomains.map((domain) => (
                    <li key={domain.id}>
                      {navLink(
                        `/nos-actions?domaine=${domain.id}`,
                        domain.name
                      )}
                    </li>
                  ))}
                </ul>
                <a
                  href="/nos-actions"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/nos-actions');
                  }}
                  className="mt-auto pt-3 inline-flex min-h-[28px] items-center gap-1 text-xs font-semibold text-[#074FA9] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  <span>Les {domains.length} domaines</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Zone 3: Ultra-Compact Correspondence & Quick-Action Card */}
          <div className="my-4 overflow-hidden border border-slate-200 bg-[#F7F8FA] md:order-2 md:col-span-5 md:my-0 md:ml-6 md:self-center xl:order-3 xl:col-span-1 xl:ml-6">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-3 py-2">
              <h2 className="font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-[#090C14] whitespace-nowrap">
                Contact
              </h2>
              <span className="text-[10px] font-medium text-[#4A5060]/80 whitespace-nowrap">
                Rabat · Paris
              </span>
            </div>

            <ul className="divide-y divide-slate-200/70 bg-white">
              <li className="flex min-h-[42px] sm:min-h-[38px] items-center justify-between gap-2 px-3 transition-colors duration-150 hover:bg-[#F7F8FA]/70">
                <a
                  href={`mailto:${siteSettings.contactEmail}`}
                  className="group inline-flex min-w-0 flex-1 items-center gap-2 py-1.5 text-[12.5px] font-medium text-[#090C14] transition-colors duration-150 hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9]"
                >
                  <Mail
                    className="h-3.5 w-3.5 shrink-0 text-[#074FA9]"
                    aria-hidden="true"
                  />
                  <span className="truncate underline decoration-slate-300 underline-offset-[3px] group-hover:decoration-[#074FA9]/50">
                    {siteSettings.contactEmail}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(siteSettings.contactEmail, 'email')}
                  aria-label="Copier l’adresse e-mail"
                  title="Copier l’adresse e-mail"
                  className={`relative inline-flex h-7 w-7 shrink-0 items-center justify-center border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#074FA9] ${
                    copiedField === 'email'
                      ? 'border-[#04762D] bg-[#04762D]/10 text-[#04762D]'
                      : 'border-slate-200/90 bg-[#F7F8FA] text-[#4A5060] hover:border-[#074FA9] hover:bg-white hover:text-[#074FA9]'
                  }`}
                >
                  {copiedField === 'email' ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  {copiedField === 'email' && (
                    <span
                      role="status"
                      className="pointer-events-none absolute right-full top-1/2 mr-1.5 -translate-y-1/2 bg-[#090C14] px-1.5 py-0.5 text-[10px] font-medium leading-none text-white whitespace-nowrap"
                    >
                      Copié
                    </span>
                  )}
                </button>
              </li>

              <li className="flex min-h-[42px] sm:min-h-[38px] items-center justify-between gap-2 px-3 transition-colors duration-150 hover:bg-[#F7F8FA]/70">
                <a
                  href={`tel:${siteSettings.phone.replace(/\s+/g, '')}`}
                  className="inline-flex min-w-0 flex-1 items-center gap-2 py-1.5 text-[12.5px] font-medium text-[#090C14] tabular-nums transition-colors duration-150 hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9]"
                >
                  <Phone
                    className="h-3.5 w-3.5 shrink-0 text-[#04762D]"
                    aria-hidden="true"
                  />
                  <span className="truncate">{siteSettings.phone}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(siteSettings.phone, 'phone')}
                  aria-label="Copier le numéro de téléphone"
                  title="Copier le numéro de téléphone"
                  className={`relative inline-flex h-7 w-7 shrink-0 items-center justify-center border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#074FA9] ${
                    copiedField === 'phone'
                      ? 'border-[#04762D] bg-[#04762D]/10 text-[#04762D]'
                      : 'border-slate-200/90 bg-[#F7F8FA] text-[#4A5060] hover:border-[#04762D] hover:bg-white hover:text-[#04762D]'
                  }`}
                >
                  {copiedField === 'phone' ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  {copiedField === 'phone' && (
                    <span
                      role="status"
                      className="pointer-events-none absolute right-full top-1/2 mr-1.5 -translate-y-1/2 bg-[#090C14] px-1.5 py-0.5 text-[10px] font-medium leading-none text-white whitespace-nowrap"
                    >
                      Copié
                    </span>
                  )}
                </button>
              </li>
            </ul>

            <div className="flex items-center gap-1.5 border-t border-slate-200/80 bg-[#F7F8FA] p-2">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label={labels.footer.searchSite}
                title="Rechercher sur le site"
                className="inline-flex h-[34px] w-[34px] sm:h-[32px] sm:w-[32px] shrink-0 items-center justify-center border border-slate-300/90 bg-white text-[#090C14] transition-colors duration-150 hover:border-[#074FA9] hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9]"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/contact');
                }}
                className="inline-flex h-[34px] sm:h-[32px] flex-1 items-center justify-center gap-1.5 border border-slate-300/90 bg-white px-2 text-[11.5px] font-medium text-[#090C14] transition-colors duration-150 hover:border-[#074FA9] hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap"
              >
                <Send className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Écrire</span>
              </a>
              <a
                href="/rejoindre"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/rejoindre');
                }}
                className="inline-flex h-[34px] sm:h-[32px] flex-[1.2] items-center justify-center gap-1 bg-[#074FA9] px-2.5 text-[11.5px] font-semibold text-white transition-colors duration-150 hover:bg-[#053B80] focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap"
              >
                <span>Candidater</span>
                <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Governance Strip */}
      <div className="border-t border-slate-200 bg-white">
        <div
          className={`mx-auto flex max-w-7xl flex-col gap-2.5 px-4 pt-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8 ${
            hasBottomBanner ? 'pb-[84px] md:pb-16' : 'pb-[68px] md:pb-4'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-[#090C14] tabular-nums">
              © {new Date().getFullYear()} {siteSettings.brandName}. Tous droits
              réservés.
            </p>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Revenir en haut de page"
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-slate-200 bg-[#F7F8FA] px-3 py-1.5 text-xs font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9] transition-colors duration-150 lg:hidden whitespace-nowrap"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Haut</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 border-t border-slate-100 pt-2 lg:border-t-0 lg:pt-0 text-xs text-[#4A5060]">
            <a
              href="/mentions-legales"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/mentions-legales');
              }}
              className="inline-flex min-h-[44px] md:min-h-[32px] items-center hover:text-[#074FA9] transition-colors duration-150 whitespace-nowrap"
            >
              {labels.footer.legal}
            </a>
            <a
              href="/politique-de-confidentialite"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/politique-de-confidentialite');
              }}
              className="inline-flex min-h-[44px] md:min-h-[32px] items-center hover:text-[#074FA9] transition-colors duration-150"
            >
              {labels.footer.privacy}
            </a>
            <a
              href="/politique-de-cookies"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/politique-de-cookies');
              }}
              className="inline-flex min-h-[44px] md:min-h-[32px] items-center hover:text-[#074FA9] transition-colors duration-150 whitespace-nowrap"
            >
              {labels.footer.cookies}
            </a>
            <button
              type="button"
              onClick={onOpenCookieSettings}
              className="inline-flex min-h-[44px] md:min-h-[32px] items-center underline decoration-slate-300 underline-offset-4 hover:text-[#074FA9] transition-colors duration-150 whitespace-nowrap"
            >
              {labels.footer.manageConsent}
            </button>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Revenir en haut de page"
              className="hidden lg:inline-flex min-h-[34px] items-center gap-1.5 border border-slate-200 bg-[#F7F8FA] px-3 py-1.5 font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9] transition-colors duration-150 whitespace-nowrap"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Haut</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
