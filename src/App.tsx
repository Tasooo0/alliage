import { useCallback, useEffect, useState } from 'react';
import { AlliageLogo } from './components/AlliageLogo';
import { CmsContextBar } from './components/CmsContextBar';
import {
  CookieBanner,
  loadCookieConsent,
  type CookieConsentState,
} from './components/CookieBanner';
import { Footer } from './components/Footer';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import {
  applyDocumentLocale,
  getStoredLocale,
  getUiLabels,
  type SupportedLocale,
} from './i18n/locale';
import { apiGet, fetchBootstrapData, setAdminToken } from './lib/api';
import { scrollToHashElement, useRouter } from './lib/router';
import { AboutPage } from './pages/AboutPage';
import { ActionsPage } from './pages/ActionsPage';
import { AdminPage } from './pages/AdminPage';
import { AlmanachPage } from './pages/AlmanachPage';
import { ContactPage } from './pages/ContactPage';
import { EventsPage } from './pages/EventsPage';
import { HomePage } from './pages/HomePage';
import { JoinPage } from './pages/JoinPage';
import { LegalPage } from './pages/LegalPage';
import { NetworkPage } from './pages/NetworkPage';
import { NewsPage } from './pages/NewsPage';
import { PressPage } from './pages/PressPage';
import { isAdminRoutePath } from './shared/cmsLinks';
import { extractCleanPath, extractQueryParam } from './shared/search';
import type { AdminUser, PublicBootstrapData } from './shared/types';
import { isValidRedirectRule } from './shared/validation';

