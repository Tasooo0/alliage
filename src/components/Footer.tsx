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
} from 'lucide-react';
import { useState } from 'react';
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
  const [copiedEmail, setCopiedEmail] = useState(false);

  const toggleMobileSection = (id: MobileSectionId) => {
    setOpenMobileSection((prev) => (prev === id ? null : id));
  };

  const handleCopyEmail = async () => {
    const copied = await copyTextToClipboard(siteSettings.contactEmail);
    if (copied) {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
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
    { path: '/admin', label: labels.nav.adminMobile },
  ];

  const navLink = (path: string, label: string, extraClass = '') => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(path);
      }}
      className={`group inline-flex min-h-[44px] md:min-h-[34px] w-full md:w-auto items-center justify-between md:justify-start gap-1.5 py-1 leading-snug text-sm text-[#4A5060] transition-colors hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074FA9] ${extraClass}`}
    >
      <span className="group-hover:underline underline-offset-4 decoration-[#074FA9]/40">
        {label}
      </span>
      <ArrowRight
        className="h-3.5 w-3.5 text-slate-300 md:hidden"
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

      {/* Unified Architectural Body */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-7 xl:gap-8">
          {/* Zone 1: Identity, Civic Mandate & Official Channels */}
          <div className="flex flex-col justify-between gap-5 md:order-1 md:col-span-7 xl:order-1 xl:col-span-4 xl:pr-4">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/');
                  }}
                  aria-label="ALLIAGE — Retour à l’accueil"
                  className="inline-block shrink-0 border border-slate-200 bg-white p-1.5 transition-colors hover:border-[#074FA9] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#074FA9]"
                >
                  <AlliageLogo
                    layout="full"
                    className="h-14 w-14 sm:h-16 sm:w-16"
                  />
                </a>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#04762D]">
                    Maroc · France
                  </p>
                  <p className="mt-0.5 font-serif text-lg font-semibold text-[#090C14] sm:text-xl">
                    {siteSettings.slogan}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#4A5060]">
                Réseau indépendant de la société civile rapprochant le Maroc et
                la France par la culture, la diplomatie citoyenne,
                l’entrepreneuriat, le sport, la jeunesse et la solidarité.
              </p>

              <p className="text-xs font-medium text-[#090C14] tabular-nums">
                Fondation 28 août 2026 <span aria-hidden="true">·</span> Rabat
                &amp; Paris
              </p>
            </div>

            {(() => {
              const socialItems = [
                {
                  key: 'linkedin',
                  label: 'LinkedIn',
                  ariaLabel: 'ALLIAGE sur LinkedIn',
                  href: siteSettings.socialLinks.linkedin?.trim(),
                  hoverClass: 'hover:border-[#074FA9] hover:bg-white hover:text-[#074FA9]',
                  icon: <LinkedInIcon className="h-3.5 w-3.5 shrink-0" />,
                },
                {
                  key: 'instagram',
                  label: 'Instagram',
                  ariaLabel: 'ALLIAGE sur Instagram',
                  href: siteSettings.socialLinks.instagram?.trim(),
                  hoverClass: 'hover:border-[#090C14] hover:bg-white',
                  icon: <Instagram className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
                },
                {
                  key: 'facebook',
                  label: 'Facebook',
                  ariaLabel: 'ALLIAGE sur Facebook',
                  href: siteSettings.socialLinks.facebook?.trim(),
                  hoverClass: 'hover:border-[#074FA9] hover:bg-white hover:text-[#074FA9]',
                  icon: <FacebookIcon className="h-3.5 w-3.5 shrink-0" />,
                },
              ].filter(
                (item) =>
                  item.href &&
                  (item.href.startsWith('https://') || item.href.startsWith('http://'))
              );
              if (socialItems.length === 0) return null;
              const colsClass =
                socialItems.length === 1
                  ? 'grid-cols-1'
                  : socialItems.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3';
              return (
                <div className={`grid ${colsClass} gap-1.5 xl:flex xl:flex-wrap xl:items-center xl:gap-2`}>
                  {socialItems.map((item) => (
                    <a
                      key={item.key}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={item.ariaLabel}
                      className={`inline-flex min-h-[44px] md:min-h-[38px] items-center justify-center gap-1.5 border border-slate-200 bg-[#F7F8FA] px-2 py-2 text-[11px] sm:text-xs xl:px-3 font-medium text-[#090C14] transition-colors ${item.hoverClass} focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </a>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Zone 2: Navigation Index (Accordions on < md, full-width 3-col on md/lg, center 5-col on xl+ desktop) */}
          <div className="md:order-3 md:col-span-12 md:border-t md:border-slate-200/80 md:pt-7 xl:order-2 xl:col-span-5 xl:border-t-0 xl:pt-0">
            {/* Mobile Progressive Accordions (< 768px) */}
            <div className="divide-y divide-slate-200 border-y border-slate-200 md:hidden">
              <div>
                <button
                  type="button"
                  onClick={() => toggleMobileSection('portal')}
                  aria-expanded={openMobileSection === 'portal'}
                  className="flex min-h-[48px] w-full items-center justify-between py-2.5 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#090C14]"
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
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 pb-1.5">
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
                  className="flex min-h-[48px] w-full items-center justify-between py-2.5 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#090C14]"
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
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 pb-1.5">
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
                  className="flex min-h-[48px] w-full items-center justify-between py-2.5 text-left text-xs font-semibold uppercase tracking-[0.18em] text-[#090C14]"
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
                  <div className="grid grid-cols-2 gap-x-4 border-t border-slate-100 py-1.5">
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

            {/* Tablet & Desktop 3-Column Index (768px+) */}
            <div className="hidden md:grid md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)_minmax(0,0.85fr)] md:gap-5">
              <div className="min-w-0">
                <h2 className="border-b border-slate-200 pb-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#090C14] whitespace-nowrap">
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

              <div className="min-w-0">
                <h2 className="border-b border-slate-200 pb-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#090C14] whitespace-nowrap">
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

              <div className="min-w-0">
                <h2 className="border-b border-slate-200 pb-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#090C14] whitespace-nowrap">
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
                  <li className="pt-1">
                    <a
                      href="/nos-actions"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/nos-actions');
                      }}
                      className="inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-[#074FA9] hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      <span>Les {domains.length} domaines</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Zone 3: Secrétariat & Direct Actions Card */}
          <div className="md:order-2 md:col-span-5 xl:order-3 xl:col-span-3">
            <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-5">
              <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#090C14]">
                {labels.footer.contactGovernance}
              </h2>

              <ul className="mt-3 divide-y divide-slate-200/80 border-y border-slate-200/80 text-sm text-[#4A5060]">
                <li className="flex items-center justify-between gap-2 py-2">
                  <a
                    href={`mailto:${siteSettings.contactEmail}`}
                    className="inline-flex min-w-0 items-center gap-2 font-medium text-[#090C14] hover:text-[#074FA9] underline decoration-slate-300 underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-[#074FA9]"
                  >
                    <Mail
                      className="h-3.5 w-3.5 text-[#074FA9] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate text-[13px]">
                      {siteSettings.contactEmail}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copier l’adresse e-mail"
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-[#4A5060] transition-colors hover:border-[#074FA9] hover:text-[#074FA9]"
                  >
                    {copiedEmail ? (
                      <>
                        <Check
                          className="h-3 w-3 text-[#04762D]"
                          aria-hidden="true"
                        />
                        <span className="text-[#04762D]">Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>
                </li>
                <li className="py-2 tabular-nums">
                  <a
                    href={`tel:${siteSettings.phone.replace(/\s+/g, '')}`}
                    className="inline-flex min-h-[30px] items-center gap-2 text-[13px] text-[#090C14] hover:text-[#074FA9] transition-colors focus-visible:outline-2 focus-visible:outline-[#074FA9]"
                  >
                    <Phone
                      className="h-3.5 w-3.5 text-[#04762D] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{siteSettings.phone}</span>
                  </a>
                </li>
                <li className="py-2">
                  <a
                    href="/contact"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/contact');
                    }}
                    className="inline-flex min-h-[30px] w-full items-center justify-between text-[13px] text-[#4A5060] hover:text-[#074FA9] transition-colors"
                  >
                    <span>Formulaire de contact</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              </ul>

              <div className="mt-3.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenSearch}
                  aria-label={labels.footer.searchSite}
                  className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-[#090C14] transition-colors hover:border-[#074FA9] hover:text-[#074FA9] focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap"
                >
                  <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Rechercher</span>
                </button>
                <a
                  href="/rejoindre"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/rejoindre');
                  }}
                  className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 bg-[#074FA9] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#053B80] focus-visible:outline-2 focus-visible:outline-[#074FA9] whitespace-nowrap"
                >
                  <span>Candidater</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Governance Strip */}
      <div className="border-t border-slate-200 bg-[#F7F8FA]">
        <div
          className={`mx-auto flex max-w-7xl flex-col gap-3 px-4 pt-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8 ${
            hasBottomBanner ? 'pb-[76px] sm:pb-16' : 'pb-4 sm:pb-5'
          }`}
        >
          <p className="text-xs font-medium text-[#090C14]">
            © {new Date().getFullYear()} {siteSettings.brandName}. Tous droits
            réservés.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#4A5060]">
            <a
              href="/mentions-legales"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/mentions-legales');
              }}
              className="inline-flex min-h-[44px] md:min-h-[32px] items-center hover:text-[#074FA9] transition-colors"
            >
              {labels.footer.legal}
            </a>
            <a
              href="/politique-de-confidentialite"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/politique-de-confidentialite');
              }}
              className="inline-flex min-h-[44px] md:min-h-[32px] items-center hover:text-[#074FA9] transition-colors"
            >
              {labels.footer.privacy}
            </a>
            <a
              href="/politique-de-cookies"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/politique-de-cookies');
              }}
              className="inline-flex min-h-[44px] md:min-h-[32px] items-center hover:text-[#074FA9] transition-colors"
            >
              {labels.footer.cookies}
            </a>
            <button
              type="button"
              onClick={onOpenCookieSettings}
              className="inline-flex min-h-[44px] md:min-h-[32px] items-center underline decoration-slate-300 underline-offset-4 hover:text-[#074FA9] transition-colors"
            >
              {labels.footer.manageConsent}
            </button>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Revenir en haut de page"
              className="inline-flex min-h-[44px] md:min-h-[34px] items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9] transition-colors"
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



