import {
  ArrowRight,
  Mail,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getUiLabels, type SupportedLocale } from '../i18n/locale';
import { isAdminRoutePath } from '../shared/cmsLinks';
import { AlliageLogo } from './AlliageLogo';

interface HeaderProps {
  currentPath: string;
  locale: SupportedLocale;
  slogan?: string;
  contactEmail?: string;
  onNavigate: (to: string) => void;
  onOpenSearch: () => void;
  onMobileOpenChange?: (open: boolean) => void;
}

export function Header({
  currentPath,
  locale,
  slogan = 'Deux Nations. Une Ambition.',
  contactEmail = 'contact@alliage.net',
  onNavigate,
  onOpenSearch,
  onMobileOpenChange,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const labels = getUiLabels(locale);

  const navItems = [
    { label: labels.nav.home, path: '/' },
    { label: labels.nav.about, path: '/a-propos' },
    { label: labels.nav.network, path: '/le-reseau' },
    { label: labels.nav.actions, path: '/nos-actions' },
    { label: labels.nav.news, path: '/actualites' },
    { label: labels.nav.almanach, path: '/almanach' },
    { label: labels.nav.events, path: '/evenements' },
    { label: labels.nav.contact, path: '/contact' },
  ];

  useEffect(() => {
    setMobileOpen(false);
  }, [currentPath]);

  useEffect(() => {
    onMobileOpenChange?.(mobileOpen);
  }, [mobileOpen, onMobileOpenChange]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      root.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    if (path === '/admin') return isAdminRoutePath(currentPath);
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40">
      {/* Sticky bar container holds backdrop-blur so fixed drawer overlay keeps viewport as containing block */}
      <div
        className={`relative z-40 transition-all duration-200 ${
          scrolled || mobileOpen
            ? 'border-b border-slate-300/90 bg-white/95 backdrop-blur-md shadow-[0_2px_16px_rgba(9,12,20,0.06)]'
            : 'border-b border-slate-200 bg-white'
        }`}
      >
        {/* Signature 3px tricolor hairline echoing the official ALLIAGE emblem */}
        <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
          <span className="bg-[#058F37]" />
          <span className="bg-[#E10407]" />
          <span className="bg-[#074FA9]" />
        </div>

        <div className="mx-auto flex h-[52px] sm:h-16 lg:h-[68px] max-w-7xl items-center justify-between gap-2 sm:gap-3 xl:gap-4 px-3.5 sm:px-6 xl:px-8">
          {/* Zone 1: Official brand lockup */}
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="shrink-0 whitespace-nowrap py-1 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#074FA9]"
            aria-label="ALLIAGE — Retour à l’accueil"
          >
            <AlliageLogo />
          </a>

          {/* Zone 2: Single-line architectural navigation with bottom-flush active rule */}
          <nav
            aria-label="Navigation principale"
            className="hidden lg:flex h-full items-stretch gap-0.5 xl:gap-1 text-[12.5px] xl:text-[13px] font-medium text-[#4A5060]"
          >
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleLink(e, item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative inline-flex items-center whitespace-nowrap shrink-0 px-2 xl:px-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#074FA9] ${
                    active
                      ? 'font-semibold text-[#090C14]'
                      : 'hover:bg-[#F7F8FA]/80 hover:text-[#090C14]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-2 xl:inset-x-2.5 bottom-0 h-[2px] transition-opacity duration-150 ${
                      active
                        ? 'bg-[#074FA9] opacity-100'
                        : 'bg-slate-300 opacity-0 group-hover:opacity-100'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Unified hairline utilities + distinct Primary CTA + Mobile/Tablet trigger */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="inline-flex items-center divide-x divide-slate-200 border border-slate-200 bg-[#F7F8FA]">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSearch();
                }}
                title={`${labels.search.triggerLabel} (⌘K)`}
                aria-label={labels.search.triggerLabel}
                className="inline-flex h-11 w-11 sm:h-9 sm:w-9 xl:w-auto xl:px-3 items-center justify-center gap-2 text-[#4A5060] hover:bg-white hover:text-[#090C14] transition-colors shrink-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#074FA9]"
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden 2xl:inline text-xs font-medium">
                  {labels.search.triggerLabel}
                </span>
                <kbd className="hidden xl:inline-block border border-slate-200 bg-white px-1 py-0.5 font-mono text-[10px] leading-none text-[#4A5060]">
                  ⌘K
                </kbd>
              </button>

              <a
                href="/admin"
                onClick={(e) => handleLink(e, '/admin')}
                title="Espace administratif & CMS"
                aria-label="Espace administratif & CMS"
                aria-current={isActive('/admin') ? 'page' : undefined}
                className={`inline-flex h-11 w-11 sm:h-9 sm:w-9 xl:w-auto xl:px-2.5 items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#074FA9] ${
                  isActive('/admin')
                    ? 'bg-white text-[#074FA9] font-semibold'
                    : 'text-[#4A5060] hover:bg-white hover:text-[#090C14]'
                }`}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline">{labels.nav.dashboard}</span>
              </a>
            </div>

            <span
              className="hidden sm:block h-5 w-px bg-slate-200"
              aria-hidden="true"
            />

            <a
              href="/rejoindre"
              onClick={(e) => handleLink(e, '/rejoindre')}
              aria-label={labels.nav.join}
              className="group hidden sm:inline-flex min-h-[38px] lg:min-h-[38px] xl:min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-[#074FA9] px-3.5 lg:px-3 xl:px-4 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#053B80] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074FA9]"
            >
              <span className="lg:hidden xl:inline">{labels.nav.join}</span>
              <span className="hidden lg:inline xl:hidden">Rejoindre</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              className={`inline-flex h-11 w-11 sm:h-[38px] sm:w-auto sm:px-3 items-center justify-center gap-1.5 border text-xs font-semibold transition-colors lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074FA9] ${
                mobileOpen
                  ? 'border-[#090C14] bg-[#090C14] text-white'
                  : 'border-slate-200 bg-white text-[#090C14] hover:border-slate-300 hover:bg-[#F7F8FA]'
              }`}
            >
              {mobileOpen ? (
                <>
                  <X className="h-4 w-4 sm:h-3.5 sm:w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Fermer</span>
                </>
              ) : (
                <>
                  <Menu className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Menu</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Navigation Drawer with Viewport-Level Outside-Click Backdrop */}
      {mobileOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-x-0 bottom-0 top-[55px] sm:top-[67px] z-30 bg-[#090C14]/35 backdrop-blur-[2px] lg:hidden"
          />
          <div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navigation"
            className="fixed inset-x-0 top-[55px] sm:top-[67px] z-40 max-h-[calc(100dvh-55px)] sm:max-h-[calc(100dvh-67px)] overflow-y-auto overscroll-contain border-b border-slate-200 bg-white lg:hidden shadow-[0_24px_48px_-16px_rgba(9,12,20,0.22)]"
          >
            <nav
              aria-label="Navigation mobile et tablette"
              className="mx-auto flex max-w-7xl flex-col px-4 py-4 sm:px-6 sm:py-5"
            >
              <div className="flex items-center justify-between pb-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4A5060]">
                  Portail ALLIAGE
                </p>
                <span className="text-[11px] font-medium text-[#4A5060]">
                  {slogan}
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-px border border-slate-200 bg-slate-200">
                {navItems.map((item) => {
                  const active = isActive(item.path);
                  return (
                    <a
                      key={item.path}
                      href={item.path}
                      onClick={(e) => handleLink(e, item.path)}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex min-h-[48px] items-center justify-between gap-2 px-3.5 text-[13.5px] sm:text-[14px] transition-colors ${
                        active
                          ? 'bg-[#F0F5FB] font-semibold text-[#074FA9]'
                          : 'bg-white font-medium text-[#090C14] hover:bg-[#F7F8FA]'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <ArrowRight
                        className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                          active ? 'text-[#074FA9]' : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                      {active && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#074FA9]"
                        />
                      )}
                    </a>
                  );
                })}
              </div>

              <p className="pt-4 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4A5060]">
                Accès &amp; services
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-px border border-slate-200 bg-slate-200">
                <a
                  href="/espace-presse"
                  onClick={(e) => handleLink(e, '/espace-presse')}
                  aria-current={isActive('/espace-presse') ? 'page' : undefined}
                  className={`flex min-h-[46px] items-center justify-between gap-2 px-3.5 text-[13.5px] font-medium transition-colors ${
                    isActive('/espace-presse')
                      ? 'bg-[#F0F5FB] text-[#074FA9] font-semibold'
                      : 'bg-white text-[#090C14] hover:bg-[#F7F8FA]'
                  }`}
                >
                  <span className="truncate">{labels.nav.press}</span>
                  <ArrowRight
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive('/espace-presse') ? 'text-[#074FA9]' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenSearch();
                  }}
                  className="flex min-h-[46px] w-full items-center justify-between gap-2 bg-white px-3.5 text-left text-[13.5px] font-medium text-[#090C14] hover:bg-[#F7F8FA] transition-colors"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Search className="h-4 w-4 shrink-0 text-[#4A5060]" aria-hidden="true" />
                    <span className="truncate">{labels.search.triggerLabel}</span>
                  </span>
                  <kbd className="border border-slate-200 bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-[10px] text-[#4A5060]">
                    ⌘K
                  </kbd>
                </button>
                <a
                  href="/admin"
                  onClick={(e) => handleLink(e, '/admin')}
                  aria-current={isActive('/admin') ? 'page' : undefined}
                  className={`flex min-h-[46px] items-center justify-between gap-2 px-3.5 text-[13.5px] font-medium transition-colors ${
                    isActive('/admin')
                      ? 'bg-[#F0F5FB] text-[#074FA9] font-semibold'
                      : 'bg-white text-[#090C14] hover:bg-[#F7F8FA]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#4A5060]" aria-hidden="true" />
                    <span className="truncate">{labels.nav.adminMobile}</span>
                  </span>
                  <ArrowRight
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive('/admin') ? 'text-[#074FA9]' : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                </a>
              </div>

              {/* Mobile-only prominent CTA + contact row; Tablet keeps direct contact strip */}
              <div className="mt-4 space-y-3 sm:flex sm:items-center sm:justify-between sm:space-y-0 sm:border-t sm:border-slate-100 sm:pt-3.5">
                <a
                  href="/rejoindre"
                  onClick={(e) => handleLink(e, '/rejoindre')}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#074FA9] px-4 py-3 text-sm font-semibold text-white hover:bg-[#053B80] transition-colors sm:hidden"
                >
                  <span>{labels.nav.join}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <p className="hidden sm:block text-xs text-[#4A5060]">
                  Réseau franco-marocain indépendant · Rabat &amp; Paris
                </p>
                <a
                  href={`mailto:${contactEmail}`}
                  className="flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 py-2 sm:py-1 text-xs font-medium text-[#4A5060] hover:text-[#074FA9]"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{contactEmail}</span>
                </a>
              </div>
            </nav>

            <div className="grid h-[2px] w-full grid-cols-3" aria-hidden="true">
              <span className="bg-[#058F37]" />
              <span className="bg-[#E10407]" />
              <span className="bg-[#074FA9]" />
            </div>
          </div>
        </>
      )}
    </header>
  );
}
