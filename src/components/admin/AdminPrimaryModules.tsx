import { ChevronDown, ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiDelete, apiPost, apiPut } from '../../lib/api';
import { normalizeSearchText } from '../../shared/search';
import type {
  ActionDomainId,
  ActionInitiative,
  Article,
  ArticleStatus,
  Author,
  CategoryItem,
  DomainItem,
  EditorialCategory,
  MediaAsset,
  Member,
  MemberCategory,
  PageContent,
  TimelineMilestone,
  UserRole,
} from '../../shared/types';
import {
  calculateReadingTime,
  canPublishContent,
  type AdminModuleId,
} from '../../shared/validation';
import { ArticleEditor } from './ArticleEditor';

export interface AdminPrimaryState {
  pages: PageContent[];
  timeline: TimelineMilestone[];
  domains: DomainItem[];
  categories: CategoryItem[];
  authors: Author[];
  articles: Article[];
  members: Member[];
  actions: ActionInitiative[];
  media: MediaAsset[];
}

interface AdminPrimaryModulesProps {
  activeModule: AdminModuleId;
  focusItemId?: string | null;
  onClearFocusItem?: () => void;
  role: UserRole;
  adminState: AdminPrimaryState;
  setAdminState: (updater: (prev: AdminPrimaryState) => AdminPrimaryState) => void;
  editingArticle: Partial<Article> | null;
  setEditingArticle: (art: Partial<Article> | null) => void;
  loadAdmin: () => Promise<void>;
  onDataChanged: () => Promise<void>;
  onNavigate: (to: string) => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function AdminPrimaryModules({
  activeModule,
  focusItemId,
  onClearFocusItem,
  role,
  adminState,
  setAdminState,
  editingArticle,
  setEditingArticle,
  loadAdmin,
  onDataChanged,
  onNavigate,
  notify,
}: AdminPrimaryModulesProps) {
  const [pageSearch, setPageSearch] = useState('');
  const [expandedPageId, setExpandedPageId] = useState<string | null>(
    'page-accueil'
  );
  const [articleFilterStatus, setArticleFilterStatus] = useState<string>('Tous');
  const [articleSearch, setArticleSearch] = useState('');

  const [editingMilestone, setEditingMilestone] =
    useState<TimelineMilestone | null>(null);
  const [newMilestone, setNewMilestone] = useState({
    date: '',
    title: '',
    description: '',
  });

  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(
    null
  );
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });

  const [editingAuthor, setEditingAuthor] = useState<Author | null>(null);
  const [newAuthor, setNewAuthor] = useState({ name: '', role: '', bio: '' });

  const [memberSearch, setMemberSearch] = useState('');
  const [memberCatFilter, setMemberCatFilter] = useState('Tous');
  const [editingMember, setEditingMember] = useState<
    (Omit<Member, 'expertise'> & { expertiseText: string }) | null
  >(null);
  const [newMember, setNewMember] = useState({
    fullName: '',
    category: 'Membre actif' as MemberCategory,
    title: '',
    shortBio: '',
    fullBio: '',
    expertise: '',
    domainId: 'citoyennete' as ActionDomainId,
    roleInAlliage: '',
    city: '',
    photoUrl: '',
  });

  const [actionDomainFilter, setActionDomainFilter] = useState('Tous');
  const [editingAction, setEditingAction] = useState<
    (ActionInitiative & { objectivesText: string; participantsText: string }) | null
  >(null);
  const [newAction, setNewAction] = useState({
    title: '',
    domainId: 'citoyennete' as ActionDomainId,
    date: '',
    location: '',
    summary: '',
    description: '',
    outcomes: '',
    objectivesText: '',
    participantsText: '',
    imageUrl: '',
  });

  useEffect(() => {
    if (!focusItemId) return;
    if (activeModule === 'pages') {
      const target = adminState.pages.find(
        (p) => p.id === focusItemId || p.slug === focusItemId
      );
      if (target) {
        setExpandedPageId(target.id);
        setPageSearch('');
        setTimeout(() => {
          document
            .getElementById(`cms-page-${target.id}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
      onClearFocusItem?.();
    } else if (activeModule === 'articles') {
      const target = adminState.articles.find(
        (a) => a.id === focusItemId || a.slug === focusItemId
      );
      if (target) {
        setEditingArticle(target);
      }
      onClearFocusItem?.();
    } else if (activeModule === 'members') {
      const target = adminState.members.find(
        (m) => m.id === focusItemId || m.slug === focusItemId
      );
      if (target) {
        setEditingMember({
          ...target,
          expertiseText: target.expertise.join(', '),
        });
      }
      onClearFocusItem?.();
    } else if (activeModule === 'actions') {
      const target = adminState.actions.find(
        (a) => a.id === focusItemId || a.slug === focusItemId
      );
      if (target) {
        setEditingAction({
          ...target,
          objectivesText: target.objectives.join('\n'),
          participantsText: target.participants.join(', '),
        });
      }
      onClearFocusItem?.();
    }
  }, [
    activeModule,
    focusItemId,
    adminState.pages,
    adminState.articles,
    adminState.members,
    adminState.actions,
    onClearFocusItem,
    setEditingArticle,
  ]);

  const domainOptions: { id: ActionDomainId; name: string }[] =
    adminState.domains.length > 0
      ? adminState.domains.map((d) => ({ id: d.id, name: d.name }))
      : [
          { id: 'culture', name: 'Culture' },
          { id: 'sport', name: 'Sport' },
          { id: 'jeunesse', name: 'Jeunesse' },
          { id: 'emploi', name: 'Emploi' },
          { id: 'associatif', name: 'Associatif' },
          { id: 'citoyennete', name: 'Citoyenneté' },
          { id: 'social', name: 'Social' },
          { id: 'sante', name: 'Santé' },
        ];

  const runMutation = async (fn: () => Promise<void>, fallbackMsg: string) => {
    try {
      await fn();
    } catch (err: unknown) {
      const msg =
        typeof err === 'object' && err && 'error' in err
          ? String((err as { error: string }).error)
          : fallbackMsg;
      notify(msg, true);
    }
  };

  const saveArticle = async (
    e: React.FormEvent,
    overrideStatus?: ArticleStatus
  ) => {
    e.preventDefault();
    if (!editingArticle?.title || !editingArticle.content) {
      notify('Le titre et le contenu sont obligatoires.', true);
      return;
    }
    const payload: Partial<Article> = overrideStatus
      ? { ...editingArticle, status: overrideStatus }
      : editingArticle;

    await runMutation(async () => {
      if (payload.id) {
        await apiPut(`/api/admin/articles/${payload.id}`, payload);
        notify('Article mis à jour.');
      } else {
        await apiPost('/api/admin/articles', payload);
        notify('Nouvel article enregistré.');
      }
      setEditingArticle(null);
      await loadAdmin();
      await onDataChanged();
    }, 'Erreur lors de l’enregistrement de l’article.');
  };

  /* 2. PAGES, DOMAINS & TIMELINE */
  if (activeModule === 'pages') {
    const pq = normalizeSearchText(pageSearch);
    const filteredPages = adminState.pages.filter((p) => {
      if (!pq) return true;
      return normalizeSearchText(
        `${p.title} ${p.slug} ${p.subtitle} ${p.seoTitle}`
      ).includes(pq);
    });

    return (
      <div className="space-y-10">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
                Pages du portail ({adminState.pages.length})
              </h2>
              <p className="mt-1 text-xs text-[#4A5060]">
                Chaque route publique du site alliage.net est directement liée
                et éditable ci-dessous.
              </p>
            </div>
            <input
              type="search"
              placeholder="Filtrer une page ou URL..."
              value={pageSearch}
              onChange={(e) => setPageSearch(e.target.value)}
              className="min-h-[44px] sm:min-h-[36px] w-full sm:w-64 border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
            />
          </div>

          <div className="mt-6 divide-y divide-slate-200 border border-slate-200">
            {filteredPages.map((p) => {
              const isExpanded = expandedPageId === p.id;
              return (
                <div
                  key={p.id}
                  id={`cms-page-${p.id}`}
                  className="bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-[#F7F8FA]/60">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedPageId(isExpanded ? null : p.id)
                      }
                      aria-expanded={isExpanded}
                      className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#4A5060] transition-transform ${
                          isExpanded ? 'rotate-180 text-[#074FA9]' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif text-base sm:text-lg font-semibold text-[#090C14]">
                            {p.title}
                          </h3>
                          <span className="border border-slate-200 bg-[#F7F8FA] px-2 py-0.5 font-mono text-[11px] text-[#074FA9]">
                            {p.slug}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#4A5060]">
                          {p.subtitle}
                        </p>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => onNavigate(p.slug)}
                        className="inline-flex min-h-[44px] sm:min-h-[34px] items-center justify-center gap-1 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
                      >
                        <span>Voir</span>
                        <ExternalLink className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPageId(isExpanded ? null : p.id)
                        }
                        className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                      >
                        {isExpanded ? 'Réduire' : 'Modifier'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runMutation(async () => {
                            await apiPut(`/api/admin/pages/${p.id}`, p);
                            notify(`Page ${p.slug} enregistrée.`);
                            await onDataChanged();
                          }, 'Erreur lors de l’enregistrement de la page.')
                        }
                        className="min-h-[44px] sm:min-h-[34px] bg-[#074FA9] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#053B80]"
                      >
                        Enregistrer
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-[#F7F8FA] p-4 sm:p-5 space-y-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-[#090C14]">
                            Titre principal (H1)
                          </label>
                          <input
                            type="text"
                            value={p.title}
                            onChange={(e) =>
                              setAdminState((prev) => ({
                                ...prev,
                                pages: prev.pages.map((x) =>
                                  x.id === p.id
                                    ? { ...x, title: e.target.value }
                                    : x
                                ),
                              }))
                            }
                            className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#090C14]">
                            Sous-titre / Accroche
                          </label>
                          <input
                            type="text"
                            value={p.subtitle}
                            onChange={(e) =>
                              setAdminState((prev) => ({
                                ...prev,
                                pages: prev.pages.map((x) =>
                                  x.id === p.id
                                    ? { ...x, subtitle: e.target.value }
                                    : x
                                ),
                              }))
                            }
                            className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#090C14]">
                            Titre SEO (&lt;title&gt;)
                          </label>
                          <input
                            type="text"
                            value={p.seoTitle}
                            onChange={(e) =>
                              setAdminState((prev) => ({
                                ...prev,
                                pages: prev.pages.map((x) =>
                                  x.id === p.id
                                    ? { ...x, seoTitle: e.target.value }
                                    : x
                                ),
                              }))
                            }
                            className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#090C14]">
                            Description SEO (meta)
                          </label>
                          <input
                            type="text"
                            value={p.seoDescription}
                            onChange={(e) =>
                              setAdminState((prev) => ({
                                ...prev,
                                pages: prev.pages.map((x) =>
                                  x.id === p.id
                                    ? { ...x, seoDescription: e.target.value }
                                    : x
                                ),
                              }))
                            }
                            className="mt-1 min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 bg-white px-3 py-1.5 text-base sm:text-xs"
                          />
                        </div>
                      </div>

                      {p.sections.length > 0 && (
                        <div className="space-y-3 border-t border-slate-200 pt-4">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                            Sections éditoriales ({p.sections.length})
                          </p>
                          {p.sections.map((sec, idx) => (
                            <div
                              key={sec.id}
                              className="border border-slate-200 bg-white p-3.5 space-y-2"
                            >
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <input
                                  type="text"
                                  aria-label={`Titre de la section ${sec.id}`}
                                  value={sec.heading}
                                  onChange={(e) =>
                                    setAdminState((prev) => ({
                                      ...prev,
                                      pages: prev.pages.map((x) =>
                                        x.id === p.id
                                          ? {
                                              ...x,
                                              sections: x.sections.map(
                                                (s, sIdx) =>
                                                  sIdx === idx
                                                    ? {
                                                        ...s,
                                                        heading: e.target.value,
                                                      }
                                                    : s
                                              ),
                                            }
                                          : x
                                      ),
                                    }))
                                  }
                                  className="min-h-[44px] sm:min-h-[36px] flex-1 border border-slate-300 px-2.5 py-1.5 text-base sm:text-xs font-semibold text-[#090C14]"
                                />
                                <span className="font-mono text-[10px] text-[#4A5060]">
                                  #{sec.id}
                                </span>
                              </div>
                              <textarea
                                rows={3}
                                value={sec.body}
                                onChange={(e) =>
                                  setAdminState((prev) => ({
                                    ...prev,
                                    pages: prev.pages.map((x) =>
                                      x.id === p.id
                                        ? {
                                            ...x,
                                            sections: x.sections.map(
                                              (s, sIdx) =>
                                                sIdx === idx
                                                  ? {
                                                      ...s,
                                                      body: e.target.value,
                                                    }
                                                  : s
                                            ),
                                          }
                                        : x
                                    ),
                                  }))
                                }
                                className="w-full border border-slate-300 px-3 py-2 text-base sm:text-xs leading-relaxed"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Official Action Domains */}
        <div className="border-t border-slate-200 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#090C14]">
                Les domaines d’action officiels ({adminState.domains.length})
              </h3>
              <p className="mt-1 text-xs text-[#4A5060]">
                Les libellés, visuels et descriptions sont synchronisés avec
                l’Accueil, le Pied de page, Nos Actions et Le Réseau.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/nos-actions')}
              className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
            >
              <span>Voir Nos Actions</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {adminState.domains.map((dom) => (
              <div key={dom.id} className="border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {dom.imageUrl && (
                      <img
                        src={dom.imageUrl}
                        alt={dom.imageAlt || dom.name}
                        className="h-9 w-12 shrink-0 object-cover border border-slate-200"
                      />
                    )}
                    <input
                      type="text"
                      aria-label={`Nom du domaine ${dom.id}`}
                      value={dom.name}
                      onChange={(e) =>
                        setAdminState((prev) => ({
                          ...prev,
                          domains: prev.domains.map((d) =>
                            d.id === dom.id ? { ...d, name: e.target.value } : d
                          ),
                        }))
                      }
                      className="min-h-[44px] sm:min-h-[34px] min-w-0 flex-1 border border-slate-300 px-2.5 py-1 font-serif text-base sm:text-sm font-semibold text-[#090C14]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/nos-actions?domaine=${dom.id}`)}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center shrink-0 text-[11px] font-medium text-[#074FA9] hover:underline"
                  >
                    Filtrer ↗
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={dom.description}
                  onChange={(e) =>
                    setAdminState((prev) => ({
                      ...prev,
                      domains: prev.domains.map((d) =>
                        d.id === dom.id
                          ? { ...d, description: e.target.value }
                          : d
                      ),
                    }))
                  }
                  className="w-full border border-slate-300 px-2.5 py-1.5 text-base sm:text-xs"
                />
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#4A5060]">
                    Visuel (Médiathèque)
                  </label>
                  <select
                    value={dom.imageUrl}
                    onChange={(e) =>
                      setAdminState((prev) => ({
                        ...prev,
                        domains: prev.domains.map((d) =>
                          d.id === dom.id ? { ...d, imageUrl: e.target.value } : d
                        ),
                      }))
                    }
                    className="min-h-[44px] sm:min-h-[36px] w-full border border-slate-300 px-2.5 py-1.5 text-base sm:text-xs"
                  >
                    {adminState.media.map((m) => (
                      <option key={m.id} value={m.url}>
                        {m.title}
                      </option>
                    ))}
                    {!adminState.media.some((m) => m.url === dom.imageUrl) && (
                      <option value={dom.imageUrl}>{dom.imageUrl}</option>
                    )}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    runMutation(async () => {
                      await apiPut(`/api/admin/domains/${dom.id}`, dom);
                      notify(`Domaine « ${dom.name} » enregistré.`);
                      await onDataChanged();
                    }, 'Erreur lors de la sauvegarde du domaine.')
                  }
                  className="min-h-[44px] sm:min-h-[34px] w-full sm:w-auto bg-[#074FA9] px-3.5 py-1.5 text-xs font-medium text-white"
                >
                  Enregistrer le domaine
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Editable Timeline */}
        <div className="border-t border-slate-200 pt-8">
          <h3 className="font-serif text-xl font-semibold text-[#090C14]">
            Chronologie d’ALLIAGE (À propos)
          </h3>
          <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
            {adminState.timeline.map((m) => (
              <li key={m.id} className="py-3 text-sm">
                {editingMilestone?.id === m.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      runMutation(async () => {
                        await apiPut(
                          `/api/admin/timeline/${m.id}`,
                          editingMilestone
                        );
                        setEditingMilestone(null);
                        notify('Jalon mis à jour.');
                        await loadAdmin();
                        await onDataChanged();
                      }, 'Erreur lors de la mise à jour du jalon.');
                    }}
                    className="grid grid-cols-1 gap-2 bg-[#F7F8FA] p-3 sm:grid-cols-3"
                  >
                    <input
                      type="text"
                      value={editingMilestone.date}
                      onChange={(e) =>
                        setEditingMilestone({
                          ...editingMilestone,
                          date: e.target.value,
                        })
                      }
                      required
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                    />
                    <input
                      type="text"
                      value={editingMilestone.title}
                      onChange={(e) =>
                        setEditingMilestone({
                          ...editingMilestone,
                          title: e.target.value,
                        })
                      }
                      required
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                    />
                    <input
                      type="text"
                      value={editingMilestone.description}
                      onChange={(e) =>
                        setEditingMilestone({
                          ...editingMilestone,
                          description: e.target.value,
                        })
                      }
                      required
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                    />
                    <div className="sm:col-span-3 flex gap-2">
                      <button
                        type="submit"
                        className="min-h-[44px] sm:min-h-[34px] bg-[#074FA9] px-3 py-1.5 text-xs text-white"
                      >
                        Enregistrer
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMilestone(null)}
                        className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
                    <div>
                      <span className="font-mono text-xs text-[#074FA9]">
                        {m.date}
                      </span>
                      <p className="font-medium text-[#090C14]">{m.title}</p>
                      <p className="text-xs text-[#4A5060]">{m.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingMilestone(m)}
                        className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs hover:bg-slate-50"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runMutation(async () => {
                            await apiDelete(`/api/admin/timeline/${m.id}`);
                            notify('Jalon supprimé.');
                            await loadAdmin();
                            await onDataChanged();
                          }, 'Erreur lors de la suppression du jalon.')
                        }
                        className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runMutation(async () => {
                await apiPost('/api/admin/timeline', newMilestone);
                setNewMilestone({ date: '', title: '', description: '' });
                notify('Jalon ajouté.');
                await loadAdmin();
                await onDataChanged();
              }, 'Erreur lors de l’ajout du jalon.');
            }}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <input
              type="text"
              placeholder="Date (ex. 12 novembre 2026)"
              value={newMilestone.date}
              onChange={(e) =>
                setNewMilestone({ ...newMilestone, date: e.target.value })
              }
              required
              className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
            />
            <input
              type="text"
              placeholder="Titre du jalon"
              value={newMilestone.title}
              onChange={(e) =>
                setNewMilestone({ ...newMilestone, title: e.target.value })
              }
              required
              className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
            />
            <input
              type="text"
              placeholder="Description factuelle"
              value={newMilestone.description}
              onChange={(e) =>
                setNewMilestone({
                  ...newMilestone,
                  description: e.target.value,
                })
              }
              required
              className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
            />
            <button
              type="submit"
              className="sm:col-span-3 min-h-[44px] sm:min-h-[38px] w-full sm:w-fit bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
            >
              Ajouter un jalon vérifié
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* 3. ARTICLES CMS */
  if (activeModule === 'articles') {
    const filteredArticles = adminState.articles.filter((art) => {
      const statusOk =
        articleFilterStatus === 'Tous' || art.status === articleFilterStatus;
      const q = normalizeSearchText(articleSearch);
      const queryOk =
        !q ||
        normalizeSearchText(`${art.title} ${art.category} ${art.excerpt}`).includes(q);
      return statusOk && queryOk;
    });

    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Gestion éditoriale des articles ({adminState.articles.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/actualites')}
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 border border-slate-300 px-3 py-2 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
            >
              <span>Voir Actualités</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            {!editingArticle && (
              <button
                type="button"
                onClick={() => {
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
                className="min-h-[44px] sm:min-h-[36px] bg-[#074FA9] px-4 py-2 text-xs font-medium text-white hover:bg-[#053B80]"
              >
                Nouvel article
              </button>
            )}
          </div>
        </div>

        {editingArticle ? (
          <ArticleEditor
            article={editingArticle}
            onChange={setEditingArticle}
            onSubmit={saveArticle}
            onCancel={() => setEditingArticle(null)}
            role={role}
            categories={adminState.categories}
            authors={adminState.authors}
            media={adminState.media}
            onMediaAdded={(asset) =>
              setAdminState((prev) => ({
                ...prev,
                media: [asset, ...prev.media],
              }))
            }
            notify={notify}
          />
        ) : (
          <>
            <div className="mt-5 flex flex-col sm:flex-row sm:flex-wrap gap-2">
              <input
                type="search"
                placeholder="Rechercher un article..."
                value={articleSearch}
                onChange={(e) => setArticleSearch(e.target.value)}
                className="min-h-[44px] sm:min-h-[36px] w-full sm:flex-1 sm:min-w-[200px] border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
              />
              <select
                value={articleFilterStatus}
                onChange={(e) => setArticleFilterStatus(e.target.value)}
                className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
              >
                <option value="Tous">Tous les statuts</option>
                <option value="published">Publiés</option>
                <option value="scheduled">Programmés</option>
                <option value="draft">Brouillons</option>
              </select>
            </div>
            <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
              {filteredArticles.map((art) => (
                <div
                  key={art.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {art.imageUrl && (
                      <img
                        src={art.imageUrl}
                        alt={art.imageAlt || art.title}
                        className="h-14 w-20 shrink-0 object-cover border border-slate-200 bg-slate-100"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs text-[#4A5060]">
                        {art.category} ·{' '}
                        <span
                          className={`font-medium ${
                            art.status === 'published'
                              ? 'text-[#04762D]'
                              : 'text-[#090C14]'
                          }`}
                        >
                          {art.status === 'published'
                            ? 'Publié'
                            : art.status === 'scheduled'
                            ? 'Programmé'
                            : 'Brouillon'}
                        </span>{' '}
                        {art.featured && (
                          <span className="text-[#C40406] font-semibold">
                            · À la une
                          </span>
                        )}{' '}
                        · {calculateReadingTime(art.content)} min
                      </p>
                      <p className="mt-1 truncate font-serif text-base font-semibold text-[#090C14]">
                        {art.title}
                      </p>
                      {art.subtitle && (
                        <p className="truncate text-xs text-[#4A5060]">
                          {art.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {art.status === 'published' && (
                      <button
                        type="button"
                        onClick={() => onNavigate(`/actualites/${art.slug}`)}
                        className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border border-slate-300 px-3 sm:px-2.5 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
                      >
                        <span>Voir</span>
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingArticle(art)}
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1.5 text-xs font-medium"
                    >
                      Modifier
                    </button>
                    {canPublishContent(role) && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            runMutation(async () => {
                              const next: ArticleStatus =
                                art.status === 'published'
                                  ? 'draft'
                                  : 'published';
                              await apiPut(`/api/admin/articles/${art.id}`, {
                                status: next,
                              });
                              await loadAdmin();
                              await onDataChanged();
                            }, 'Erreur lors du changement de statut.')
                          }
                          className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9]"
                        >
                          {art.status === 'published' ? 'Dépublier' : 'Publier'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            runMutation(async () => {
                              await apiDelete(`/api/admin/articles/${art.id}`);
                              notify('Article supprimé.');
                              await loadAdmin();
                              await onDataChanged();
                            }, 'Erreur lors de la suppression de l’article.')
                          }
                          className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1.5 text-xs text-[#C40406]"
                        >
                          Supprimer
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  /* 4. CATEGORIES */
  if (activeModule === 'categories') {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Catégories éditoriales ({adminState.categories.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/actualites')}
            className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
          >
            <span>Voir Actualités</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {adminState.categories.map((c) => (
            <li key={c.id} className="py-3">
              {editingCategory?.id === c.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runMutation(async () => {
                      await apiPut(`/api/admin/categories/${c.id}`, {
                        name: editingCategory.name,
                        description: editingCategory.description,
                      });
                      setEditingCategory(null);
                      notify('Catégorie mise à jour.');
                      await loadAdmin();
                      await onDataChanged();
                    }, 'Erreur lors de la mise à jour de la catégorie.');
                  }}
                  className="flex flex-col gap-2 bg-[#F7F8FA] p-3 sm:flex-row"
                >
                  <input
                    type="text"
                    value={editingCategory.name}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        name: e.target.value as EditorialCategory,
                      })
                    }
                    required
                    className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs flex-1"
                  />
                  <input
                    type="text"
                    value={editingCategory.description}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        description: e.target.value,
                      })
                    }
                    className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs flex-1"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="min-h-[44px] sm:min-h-[34px] bg-[#074FA9] px-3 py-1.5 text-xs text-white"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-sm text-[#090C14]">
                      {c.name}
                    </p>
                    <p className="text-xs text-[#4A5060]">{c.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingCategory(c)}
                      className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(async () => {
                          await apiDelete(`/api/admin/categories/${c.id}`);
                          notify('Catégorie supprimée.');
                          await loadAdmin();
                          await onDataChanged();
                        }, 'Erreur lors de la suppression de la catégorie.')
                      }
                      className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runMutation(async () => {
              await apiPost('/api/admin/categories', newCategory);
              setNewCategory({ name: '', description: '' });
              notify('Catégorie ajoutée.');
              await loadAdmin();
              await onDataChanged();
            }, 'Erreur lors de l’ajout de la catégorie.');
          }}
          className="mt-6 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            placeholder="Nom de catégorie"
            value={newCategory.name}
            onChange={(e) =>
              setNewCategory({ ...newCategory, name: e.target.value })
            }
            required
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs flex-1"
          />
          <input
            type="text"
            placeholder="Description"
            value={newCategory.description}
            onChange={(e) =>
              setNewCategory({ ...newCategory, description: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs flex-1"
          />
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[36px] bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
          >
            Ajouter
          </button>
        </form>
      </div>
    );
  }

  /* 5. AUTHORS */
  if (activeModule === 'authors') {
    return (
      <div>
        <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
          Auteurs ({adminState.authors.length})
        </h2>
        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {adminState.authors.map((a) => (
            <li key={a.id} className="py-3">
              {editingAuthor?.id === a.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runMutation(async () => {
                      await apiPut(`/api/admin/authors/${a.id}`, editingAuthor);
                      setEditingAuthor(null);
                      notify('Auteur mis à jour.');
                      await loadAdmin();
                      await onDataChanged();
                    }, 'Erreur lors de la mise à jour de l’auteur.');
                  }}
                  className="grid grid-cols-1 gap-2 bg-[#F7F8FA] p-3 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    value={editingAuthor.name}
                    onChange={(e) =>
                      setEditingAuthor({ ...editingAuthor, name: e.target.value })
                    }
                    required
                    className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    value={editingAuthor.role}
                    onChange={(e) =>
                      setEditingAuthor({ ...editingAuthor, role: e.target.value })
                    }
                    className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    value={editingAuthor.bio}
                    onChange={(e) =>
                      setEditingAuthor({ ...editingAuthor, bio: e.target.value })
                    }
                    className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-2.5 py-1.5 text-base sm:text-xs"
                  />
                  <div className="sm:col-span-3 flex gap-2">
                    <button
                      type="submit"
                      className="min-h-[44px] sm:min-h-[34px] bg-[#074FA9] px-3 py-1.5 text-xs text-white"
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingAuthor(null)}
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-sm text-[#090C14]">
                      {a.name}{' '}
                      <span className="text-xs font-normal text-[#04762D]">
                        · {a.role}
                      </span>
                    </p>
                    <p className="text-xs text-[#4A5060]">{a.bio}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingAuthor(a)}
                      className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(async () => {
                          await apiDelete(`/api/admin/authors/${a.id}`);
                          notify('Auteur supprimé.');
                          await loadAdmin();
                          await onDataChanged();
                        }, 'Erreur lors de la suppression de l’auteur.')
                      }
                      className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runMutation(async () => {
              await apiPost('/api/admin/authors', newAuthor);
              setNewAuthor({ name: '', role: '', bio: '' });
              notify('Auteur ajouté.');
              await loadAdmin();
              await onDataChanged();
            }, 'Erreur lors de l’ajout de l’auteur.');
          }}
          className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <input
            type="text"
            placeholder="Nom complet"
            value={newAuthor.name}
            onChange={(e) =>
              setNewAuthor({ ...newAuthor, name: e.target.value })
            }
            required
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <input
            type="text"
            placeholder="Fonction"
            value={newAuthor.role}
            onChange={(e) =>
              setNewAuthor({ ...newAuthor, role: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <input
            type="text"
            placeholder="Courte bio"
            value={newAuthor.bio}
            onChange={(e) =>
              setNewAuthor({ ...newAuthor, bio: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[38px] w-full sm:w-fit bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
          >
            Ajouter un auteur
          </button>
        </form>
      </div>
    );
  }

  /* 6. MEMBERS */
  if (activeModule === 'members') {
    const filteredMembers = adminState.members.filter((m) => {
      const catOk = memberCatFilter === 'Tous' || m.category === memberCatFilter;
      const q = normalizeSearchText(memberSearch);
      const queryOk =
        !q ||
        normalizeSearchText(`${m.fullName} ${m.title} ${m.city} ${m.roleInAlliage}`).includes(
          q
        );
      return catOk && queryOk;
    });

    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Membres du réseau ({adminState.members.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/le-reseau')}
            className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
          >
            <span>Voir Le Réseau</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row sm:flex-wrap gap-2">
          <input
            type="search"
            placeholder="Rechercher un membre, ville, titre..."
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            className="min-h-[44px] sm:min-h-[36px] w-full sm:flex-1 sm:min-w-[200px] border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
          />
          <select
            value={memberCatFilter}
            onChange={(e) => setMemberCatFilter(e.target.value)}
            className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
          >
            <option value="Tous">Toutes catégories</option>
            <option value="Président d'honneur">Président d’honneur</option>
            <option value="Fondateur">Fondateur</option>
            <option value="Membre actif">Membre actif</option>
            <option value="Membre contributeur">Membre contributeur</option>
          </select>
        </div>

        <div className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
          {filteredMembers.map((m) => (
            <div key={m.id} className="py-3">
              {editingMember?.id === m.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runMutation(async () => {
                      const { expertiseText, ...rest } = editingMember;
                      await apiPut(`/api/admin/members/${m.id}`, {
                        ...rest,
                        expertise: expertiseText
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      });
                      setEditingMember(null);
                      notify('Fiche membre mise à jour.');
                      await loadAdmin();
                      await onDataChanged();
                    }, 'Erreur lors de la mise à jour du membre.');
                  }}
                  className="grid grid-cols-1 gap-3 bg-[#F7F8FA] p-4 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    value={editingMember.fullName}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        fullName: e.target.value,
                      })
                    }
                    required
                    placeholder="Nom complet *"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <select
                    value={editingMember.category}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        category: e.target.value as MemberCategory,
                      })
                    }
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  >
                    <option value="Membre actif">Membre actif</option>
                    <option value="Membre contributeur">
                      Membre contributeur
                    </option>
                    <option value="Fondateur">Fondateur</option>
                    <option value="Président d'honneur">
                      Président d’honneur
                    </option>
                  </select>
                  <input
                    type="text"
                    value={editingMember.title}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        title: e.target.value,
                      })
                    }
                    placeholder="Titre professionnel"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    value={editingMember.roleInAlliage}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        roleInAlliage: e.target.value,
                      })
                    }
                    placeholder="Rôle au sein d’ALLIAGE"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    value={editingMember.city}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        city: e.target.value,
                      })
                    }
                    placeholder="Ville(s)"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <select
                    value={editingMember.domainId}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        domainId: e.target.value as ActionDomainId,
                      })
                    }
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  >
                    {domainOptions.map((dom) => (
                      <option key={dom.id} value={dom.id}>
                        {dom.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={editingMember.expertiseText}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        expertiseText: e.target.value,
                      })
                    }
                    placeholder="Expertises (séparées par virgules)"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <select
                    value={editingMember.photoUrl || ''}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        photoUrl: e.target.value || undefined,
                      })
                    }
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  >
                    <option value="">Aucune photo (monogramme)</option>
                    {adminState.media.map((med) => (
                      <option key={med.id} value={med.url}>
                        Photo : {med.title}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={editingMember.shortBio}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        shortBio: e.target.value,
                      })
                    }
                    placeholder="Courte biographie"
                    className="sm:col-span-2 border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <textarea
                    rows={3}
                    value={editingMember.fullBio}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        fullBio: e.target.value,
                      })
                    }
                    placeholder="Biographie complète (fiche détaillée)"
                    className="sm:col-span-2 border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <div className="sm:col-span-2 flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingMember(null)}
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="min-h-[44px] sm:min-h-[34px] bg-[#074FA9] px-4 py-1.5 text-xs font-medium text-white"
                    >
                      Enregistrer
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-sm text-[#090C14]">
                      {m.fullName}{' '}
                      <span className="text-xs text-[#4A5060]">
                        · {m.category}
                      </span>
                    </p>
                    <p className="text-xs text-[#4A5060]">
                      {m.title}
                      {m.city ? ` · ${m.city}` : ''}
                      {m.roleInAlliage ? ` · ${m.roleInAlliage}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/le-reseau/${m.slug}`)}
                      className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1 border border-slate-300 px-3 sm:px-2.5 py-1 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
                    >
                      <span>Voir fiche</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingMember({
                          ...m,
                          expertiseText: m.expertise.join(', '),
                        })
                      }
                      className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(async () => {
                          await apiDelete(`/api/admin/members/${m.id}`);
                          notify('Membre retiré du répertoire.');
                          await loadAdmin();
                          await onDataChanged();
                        }, 'Erreur lors du retrait du membre.')
                      }
                      className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runMutation(async () => {
              await apiPost('/api/admin/members', newMember);
              setNewMember({
                fullName: '',
                category: 'Membre actif',
                title: '',
                shortBio: '',
                fullBio: '',
                expertise: '',
                domainId: 'citoyennete',
                roleInAlliage: '',
                city: '',
                photoUrl: '',
              });
              notify('Membre ajouté au répertoire.');
              await loadAdmin();
              await onDataChanged();
            }, 'Erreur lors de l’ajout du membre.');
          }}
          className="mt-8 border-t border-slate-200 pt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <h3 className="sm:col-span-2 font-serif text-lg font-semibold">
            Ajouter un membre approuvé
          </h3>
          <input
            type="text"
            placeholder="Nom complet *"
            value={newMember.fullName}
            onChange={(e) =>
              setNewMember({ ...newMember, fullName: e.target.value })
            }
            required
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <select
            value={newMember.category}
            onChange={(e) =>
              setNewMember({
                ...newMember,
                category: e.target.value as MemberCategory,
              })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          >
            <option value="Membre actif">Membre actif</option>
            <option value="Membre contributeur">Membre contributeur</option>
            <option value="Fondateur">Fondateur</option>
            <option value="Président d'honneur">Président d’honneur</option>
          </select>
          <input
            type="text"
            placeholder="Titre professionnel"
            value={newMember.title}
            onChange={(e) =>
              setNewMember({ ...newMember, title: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <input
            type="text"
            placeholder="Rôle au sein d’ALLIAGE"
            value={newMember.roleInAlliage}
            onChange={(e) =>
              setNewMember({ ...newMember, roleInAlliage: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <input
            type="text"
            placeholder="Ville (ex. Paris / Rabat)"
            value={newMember.city}
            onChange={(e) =>
              setNewMember({ ...newMember, city: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <select
            value={newMember.domainId}
            onChange={(e) =>
              setNewMember({
                ...newMember,
                domainId: e.target.value as ActionDomainId,
              })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          >
            {domainOptions.map((dom) => (
              <option key={dom.id} value={dom.id}>
                {dom.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Expertises (séparées par virgules)"
            value={newMember.expertise}
            onChange={(e) =>
              setNewMember({ ...newMember, expertise: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <select
            value={newMember.photoUrl}
            onChange={(e) =>
              setNewMember({ ...newMember, photoUrl: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          >
            <option value="">Aucune photo (monogramme)</option>
            {adminState.media.map((med) => (
              <option key={med.id} value={med.url}>
                Photo : {med.title}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            placeholder="Courte biographie approuvée"
            value={newMember.shortBio}
            onChange={(e) =>
              setNewMember({ ...newMember, shortBio: e.target.value })
            }
            className="sm:col-span-2 border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[38px] w-full sm:w-fit bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
          >
            Enregistrer le membre
          </button>
        </form>
      </div>
    );
  }

  /* 7. ACTIONS */
  if (activeModule === 'actions') {
    const filteredActions = adminState.actions.filter(
      (a) => actionDomainFilter === 'Tous' || a.domainId === actionDomainFilter
    );

    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Actions et projets ({adminState.actions.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select
              value={actionDomainFilter}
              onChange={(e) => setActionDomainFilter(e.target.value)}
              className="min-h-[44px] sm:min-h-[36px] flex-1 sm:flex-initial border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
            >
              <option value="Tous">Tous les domaines</option>
              {domainOptions.map((dom) => (
                <option key={dom.id} value={dom.id}>
                  {dom.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onNavigate('/nos-actions')}
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
            >
              <span>Voir Nos Actions</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {filteredActions.map((a) => (
            <li key={a.id} className="py-3">
              {editingAction?.id === a.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runMutation(async () => {
                      const { objectivesText, participantsText, ...rest } =
                        editingAction;
                      await apiPut(`/api/admin/actions/${a.id}`, {
                        ...rest,
                        objectives: objectivesText
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                        participants: participantsText
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      });
                      setEditingAction(null);
                      notify('Action mise à jour.');
                      await loadAdmin();
                      await onDataChanged();
                    }, 'Erreur lors de la mise à jour de l’action.');
                  }}
                  className="grid grid-cols-1 gap-3 bg-[#F7F8FA] p-4 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    value={editingAction.title}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        title: e.target.value,
                      })
                    }
                    required
                    placeholder="Titre *"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <select
                    value={editingAction.domainId}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        domainId: e.target.value as ActionDomainId,
                      })
                    }
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  >
                    {domainOptions.map((dom) => (
                      <option key={dom.id} value={dom.id}>
                        {dom.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={editingAction.date}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        date: e.target.value,
                      })
                    }
                    placeholder="Date"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    value={editingAction.location}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        location: e.target.value,
                      })
                    }
                    placeholder="Lieu"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <select
                    value={editingAction.imageUrl}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        imageUrl: e.target.value,
                      })
                    }
                    className="sm:col-span-2 min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  >
                    <option value="">Visuel par défaut</option>
                    {adminState.media.map((med) => (
                      <option key={med.id} value={med.url}>
                        Visuel : {med.title}
                      </option>
                    ))}
                    {editingAction.imageUrl &&
                      !adminState.media.some(
                        (med) => med.url === editingAction.imageUrl
                      ) && (
                        <option value={editingAction.imageUrl}>
                          {editingAction.imageUrl}
                        </option>
                      )}
                  </select>
                  <textarea
                    rows={2}
                    value={editingAction.summary}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        summary: e.target.value,
                      })
                    }
                    placeholder="Résumé"
                    className="sm:col-span-2 min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <textarea
                    rows={3}
                    value={editingAction.description}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        description: e.target.value,
                      })
                    }
                    placeholder="Description détaillée"
                    className="sm:col-span-2 min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <textarea
                    rows={2}
                    value={editingAction.objectivesText}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        objectivesText: e.target.value,
                      })
                    }
                    placeholder="Objectifs (un par ligne)"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    value={editingAction.participantsText}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        participantsText: e.target.value,
                      })
                    }
                    placeholder="Participants (séparés par virgules)"
                    className="min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <textarea
                    rows={2}
                    value={editingAction.outcomes}
                    onChange={(e) =>
                      setEditingAction({
                        ...editingAction,
                        outcomes: e.target.value,
                      })
                    }
                    placeholder="Résultats / Retombées"
                    className="sm:col-span-2 min-h-[44px] sm:min-h-[36px] border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs"
                  />
                  <div className="sm:col-span-2 flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingAction(null)}
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="min-h-[44px] sm:min-h-[34px] bg-[#074FA9] px-4 py-1.5 text-xs font-medium text-white"
                    >
                      Enregistrer
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-sm text-[#090C14]">
                      {a.title}
                    </p>
                    <p className="text-xs text-[#4A5060]">
                      {a.domainId} · {a.date} · {a.location}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/nos-actions/${a.slug}`)}
                      className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1 border border-slate-300 px-3 sm:px-2.5 py-1 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
                    >
                      <span>Voir action</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingAction({
                          ...a,
                          objectivesText: a.objectives.join('\n'),
                          participantsText: a.participants.join(', '),
                        })
                      }
                      className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(async () => {
                          await apiDelete(`/api/admin/actions/${a.id}`);
                          notify('Action supprimée.');
                          await loadAdmin();
                          await onDataChanged();
                        }, 'Erreur lors de la suppression de l’action.')
                      }
                      className="min-h-[44px] sm:min-h-[32px] border border-slate-300 px-3 sm:px-2.5 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runMutation(async () => {
              await apiPost('/api/admin/actions', {
                ...newAction,
                objectives: newAction.objectivesText
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
                participants: newAction.participantsText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              });
              setNewAction({
                title: '',
                domainId: 'citoyennete',
                date: '',
                location: '',
                summary: '',
                description: '',
                outcomes: '',
                objectivesText: '',
                participantsText: '',
                imageUrl: '',
              });
              notify('Action publiée.');
              await loadAdmin();
              await onDataChanged();
            }, 'Erreur lors de l’ajout de l’action.');
          }}
          className="mt-8 border-t border-slate-200 pt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <h3 className="sm:col-span-2 font-serif text-lg font-semibold">
            Ajouter une initiative vérifiée
          </h3>
          <input
            type="text"
            placeholder="Titre de l’action *"
            value={newAction.title}
            onChange={(e) =>
              setNewAction({ ...newAction, title: e.target.value })
            }
            required
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <input
            type="text"
            placeholder="Date"
            value={newAction.date}
            onChange={(e) =>
              setNewAction({ ...newAction, date: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <input
            type="text"
            placeholder="Lieu"
            value={newAction.location}
            onChange={(e) =>
              setNewAction({ ...newAction, location: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <select
            value={newAction.domainId}
            onChange={(e) =>
              setNewAction({
                ...newAction,
                domainId: e.target.value as ActionDomainId,
              })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          >
            {domainOptions.map((dom) => (
              <option key={dom.id} value={dom.id}>
                {dom.name}
              </option>
            ))}
          </select>
          <select
            value={newAction.imageUrl}
            onChange={(e) =>
              setNewAction({ ...newAction, imageUrl: e.target.value })
            }
            className="sm:col-span-2 min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          >
            <option value="">Visuel par défaut</option>
            {adminState.media.map((med) => (
              <option key={med.id} value={med.url}>
                Visuel : {med.title}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            placeholder="Résumé"
            value={newAction.summary}
            onChange={(e) =>
              setNewAction({ ...newAction, summary: e.target.value })
            }
            className="sm:col-span-2 min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <textarea
            rows={2}
            placeholder="Objectifs (un par ligne)"
            value={newAction.objectivesText}
            onChange={(e) =>
              setNewAction({ ...newAction, objectivesText: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <input
            type="text"
            placeholder="Participants (séparés par virgules)"
            value={newAction.participantsText}
            onChange={(e) =>
              setNewAction({ ...newAction, participantsText: e.target.value })
            }
            className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
          />
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[38px] w-full sm:w-fit bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
          >
            Ajouter l’action
          </button>
        </form>
      </div>
    );
  }

  return null;
}
