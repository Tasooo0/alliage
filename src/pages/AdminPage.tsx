import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Plus,
  Search,
  Settings,
  Shield,
  Tag,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AlliageLogo } from '../components/AlliageLogo';
import { SeoHead } from '../components/SeoHead';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminPrimaryModules } from '../components/admin/AdminPrimaryModules';
import { AdminSecondaryModules } from '../components/admin/AdminSecondaryModules';
import { apiGet, apiPost, setAdminToken } from '../lib/api';
import { searchAdminEntities } from '../shared/adminMetrics';
import { buildAdminUrl, parseAdminDeepLink } from '../shared/cmsLinks';
import type {
  ActionInitiative,
  AdminUser,
  AlliageEvent,
  AlmanachProposal,
  Article,
  Author,
  CategoryItem,
  ContactMessage,
  DomainItem,
  MediaAsset,
  Member,
  MembershipApplication,
  NewsletterSubscriber,
  PageContent,
  PressRelease,
  SeoSettings,
  SiteSettings,
  TimelineMilestone,
} from '../shared/types';
import { canAccessAdminModule, type AdminModuleId } from '../shared/validation';

interface AdminStatePayload {
  user: AdminUser;
  siteSettings: SiteSettings | null;
  seoSettings: SeoSettings | null;
  pages: PageContent[];
  timeline: TimelineMilestone[];
  domains: DomainItem[];
  categories: CategoryItem[];
  authors: Author[];
  articles: Article[];
  members: Member[];
  actions: ActionInitiative[];
  proposals: AlmanachProposal[];
  events: AlliageEvent[];
  pressReleases: PressRelease[];
  applications: MembershipApplication[];
  contacts: ContactMessage[];
  subscribers: NewsletterSubscriber[];
  media: MediaAsset[];
  users: AdminUser[];
}

interface AdminPageProps {
  initialSearch?: string;
  onDataChanged: () => Promise<void>;
  onSessionChanged?: () => Promise<void>;
  onNavigate: (to: string) => void;
}