export default function App() {
  const { pathname, search, navigate } = useRouter();
  const [data, setData] = useState<PublicBootstrapData | null>(null);
  const [sessionUser, setSessionUser] = useState<AdminUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentState>(() =>
    loadCookieConsent()
  );
  const [cookieModalOpen, setCookieModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const locale: SupportedLocale = 'fr';

  const loadData = useCallback(async () => {
    try {
      const payload = await fetchBootstrapData();
      setData(payload);
      getStoredLocale();
      applyDocumentLocale('fr');
      setError(null);
    } catch {
      setError('Impossible de charger les contenus du site ALLIAGE.');
    }
  }, []);

  const loadSession = useCallback(async () => {
    try {
      const sess = await apiGet<{ user: AdminUser | null }>('/api/auth/session');
      if (!sess.user) {
        setAdminToken(null);
      }
      setSessionUser(sess.user ?? null);
    } catch {
      setAdminToken(null);
      setSessionUser(null);
    }
  }, []);

  useEffect(() => {
    loadData();
    loadSession();
  }, [loadData, loadSession]);

  // Global keyboard shortcut: Cmd+K / Ctrl+K opens site-wide search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Honor internal SEO redirects client-side when navigating internally
  useEffect(() => {
    if (!data) return;
    const clean = extractCleanPath(pathname);
    const redir = data.seoSettings.redirects.find((r) => {
      const from = r.fromPath.trim();
      const normFrom = from.length > 1 ? from.replace(/\/+$/, '') : from;
      return normFrom === clean && isValidRedirectRule(r);
    });
    if (redir) {
      const target = redir.toPath.trim();
      if (target.startsWith('/') && !target.startsWith('//') && target !== clean) {
        navigate(target);
      }
    }
  }, [data, pathname, navigate]);

  // Scroll to initial URL hash once async bootstrap content renders
  useEffect(() => {
    if (!data || !window.location.hash) return;
    const timer = window.setTimeout(() => {
      scrollToHashElement(window.location.hash);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [data]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-center">
        <AlliageLogo />
        <p className="mt-4 text-sm text-[#4A5060]">{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="mt-6 min-h-[44px] bg-[#074FA9] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#053B80]"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4">
        <AlliageLogo layout="full" className="h-28 w-28 sm:h-32 sm:w-32 opacity-95" />
      </div>
    );
  }

  const cookieBannerOpen = !cookieConsent.decided || cookieModalOpen;
  const cleanPath = extractCleanPath(pathname);
  const uiLabels = getUiLabels(locale);

  const renderPage = () => {
    if (cleanPath === '/') {
      return <HomePage data={data} onNavigate={navigate} />;
    }
    if (cleanPath === '/a-propos') {
      return <AboutPage data={data} onNavigate={navigate} />;
    }
    if (cleanPath === '/le-reseau') {
      return <NetworkPage data={data} onNavigate={navigate} />;
    }
    if (cleanPath.startsWith('/le-reseau/')) {
      return (
        <NetworkPage
          data={data}
          memberSlug={cleanPath.slice('/le-reseau/'.length)}
          onNavigate={navigate}
        />
      );
    }
    if (cleanPath === '/nos-actions') {
      const domaine = extractQueryParam(search, 'domaine') || undefined;
      return (
        <ActionsPage
          data={data}
          initialDomain={domaine}
          onNavigate={navigate}
        />
      );
    }
    if (cleanPath.startsWith('/nos-actions/')) {
      return (
        <ActionsPage
          data={data}
          actionSlug={cleanPath.slice('/nos-actions/'.length)}
          hasBottomBanner={cookieBannerOpen}
          onNavigate={navigate}
        />
      );
    }
    if (cleanPath === '/actualites') {
      return (
        <NewsPage
          data={data}
          hasBottomBanner={cookieBannerOpen}
          onNavigate={navigate}
        />
      );
    }
    if (cleanPath.startsWith('/actualites/')) {
      return (
        <NewsPage
          data={data}
          articleSlug={cleanPath.slice('/actualites/'.length)}
          hasBottomBanner={cookieBannerOpen}
          onNavigate={navigate}
        />
      );
    }
    if (cleanPath === '/almanach') {
      return <AlmanachPage data={data} onNavigate={navigate} />;
    }
    if (cleanPath.startsWith('/almanach/')) {
      return (
        <AlmanachPage
          data={data}
          proposalSlug={cleanPath.slice('/almanach/'.length)}
          hasBottomBanner={cookieBannerOpen}
          onNavigate={navigate}
        />
      );
    }
    if (cleanPath === '/evenements') {
      return <EventsPage data={data} onNavigate={navigate} />;
    }
    if (cleanPath.startsWith('/evenements/')) {
      return (
        <EventsPage
          data={data}
          eventSlug={cleanPath.slice('/evenements/'.length)}
          hasBottomBanner={cookieBannerOpen}
          onNavigate={navigate}
        />
      );
    }
    if (cleanPath === '/espace-presse') {
      return <PressPage data={data} />;
    }
    if (cleanPath === '/rejoindre') {
      return <JoinPage data={data} onNavigate={navigate} />;
    }
    if (cleanPath === '/contact') {
      return <ContactPage data={data} onNavigate={navigate} />;
    }
    if (cleanPath === '/mentions-legales') {
      return (
        <LegalPage
          mode="mentions"
          data={data}
          onOpenCookieSettings={() => setCookieModalOpen(true)}
        />
      );
    }
    if (cleanPath === '/politique-de-confidentialite') {
      return (
        <LegalPage
          mode="privacy"
          data={data}
          onOpenCookieSettings={() => setCookieModalOpen(true)}
        />
      );
    }
    if (cleanPath === '/politique-de-cookies') {
      return (
        <LegalPage
          mode="cookies"
          data={data}
          onOpenCookieSettings={() => setCookieModalOpen(true)}
        />
      );
    }

    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#4A5060]">
          Page introuvable
        </p>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#090C14]">
          Cette adresse n’existe pas sur alliage.net
        </h1>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 min-h-[44px] bg-[#074FA9] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#053B80]"
        >
          Revenir à l’accueil
        </button>
      </div>
    );
  };

  const isAdminRoute = isAdminRoutePath(cleanPath);

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] text-[#090C14]">
        <AdminPage
          initialSearch={search}
          onDataChanged={loadData}
          onSessionChanged={loadSession}
          onNavigate={navigate}
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#090C14]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#074FA9] focus:px-4 focus:py-2.5 focus:text-xs focus:font-medium focus:text-white focus:shadow-lg"
      >
        {uiLabels.skipToContent}
      </a>
      <Header
        currentPath={cleanPath}
        locale={locale}
        slogan={data.siteSettings.slogan}
        contactEmail={data.siteSettings.contactEmail}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        onMobileOpenChange={setMobileMenuOpen}
      />
      <CmsContextBar
        user={sessionUser}
        cleanPath={cleanPath}
        search={search}
        data={data}
        onNavigate={navigate}
      />
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {renderPage()}
      </main>
      <Footer
        siteSettings={data.siteSettings}
        domains={data.domains}
        locale={locale}
        hasBottomBanner={cookieBannerOpen}
        onNavigate={navigate}
        onOpenCookieSettings={() => setCookieModalOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
      />
      {!cookieBannerOpen && !mobileMenuOpen && !searchOpen && (
        <MobileBottomNav
          currentPath={cleanPath}
          locale={locale}
          onNavigate={navigate}
        />
      )}
      <GlobalSearchModal
        open={searchOpen}
        data={data}
        locale={locale}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
      <CookieBanner
        consent={cookieConsent}
        forceOpen={cookieModalOpen}
        onSave={setCookieConsent}
        onCloseForceOpen={() => setCookieModalOpen(false)}
        onNavigatePrivacy={() => navigate('/politique-de-cookies')}
      />
    </div>
  );
}
