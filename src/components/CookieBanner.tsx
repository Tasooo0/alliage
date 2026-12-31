import { useState } from 'react';

export interface CookieConsentState {
  decided: boolean;
  essential: true;
  analytics: boolean;
  updatedAt?: string;
}

const STORAGE_KEY = 'alliage_cookie_consent_v1';

export function loadCookieConsent(): CookieConsentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CookieConsentState;
      return {
        decided: Boolean(parsed.decided),
        essential: true,
        analytics: Boolean(parsed.analytics),
        updatedAt: parsed.updatedAt,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return { decided: false, essential: true, analytics: false };
}

export function saveCookieConsent(consent: CookieConsentState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // Ignore storage write errors
  }
}

interface CookieBannerProps {
  consent: CookieConsentState;
  forceOpen: boolean;
  onSave: (next: CookieConsentState) => void;
  onCloseForceOpen: () => void;
  onNavigatePrivacy: () => void;
}

export function CookieBanner({
  consent,
  forceOpen,
  onSave,
  onCloseForceOpen,
  onNavigatePrivacy,
}: CookieBannerProps) {
  const [customize, setCustomize] = useState(false);
  const [analytics, setAnalytics] = useState(consent.analytics);

  if (consent.decided && !forceOpen) return null;

  const commit = (allowAnalytics: boolean) => {
    const next: CookieConsentState = {
      decided: true,
      essential: true,
      analytics: allowAnalytics,
      updatedAt: new Date().toISOString(),
    };
    saveCookieConsent(next);
    onSave(next);
    setCustomize(false);
    onCloseForceOpen();
  };

  return (
    <aside
      aria-label="Gestion du consentement aux cookies"
      className="fixed bottom-0 inset-x-0 z-50 border-t border-slate-200 bg-white/98 px-3 py-1 shadow-sm backdrop-blur-sm sm:px-6 sm:py-2.5 pb-safe"
    >
      <div className="mx-auto max-w-7xl">
        {!customize ? (
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <p className="truncate sm:whitespace-normal text-[11px] leading-tight text-[#4A5060] sm:text-xs sm:leading-relaxed max-w-3xl">
              Traceurs essentiels (RGPD &amp; Loi 09-08).{' '}
              <a
                href="/politique-de-cookies"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePrivacy();
                }}
                className="underline decoration-slate-300 underline-offset-2 text-[#090C14] hover:text-[#074FA9]"
              >
                En savoir plus
              </a>
              .
            </p>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCustomize(true)}
                className="min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none border border-slate-300 px-2.5 py-1 text-xs leading-none sm:px-3 sm:py-1.5 font-medium text-[#090C14] hover:bg-slate-50 whitespace-nowrap"
              >
                Personnaliser
              </button>
              <button
                type="button"
                onClick={() => commit(false)}
                className="min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none border border-slate-300 px-2.5 py-1 text-xs leading-none sm:px-3 sm:py-1.5 font-medium text-[#090C14] hover:bg-slate-50 whitespace-nowrap"
              >
                Refuser
              </button>
              <button
                type="button"
                onClick={() => commit(true)}
                className="min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-none bg-[#074FA9] px-3 py-1 text-xs leading-none sm:px-3.5 sm:py-1.5 font-medium text-white hover:bg-[#053B80] whitespace-nowrap"
              >
                Tout accepter
              </button>
            </div>
          </div>
        ) : (
          <div className="max-h-[calc(100dvh-64px)] overflow-y-auto space-y-3 py-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif text-sm font-semibold text-[#090C14]">
                Préférences de confidentialité et cookies
              </h2>
              <button
                type="button"
                onClick={() => setCustomize(false)}
                className="inline-flex min-h-[44px] sm:min-h-[34px] items-center px-2 text-xs font-medium text-[#4A5060] hover:text-[#090C14]"
              >
                Retour
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2 font-medium text-[#090C14]">
                  <span>Cookies strictement nécessaires</span>
                  <span className="text-[#04762D] shrink-0">Toujours actifs</span>
                </div>
                <p className="mt-1 text-[#4A5060]">
                  Sécurité, session d’administration et mémorisation de vos
                  choix de consentement.
                </p>
              </div>
              <label className="flex cursor-pointer items-start justify-between gap-3 border border-slate-200 p-3">
                <div>
                  <span className="font-medium text-[#090C14]">
                    Mesure d’audience anonymisée
                  </span>
                  <p className="mt-1 text-[#4A5060]">
                    Statistiques agrégées de fréquentation éditoriale, jamais
                    activées avant votre consentement.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="mt-0.5 h-5 w-5 sm:h-4 sm:w-4 shrink-0 accent-[#074FA9]"
                />
              </label>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => commit(false)}
                className="min-h-[44px] sm:min-h-[38px] border border-slate-300 px-3 py-2 text-xs font-medium text-[#090C14] hover:bg-slate-50"
              >
                Enregistrer sans mesure
              </button>
              <button
                type="button"
                onClick={() => commit(analytics)}
                className="min-h-[44px] sm:min-h-[38px] bg-[#074FA9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#053B80]"
              >
                Enregistrer mes choix
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