const MODULE_GROUPS: {
  heading: string;
  items: {
    id: AdminModuleId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}[] = [
  {
    heading: 'Pilotage',
    items: [{ id: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard }],
  },
  {
    heading: 'Éditorial & Contenus',
    items: [
      { id: 'pages', label: 'Pages, Domaines & Repères', icon: Layers },
      { id: 'articles', label: 'Articles', icon: FileText },
      { id: 'categories', label: 'Catégories', icon: Tag },
      { id: 'authors', label: 'Auteurs', icon: UserCheck },
      { id: 'media', label: 'Médiathèque', icon: ImageIcon },
    ],
  },
  {
    heading: 'Réseau & Vie citoyenne',
    items: [
      { id: 'members', label: 'Membres du réseau', icon: Users },
      { id: 'actions', label: 'Actions & projets', icon: FolderOpen },
      { id: 'proposals', label: 'Propositions Almanach', icon: Lightbulb },
      { id: 'events', label: 'Événements', icon: Calendar },
      { id: 'press', label: 'Communiqués presse', icon: Newspaper },
      { id: 'applications', label: 'Candidatures & Messages', icon: Mail },
      { id: 'subscribers', label: 'Abonnés newsletter', icon: CheckCircle2 },
    ],
  },
  {
    heading: 'Système & Gouvernance',
    items: [
      { id: 'seo', label: 'Paramètres SEO', icon: Globe },
      { id: 'settings', label: 'Paramètres du site', icon: Settings },
      { id: 'users', label: 'Utilisateurs & Rôles', icon: Shield },
    ],
  },
];

export function AdminPage({
  initialSearch = '',
  onDataChanged,
  onSessionChanged,
  onNavigate,
}: AdminPageProps) {
  const [adminState, setAdminState] = useState<AdminStatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [focusItemId, setFocusItemId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Global Command Search
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Shared editing state (supports Quick Create from top bar)
  const [editingArticle, setEditingArticle] = useState<Partial<Article> | null>(
    null
  );

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const session = await apiGet<{ user: AdminUser | null }>(
        '/api/auth/session'
      );
      if (!session.user) {
        setAdminToken(null);
        setAdminState(null);
        return;
      }
      const state = await apiGet<AdminStatePayload>('/api/admin/state');
      setAdminState(state);
    } catch {
      setAdminToken(null);
      setAdminState(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const userRole = adminState?.user.role ?? null;

  useEffect(() => {
    if (!userRole) return;
    const query = window.location.search || initialSearch;
    const parsed = parseAdminDeepLink(query, userRole);
    setActiveModule(parsed.moduleId);
    setFocusItemId(parsed.itemId ?? null);
  }, [userRole, initialSearch]);

  const clearFocusItem = useCallback(() => {
    setFocusItemId(null);
  }, []);

  const notify = (text: string, isError = false) => {
    setFeedback({ text, isError });
    setTimeout(() => setFeedback(null), 3500);
  };

  const [authenticating, setAuthenticating] = useState(false);

  const authenticateUser = async (email: string, password: string) => {
    setLoginError(null);
    setAuthenticating(true);
    try {
      const res = await apiPost<{ user: AdminUser; token?: string }>(
        '/api/auth/login',
        { email, password }
      );
      if (res.token) {
        setAdminToken(res.token);
      }
      await onSessionChanged?.();
      await loadAdmin();
    } catch (err: unknown) {
      setLoginError(
        typeof err === 'object' && err && 'error' in err
          ? String((err as { error: string }).error)
          : 'Connexion refusée.'
      );
    } finally {
      setAuthenticating(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await authenticateUser(loginEmail, loginPassword);
  };

  const handleLogout = async () => {
    setAdminToken(null);
    await apiPost('/api/auth/logout', {}).catch(() => {});
    setAdminState(null);
    await onSessionChanged?.();
  };

  const selectModule = (mod: AdminModuleId, nextItemId?: string | null) => {
    setActiveModule(mod);
    setFocusItemId(nextItemId ?? null);
    setSidebarOpen(false);
    setGlobalQuery('');
    setSearchFocused(false);
    const nextUrl = buildAdminUrl(mod, nextItemId ?? undefined);
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 text-sm text-[#4A5060]">
        Chargement de l’espace d’administration...
      </div>
    );
  }

  if (!adminState) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#F7F8FA]">
        <SeoHead
          title="Espace administratif & CMS — ALLIAGE"
          description="Espace sécurisé de gestion éditoriale et administrative du réseau ALLIAGE."
          canonicalPath="/admin"
        />
        <div className="grid h-[3px] w-full grid-cols-3" aria-hidden="true">
          <span className="bg-[#058F37]" />
          <span className="bg-[#E10407]" />
          <span className="bg-[#074FA9]" />
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8 sm:py-12">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mb-4 inline-flex min-h-[44px] sm:min-h-0 w-fit items-center gap-1.5 text-xs font-medium text-[#4A5060] hover:text-[#090C14]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Retour au site public</span>
          </button>

          <div className="border border-slate-200 bg-white p-4 sm:p-8">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
              <AlliageLogo layout="inline" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#074FA9]">
                CMS
              </span>
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#074FA9]">
              Espace administratif &amp; CMS
            </p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-[#090C14]">
              Connexion au tableau de bord
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#4A5060]">
              Accès réservé aux administrateurs, éditeurs et contributeurs
              habilités d’ALLIAGE.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-medium text-[#090C14]"
                >
                  Adresse e-mail
                </label>
                <input
                  id="admin-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  required
                  className="mt-1 min-h-[44px] w-full border border-slate-300 px-3 py-2 text-base sm:text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-[#090C14]"
                >
                  Mot de passe
                </label>
                <input
                  id="admin-password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  className="mt-1 min-h-[44px] w-full border border-slate-300 px-3 py-2 text-base sm:text-sm"
                />
              </div>

              {loginError && (
                <p role="alert" className="text-xs font-medium text-[#C40406]">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={authenticating}
                className="min-h-[44px] w-full bg-[#074FA9] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#053B80] disabled:opacity-60"
              >
                {authenticating ? 'Connexion en cours...' : 'Se connecter'}
              </button>
            </form>

            {/* Role demonstration 1-click direct access */}
            <div className="mt-8 border-t border-slate-200 pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                Accès direct par rôle (1 clic)
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  {
                    label: 'Super administrateur',
                    email: 'superadmin@alliage.net',
                    desc: 'Accès total (16 modules)',
                  },
                  {
                    label: 'Administrateur',
                    email: 'admin@alliage.net',
                    desc: 'Gestion complète du portail',
                  },
                  {
                    label: 'Éditeur',
                    email: 'editeur@alliage.net',
                    desc: 'Articles, actions & agenda',
                  },
                  {
                    label: 'Contributeur',
                    email: 'contributeur@alliage.net',
                    desc: 'Brouillons & médiathèque',
                  },
                ].map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    disabled={authenticating}
                    onClick={() => {
                      setLoginEmail(demo.email);
                      setLoginPassword('Alliage2026!');
                      authenticateUser(demo.email, 'Alliage2026!');
                    }}
                    className="min-h-[44px] border border-slate-200 px-3 py-2.5 text-left hover:border-[#074FA9] hover:bg-[#F7F8FA] transition-colors disabled:opacity-60"
                  >
                    <span className="block text-xs font-semibold text-[#090C14]">
                      {demo.label} →
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] text-[#4A5060]">
                      {demo.email}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#074FA9]">
                      {demo.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer className="py-4 text-center text-[11px] text-[#4A5060]">
          ALLIAGE — Deux Nations. Une Ambition.
        </footer>
      </div>
    );
  }

  const role = adminState.user.role;
  const allFlatModules = MODULE_GROUPS.flatMap((g) => g.items);

  const pendingProposalsCount = adminState.proposals.filter(
    (p) => p.status === 'Reçue' || p.status === "En cours d'examen"
  ).length;
  const pendingInboxCount =
    adminState.contacts.filter((c) => !c.read).length +
    adminState.applications.filter(
      (a) => a.status === 'Reçue' || a.status === "En cours d'examen"
    ).length;

  const getModuleBadge = (modId: AdminModuleId): number => {
    if (modId === 'proposals') return pendingProposalsCount;
    if (modId === 'applications') return pendingInboxCount;
    return 0;
  };

  const globalResults = searchAdminEntities(globalQuery, {
    role,
    domains: adminState.domains,
    articles: adminState.articles,
    proposals: adminState.proposals,
    members: adminState.members,
    actions: adminState.actions,
    events: adminState.events,
    pressReleases: adminState.pressReleases,
    applications: adminState.applications,
    contacts: adminState.contacts,
    subscribers: adminState.subscribers,
    media: adminState.media,
    categories: adminState.categories,
    authors: adminState.authors,
    users: adminState.users,
  });

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-white">
      <div className="grid h-[3px] w-full shrink-0 grid-cols-3" aria-hidden="true">
        <span className="bg-[#058F37]" />
        <span className="bg-[#E10407]" />
        <span className="bg-[#074FA9]" />
      </div>

      <div className="flex h-14 sm:h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4 sm:px-5">
        <button
          type="button"
          onClick={() => selectModule('overview')}
          className="text-left focus-visible:outline-2 focus-visible:outline-[#074FA9]"
        >
          <AlliageLogo />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Fermer le menu"
          className="inline-flex h-11 w-11 items-center justify-center border border-slate-200 text-[#090C14] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav
        aria-label="Modules d’administration"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {MODULE_GROUPS.map((group) => {
          const visibleItems = group.items.filter((m) =>
            canAccessAdminModule(role, m.id)
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.heading}>
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#4A5060]">
                {group.heading}
              </p>
              <div className="mt-1.5 space-y-0.5">
                {visibleItems.map((mod) => {
                  const Icon = mod.icon;
                  const active = activeModule === mod.id;
                  const badge = getModuleBadge(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => selectModule(mod.id)}
                      className={`flex min-h-[44px] lg:min-h-[36px] w-full items-center justify-between gap-2 px-2.5 py-2.5 lg:py-2 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#074FA9] text-white'
                          : 'text-[#090C14] hover:bg-[#F7F8FA]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{mod.label}</span>
                      </span>
                      {badge > 0 && (
                        <span
                          className={`shrink-0 px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            active
                              ? 'bg-white text-[#074FA9]'
                              : 'bg-[#EFF2F6] text-[#C40406]'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-slate-200 bg-[#F7F8FA] p-4 space-y-2.5">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[#090C14]">
            {adminState.user.name}
          </p>
          <p className="truncate text-[11px] font-medium text-[#074FA9]">
            {adminState.user.role}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex min-h-[44px] lg:min-h-[34px] flex-1 items-center justify-center gap-1 border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#090C14] hover:bg-slate-50"
          >
            <span>Site</span>
            <ExternalLink className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] lg:min-h-[34px] flex-1 items-center justify-center gap-1 border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#C40406] hover:bg-slate-50"
          >
            <LogOut className="h-3 w-3" />
            <span>Quitter</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8FA] text-[#090C14]">
      <SeoHead
        title="Tableau de bord CMS — ALLIAGE"
        description="Administration centrale des contenus et workflows d’ALLIAGE."
        canonicalPath="/admin"
      />

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block lg:w-[264px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-slate-200">
        {renderSidebarContent()}
      </aside>

      {/* Mobile & Tablet Slide-Over Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#090C14]/40"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 h-full w-[280px] max-w-[85vw] border-r border-slate-200 bg-white shadow-xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Admin Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Ouvrir le menu d’administration"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-slate-200 text-[#090C14] hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] text-[#4A5060] truncate">
                  <span className="hidden sm:inline">Espace administratif &amp; CMS · </span>
                  <span className="font-semibold text-[#090C14]">
                    {allFlatModules.find((m) => m.id === activeModule)?.label}
                  </span>
                </p>
              </div>
            </div>

            {/* Global CMS Command Search (Desktop) */}
            <div className="relative hidden md:block w-full max-w-sm">
              <div className="flex min-h-[36px] items-center border border-slate-300 bg-[#F7F8FA] px-3 py-1.5 focus-within:border-[#074FA9] focus-within:bg-white">
                <Search
                  className="h-3.5 w-3.5 shrink-0 text-[#4A5060]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Recherche globale dans le CMS"
                  placeholder="Rechercher dans tout le CMS..."
                  value={globalQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  className="ml-2 w-full bg-transparent text-xs text-[#090C14] placeholder:text-[#4A5060] focus:outline-none"
                />
              </div>

              {searchFocused && globalQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-80 overflow-y-auto border border-slate-200 bg-white shadow-lg">
                  {globalResults.length === 0 ? (
                    <p className="px-3 py-3 text-xs text-[#4A5060]">
                      Aucun résultat pour « {globalQuery} ».
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {globalResults.map((res) => (
                        <li key={res.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectModule(res.moduleId, res.itemId);
                            }}
                            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-[#F7F8FA]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#090C14]">
                                {res.title}
                              </p>
                              <p className="truncate text-[11px] text-[#4A5060]">
                                {res.subtitle}
                              </p>
                            </div>
                            <span className="shrink-0 border border-slate-200 bg-[#F7F8FA] px-1.5 py-0.5 text-[10px] font-medium text-[#074FA9]">
                              {res.kind}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {feedback && (
                <span
                  role="status"
                  className={`hidden sm:inline text-xs font-medium ${
                    feedback.isError ? 'text-[#C40406]' : 'text-[#04762D]'
                  }`}
                >
                  {feedback.text}
                </span>
              )}
              {canAccessAdminModule(role, 'articles') && (
                <button
                  type="button"
                  onClick={() => {
                    selectModule('articles');
                    setEditingArticle({
                      title: '',
                      subtitle: '',
                      slug: '',
                      category: adminState.categories[0]?.name || 'Actualité',
                      excerpt: '',
                      content: '# Contexte et enjeux\n\nRédigez votre article ici.',
                      authorId: adminState.authors[0]?.id || 'auth-1',
                      status: 'draft',
                      publishedAt: new Date().toISOString(),
                      imageUrl:
                        adminState.media[0]?.url ||
                        '/src/assets/images/hero_paris_rabat_bridge_1794663501715.jpg',
                      imageAlt: '',
                      imageCaption: '',
                      location: '',
                      tags: [],
                      sources: [],
                      seoTitle: '',
                      seoDescription: '',
                      canonicalUrl: '',
                      featured: false,
                    });
                  }}
                  aria-label="Nouvel article"
                  className="inline-flex min-h-[44px] sm:min-h-[38px] min-w-[44px] sm:min-w-0 items-center justify-center gap-1.5 bg-[#074FA9] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-white hover:bg-[#053B80]"
                >
                  <Plus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Nouvel article</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('/')}
                aria-label="Voir le site public"
                className="inline-flex min-h-[44px] sm:min-h-[38px] min-w-[44px] sm:min-w-0 items-center justify-center gap-1.5 border border-slate-300 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
              >
                <span className="hidden sm:inline">Voir le site</span>
                <ExternalLink className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Déconnexion"
                className="inline-flex min-h-[44px] sm:min-h-[38px] min-w-[44px] sm:min-w-0 items-center justify-center gap-1.5 border border-slate-300 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                <span className="hidden xl:inline">Déconnexion</span>
              </button>
            </div>
          </div>

          {/* Mobile & Tablet Global CMS Search */}
          <div className="relative border-t border-slate-100 bg-[#F7F8FA] px-3 sm:px-4 py-1.5 md:hidden">
            <div className="flex min-h-[38px] items-center border border-slate-300 bg-white px-3 py-1 focus-within:border-[#074FA9]">
              <Search
                className="h-3.5 w-3.5 shrink-0 text-[#4A5060]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Recherche globale dans le CMS (mobile)"
                placeholder="Rechercher dans tout le CMS..."
                value={globalQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setGlobalQuery(e.target.value)}
                className="ml-2 w-full bg-transparent text-base sm:text-xs text-[#090C14] placeholder:text-[#4A5060] focus:outline-none"
              />
            </div>

            {searchFocused && globalQuery.trim().length >= 2 && (
              <div className="absolute left-4 right-4 top-full z-40 mt-1 max-h-72 overflow-y-auto border border-slate-200 bg-white shadow-lg">
                {globalResults.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-[#4A5060]">
                    Aucun résultat pour « {globalQuery} ».
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {globalResults.map((res) => (
                      <li key={res.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectModule(res.moduleId, res.itemId);
                          }}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-[#F7F8FA]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#090C14]">
                              {res.title}
                            </p>
                            <p className="truncate text-[11px] text-[#4A5060]">
                              {res.subtitle}
                            </p>
                          </div>
                          <span className="shrink-0 border border-slate-200 bg-[#F7F8FA] px-1.5 py-0.5 text-[10px] font-medium text-[#074FA9]">
                            {res.kind}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {feedback && (
            <div
              role="status"
              className={`border-t border-slate-100 px-4 py-1.5 text-xs font-medium sm:hidden ${
                feedback.isError
                  ? 'bg-red-50 text-[#C40406]'
                  : 'bg-emerald-50 text-[#04762D]'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </header>

        {/* Main Workspace Canvas */}
        <main className="mx-auto w-full max-w-6xl flex-1 p-3 sm:p-6 lg:p-8">
          <div className="border border-slate-200 bg-white p-4 sm:p-8">
            {activeModule === 'overview' && (
              <AdminOverview
                role={role}
                domains={adminState.domains}
                articles={adminState.articles}
                proposals={adminState.proposals}
                members={adminState.members}
                actions={adminState.actions}
                events={adminState.events}
                pressReleases={adminState.pressReleases}
                applications={adminState.applications}
                contacts={adminState.contacts}
                subscribers={adminState.subscribers}
                media={adminState.media}
                categories={adminState.categories}
                authors={adminState.authors}
                users={adminState.users}
                onSelectModule={selectModule}
                onNavigate={onNavigate}
              />
            )}

            <AdminPrimaryModules
              activeModule={activeModule}
              focusItemId={focusItemId}
              onClearFocusItem={clearFocusItem}
              role={role}
              adminState={adminState}
              setAdminState={(updater) =>
                setAdminState((prev) =>
                  prev ? { ...prev, ...updater(prev) } : prev
                )
              }
              editingArticle={editingArticle}
              setEditingArticle={setEditingArticle}
              loadAdmin={loadAdmin}
              onDataChanged={onDataChanged}
              onNavigate={onNavigate}
              notify={notify}
            />

            <AdminSecondaryModules
              activeModule={activeModule}
              focusItemId={focusItemId}
              onClearFocusItem={clearFocusItem}
              role={role}
              adminState={adminState}
              setAdminState={(updater) =>
                setAdminState((prev) =>
                  prev ? { ...prev, ...updater(prev) } : prev
                )
              }
              loadAdmin={loadAdmin}
              onDataChanged={onDataChanged}
              onNavigate={onNavigate}
              notify={notify}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
