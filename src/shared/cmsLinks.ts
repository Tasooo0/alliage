import type { PublicBootstrapData, UserRole } from './types';
import { type AdminModuleId, canAccessAdminModule } from './validation';

export const ADMIN_ROUTE_ALIASES = [
  '/admin',
  '/dashboard',
  '/espace-administratif',
  '/cms',
] as const;

const KNOWN_MODULES: ReadonlySet<AdminModuleId> = new Set([
  'overview',
  'pages',
  'articles',
  'categories',
  'authors',
  'members',
  'actions',
  'proposals',
  'events',
  'press',
  'applications',
  'subscribers',
  'media',
  'seo',
  'settings',
  'users',
]);

export function isAdminRoutePath(cleanPath: string): boolean {
  return ADMIN_ROUTE_ALIASES.includes(
    cleanPath as (typeof ADMIN_ROUTE_ALIASES)[number]
  );
}

export function buildAdminUrl(
  moduleId: AdminModuleId,
  itemId?: string
): string {
  const params = new URLSearchParams();
  if (moduleId !== 'overview' || itemId) {
    params.set('module', moduleId);
  }
  if (itemId) {
    params.set('id', itemId);
  }
  const qs = params.toString();
  return qs ? `/admin?${qs}` : '/admin';
}

export function parseAdminDeepLink(
  search: string,
  role: UserRole
): { moduleId: AdminModuleId; itemId?: string } {
  const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(cleanSearch);
  const rawModule = params.get('module') as AdminModuleId | null;
  const rawId = params.get('id')?.trim() || undefined;

  if (
    rawModule &&
    KNOWN_MODULES.has(rawModule) &&
    canAccessAdminModule(role, rawModule)
  ) {
    return {
      moduleId: rawModule,
      itemId: rawId,
    };
  }

  return { moduleId: 'overview' };
}

export interface AdminEditTarget {
  moduleId: AdminModuleId;
  itemId?: string;
  label: string;
}

const PATH_TO_PAGE_ID: Record<string, { pageId: string; label: string }> = {
  '/': { pageId: 'page-accueil', label: 'Modifier la page d’accueil' },
  '/a-propos': { pageId: 'page-apropos', label: 'Modifier « À propos »' },
  '/le-reseau': { pageId: 'page-reseau', label: 'Modifier la page « Le Réseau »' },
  '/nos-actions': {
    pageId: 'page-actions',
    label: 'Modifier la page « Nos Actions »',
  },
  '/actualites': {
    pageId: 'page-actualites',
    label: 'Modifier la page « Actualités »',
  },
  '/almanach': { pageId: 'page-almanach', label: 'Modifier la page « Almanach »' },
  '/evenements': {
    pageId: 'page-evenements',
    label: 'Modifier la page « Événements »',
  },
  '/espace-presse': {
    pageId: 'page-presse',
    label: 'Modifier la page « Espace presse »',
  },
  '/rejoindre': {
    pageId: 'page-rejoindre',
    label: 'Modifier « Rejoindre ALLIAGE »',
  },
  '/contact': { pageId: 'page-contact', label: 'Modifier « Contact »' },
  '/mentions-legales': {
    pageId: 'page-mentions',
    label: 'Modifier les mentions légales',
  },
  '/politique-de-confidentialite': {
    pageId: 'page-confidentialite',
    label: 'Modifier la politique de confidentialité',
  },
  '/politique-de-cookies': {
    pageId: 'page-cookies',
    label: 'Modifier la politique de cookies',
  },
};

export function resolvePageEditorForPublicPath(
  cleanPath: string,
  data: PublicBootstrapData
): AdminEditTarget | null {
  const entry = PATH_TO_PAGE_ID[cleanPath];
  if (!entry) return null;
  const page =
    data.pages.find((p) => p.id === entry.pageId || p.slug === cleanPath) ||
    null;
  if (!page) return null;
  return {
    moduleId: 'pages',
    itemId: page.id,
    label: entry.label,
  };
}

export function resolveAdminTargetForPublicPath(
  cleanPath: string,
  _search: string,
  data: PublicBootstrapData
): AdminEditTarget {
  if (cleanPath.startsWith('/actualites/')) {
    const slug = cleanPath.slice('/actualites/'.length);
    const art = data.articles.find((a) => a.slug === slug);
    if (art) {
      return {
        moduleId: 'articles',
        itemId: art.id,
        label: 'Modifier cet article',
      };
    }
    return { moduleId: 'articles', label: 'Gérer les actualités' };
  }

  if (cleanPath.startsWith('/le-reseau/')) {
    const slug = cleanPath.slice('/le-reseau/'.length);
    const mem = data.members.find((m) => m.slug === slug);
    if (mem) {
      return {
        moduleId: 'members',
        itemId: mem.id,
        label: 'Modifier cette fiche membre',
      };
    }
    return { moduleId: 'members', label: 'Gérer le réseau' };
  }

  if (cleanPath.startsWith('/nos-actions/')) {
    const slug = cleanPath.slice('/nos-actions/'.length);
    const act = data.actions.find((a) => a.slug === slug);
    if (act) {
      return {
        moduleId: 'actions',
        itemId: act.id,
        label: 'Modifier cette action',
      };
    }
    return { moduleId: 'actions', label: 'Gérer les actions' };
  }

  if (cleanPath.startsWith('/almanach/')) {
    const slug = cleanPath.slice('/almanach/'.length);
    const prop = data.publishedProposals.find((p) => p.slug === slug);
    if (prop) {
      return {
        moduleId: 'proposals',
        itemId: prop.id,
        label: 'Modifier cette proposition',
      };
    }
    return { moduleId: 'proposals', label: 'Gérer L’Almanach' };
  }

  if (cleanPath.startsWith('/evenements/')) {
    const slug = cleanPath.slice('/evenements/'.length);
    const ev = data.events.find((e) => e.slug === slug);
    if (ev) {
      return {
        moduleId: 'events',
        itemId: ev.id,
        label: 'Modifier cet événement',
      };
    }
    return { moduleId: 'events', label: 'Gérer les événements' };
  }

  if (cleanPath === '/actualites') {
    return { moduleId: 'articles', label: 'Gérer les publications' };
  }
  if (cleanPath === '/le-reseau') {
    return { moduleId: 'members', label: 'Gérer les membres' };
  }
  if (cleanPath === '/nos-actions') {
    return { moduleId: 'actions', label: 'Gérer les actions' };
  }
  if (cleanPath === '/almanach') {
    return { moduleId: 'proposals', label: 'Gérer L’Almanach' };
  }
  if (cleanPath === '/evenements') {
    return { moduleId: 'events', label: 'Gérer les événements' };
  }
  if (cleanPath === '/espace-presse') {
    return { moduleId: 'press', label: 'Gérer l’espace presse' };
  }

  const pageTarget = resolvePageEditorForPublicPath(cleanPath, data);
  if (pageTarget) return pageTarget;

  return { moduleId: 'overview', label: 'Espace administratif & CMS' };
}
