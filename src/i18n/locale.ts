export type SupportedLocale = 'fr';

export interface LocaleConfig {
  code: SupportedLocale;
  dir: 'ltr';
  label: string;
  ogLocale: string;
}

export const LOCALES: Record<SupportedLocale, LocaleConfig> = {
  fr: { code: 'fr', dir: 'ltr', label: 'Français', ogLocale: 'fr_FR' },
};

const LOCALE_STORAGE_KEY = 'alliage_ui_locale';

export function getStoredLocale(): SupportedLocale | null {
  try {
    window.localStorage.removeItem(LOCALE_STORAGE_KEY);
  } catch {
    // Ignore storage restriction
  }
  return 'fr';
}

export function setStoredLocale(_locale: SupportedLocale): void {
  try {
    window.localStorage.removeItem(LOCALE_STORAGE_KEY);
  } catch {
    // Ignore storage restriction
  }
}

export function applyDocumentLocale(_locale: SupportedLocale = 'fr') {
  document.documentElement.lang = 'fr';
  document.documentElement.dir = 'ltr';
}

export function formatFrenchDate(isoOrString: string): string {
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoOrString.trim());
  const d = dateOnlyMatch
    ? new Date(
        Number(dateOnlyMatch[1]),
        Number(dateOnlyMatch[2]) - 1,
        Number(dateOnlyMatch[3])
      )
    : new Date(isoOrString);
  if (Number.isNaN(d.getTime())) return isoOrString;
  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export interface UiLabels {
  skipToContent: string;
  nav: {
    home: string;
    about: string;
    network: string;
    actions: string;
    news: string;
    almanach: string;
    events: string;
    contact: string;
    press: string;
    join: string;
    dashboard: string;
    adminMobile: string;
  };
  search: {
    triggerLabel: string;
    placeholder: string;
    emptyPrompt: string;
    noResults: string;
    resultsCount: (n: number) => string;
    close: string;
    quickAccess: string;
  };
  footer: {
    navigation: string;
    contactGovernance: string;
    searchSite: string;
    legal: string;
    privacy: string;
    cookies: string;
    manageConsent: string;
  };
}

export function getUiLabels(_locale: SupportedLocale = 'fr'): UiLabels {
  return {
    skipToContent: 'Aller au contenu principal',
    nav: {
      home: 'Accueil',
      about: 'À propos',
      network: 'Le Réseau',
      actions: 'Nos Actions',
      news: 'Actualités',
      almanach: 'Almanach',
      events: 'Événements',
      contact: 'Contact',
      press: 'Espace presse',
      join: 'Rejoindre ALLIAGE',
      dashboard: 'Espace admin',
      adminMobile: 'Espace administratif & CMS',
    },
    search: {
      triggerLabel: 'Rechercher',
      placeholder:
        'Rechercher dans les publications, actions, membres, Almanach, événements...',
      emptyPrompt:
        'Saisissez au moins deux caractères pour explorer l’ensemble du portail ALLIAGE.',
      noResults: 'Aucun contenu ne correspond à cette recherche.',
      resultsCount: (n: number) =>
        `${n} résultat${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}`,
      close: 'Fermer',
      quickAccess: 'Accès directs',
    },
    footer: {
      navigation: 'Navigation',
      contactGovernance: 'Contact & Gouvernance',
      searchSite: 'Rechercher sur le site',
      legal: 'Mentions légales',
      privacy: 'Confidentialité (RGPD & Loi 09-08)',
      cookies: 'Cookies',
      manageConsent: 'Gérer mes consentements',
    },
  };
}
