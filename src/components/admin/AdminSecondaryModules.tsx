import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  MailCheck,
  MailOpen,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatFrenchDate } from '../../i18n/locale';
import { apiDelete, apiGet, apiPost, apiPut } from '../../lib/api';
import { copyTextToClipboard } from '../../lib/clipboard';
import { toProposalsCsv, toSubscribersCsv } from '../../shared/adminMetrics';
import { normalizeSearchText } from '../../shared/search';
import type {
  AdminUser,
  AlliageEvent,
  AlmanachProposal,
  ApplicationStatus,
  Article,
  ContactMessage,
  MediaAsset,
  MembershipApplication,
  NewsletterSubscriber,
  PressRelease,
  ProposalStatus,
  RedirectRule,
  SeoSettings,
  SiteSettings,
  UserRole,
} from '../../shared/types';
import {
  canModerateProposals,
  isValidRedirectRule,
  type AdminModuleId,
} from '../../shared/validation';

export interface AdminSecondaryState {
  user: AdminUser;
  siteSettings: SiteSettings | null;
  seoSettings: SeoSettings | null;
  articles: Article[];
  proposals: AlmanachProposal[];
  events: AlliageEvent[];
  pressReleases: PressRelease[];
  applications: MembershipApplication[];
  contacts: ContactMessage[];
  subscribers: NewsletterSubscriber[];
  media: MediaAsset[];
  users: AdminUser[];
}

interface AdminSecondaryModulesProps {
  activeModule: AdminModuleId;
  focusItemId?: string | null;
  onClearFocusItem?: () => void;
  role: UserRole;
  adminState: AdminSecondaryState;
  setAdminState: (updater: (prev: AdminSecondaryState) => AdminSecondaryState) => void;
  loadAdmin: () => Promise<void>;
  onDataChanged: () => Promise<void>;
  onNavigate: (to: string) => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function AdminSecondaryModules({
  activeModule,
  focusItemId,
  onClearFocusItem,
  role,
  adminState,
  setAdminState,
  loadAdmin,
  onDataChanged,
  onNavigate,
  notify,
}: AdminSecondaryModulesProps) {
  // Proposals
  const [proposalFilter, setProposalFilter] = useState<string>('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [proposalNotes, setProposalNotes] = useState<Record<string, string>>({});
  const [proposalObjectives, setProposalObjectives] = useState<
    Record<string, string>
  >({});

  // Events
  const [eventFilter, setEventFilter] = useState<'all' | 'upcoming' | 'past'>(
    'all'
  );
  const [editingEvent, setEditingEvent] = useState<AlliageEvent | null>(null);
  const [newEvent, setNewEvent] = useState({
    title: '',
    type: 'Conférence' as AlliageEvent['type'],
    date: '',
    displayDate: '',
    location: '',
    description: '',
    imageUrl: '',
    registrationUrl: '',
    report: '',
    isPast: false,
  });

  // Press
  const [editingPress, setEditingPress] = useState<PressRelease | null>(null);
  const [newPress, setNewPress] = useState({
    title: '',
    date: '',
    category: 'Communiqué officiel' as PressRelease['category'],
    summary: '',
    content: '',
  });

  // Applications & Contacts
  const [appStatusFilter, setAppStatusFilter] = useState<string>('Toutes');
  const [appNotes, setAppNotes] = useState<Record<string, string>>({});
  const [unreadOnly, setUnreadOnly] = useState(false);

  // Subscribers
  const [subscriberSearch, setSubscriberSearch] = useState('');

  // Media
  const [newMedia, setNewMedia] = useState({
    title: '',
    alt: '',
    url: '',
    dataUrl: '',
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // SEO Redirects
  const [newRedirect, setNewRedirect] = useState({
    fromPath: '',
    toPath: '',
    statusCode: 301 as 301 | 302,
  });

  // Users
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'Éditeur' as UserRole,
    password: '',
  });

  useEffect(() => {
    if (!focusItemId) return;
    if (activeModule === 'events') {
      const target = adminState.events.find(
        (ev) => ev.id === focusItemId || ev.slug === focusItemId
      );
      if (target) setEditingEvent(target);
      onClearFocusItem?.();
    } else if (activeModule === 'press') {
      const target = adminState.pressReleases.find((pr) => pr.id === focusItemId);
      if (target) setEditingPress(target);
      onClearFocusItem?.();
    } else if (activeModule === 'proposals') {
      const target = adminState.proposals.find(
        (p) => p.id === focusItemId || p.slug === focusItemId
      );
      if (target) {
        setProposalFilter('Tous');
        setSearchQuery('');
        setTimeout(() => {
          document
            .getElementById(`cms-prop-${target.id}`)
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
      }
      onClearFocusItem?.();
    }
  }, [
    activeModule,
    focusItemId,
    adminState.events,
    adminState.pressReleases,
    adminState.proposals,
    onClearFocusItem,
  ]);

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

  const handleProposalUpdate = async (
    id: string,
    payload: {
      status?: ProposalStatus;
      adminNotes?: string;
      objectives?: string[];
    }
  ) => {
    await runMutation(async () => {
      await apiPut(`/api/admin/proposals/${id}`, payload);
      notify(
        payload.status
          ? `Statut mis à jour : ${payload.status}`
          : 'Dossier mis à jour.'
      );
      await loadAdmin();
      await onDataChanged();
    }, 'Erreur lors de la mise à jour de la proposition.');
  };

  const handleMediaFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      notify('Le fichier dépasse la limite de 3 Mo.', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setNewMedia((prev) => ({
        ...prev,
        title: prev.title || file.name.replace(/\.[^.]+$/, ''),
        alt: prev.alt || file.name.replace(/\.[^.]+$/, ''),
        dataUrl: result,
        url: '',
      }));
    };
    reader.readAsDataURL(file);
  };

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  /* 8. ALMANACH PROPOSALS WORKFLOW */
  if (activeModule === 'proposals') {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
              Propositions de L’Almanach ({adminState.proposals.length})
            </h2>
            <p className="mt-1 text-xs text-[#4A5060]">
              Les propositions passées au statut « Publiée » apparaissent
              automatiquement sur L’Almanach public.
            </p>
          </div>
          <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
            {adminState.proposals.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  downloadBlob(
                    toProposalsCsv(adminState.proposals),
                    `alliage-almanach-${new Date().toISOString().slice(0, 10)}.csv`,
                    'text/csv;charset=utf-8;'
                  );
                  notify('Export CSV de L’Almanach téléchargé.');
                }}
                className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exporter CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/almanach')}
              className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
            >
              <span>Voir L’Almanach</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <input
              type="search"
              placeholder="Filtrer par mot-clé..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
            />
            <select
              value={proposalFilter}
              onChange={(e) => setProposalFilter(e.target.value)}
              className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
            >
              <option value="Tous">Tous les statuts</option>
              <option value="Reçue">Reçue</option>
              <option value="En cours d'examen">En cours d’examen</option>
              <option value="Retenue">Retenue</option>
              <option value="Publiée">Publiée</option>
              <option value="Non retenue">Non retenue</option>
            </select>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {adminState.proposals
            .filter((p) => {
              const q = normalizeSearchText(searchQuery);
              return (
                (proposalFilter === 'Tous' || p.status === proposalFilter) &&
                (!q ||
                  normalizeSearchText(
                    `${p.title} ${p.firstName} ${p.city} ${p.description}`
                  ).includes(q))
              );
            })
            .map((prop) => {
              const noteVal =
                proposalNotes[prop.id] !== undefined
                  ? proposalNotes[prop.id]
                  : prop.adminNotes || '';
              const objVal =
                proposalObjectives[prop.id] !== undefined
                  ? proposalObjectives[prop.id]
                  : (prop.objectives || []).join('\n');
              return (
                <article
                  key={prop.id}
                  id={`cms-prop-${prop.id}`}
                  className="border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#4A5060] break-words">
                        {prop.category} · {prop.firstName} ({prop.city}) ·{' '}
                        <span className="font-mono break-all">
                          {prop.email || 'Anonyme'}
                        </span>
                      </p>
                      <h3 className="mt-1 font-serif text-lg font-semibold text-[#090C14]">
                        {prop.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {prop.status === 'Publiée' && (
                        <button
                          type="button"
                          onClick={() => onNavigate(`/almanach/${prop.slug}`)}
                          className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border border-slate-300 px-3 py-1 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
                        >
                          <span>Voir en ligne</span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      )}
                      <span className="border border-slate-300 px-2.5 py-1 text-xs font-medium text-[#090C14]">
                        {prop.status}
                      </span>
                      {canModerateProposals(role) && (
                        <button
                          type="button"
                          onClick={() =>
                            runMutation(async () => {
                              await apiDelete(`/api/admin/proposals/${prop.id}`);
                              notify('Proposition supprimée.');
                              await loadAdmin();
                              await onDataChanged();
                            }, 'Erreur lors de la suppression de la proposition.')
                          }
                          title="Supprimer la proposition"
                          className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-0 items-center justify-center border border-slate-300 px-2.5 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                        >
                          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-[#4A5060]">{prop.description}</p>
                  <p className="text-xs text-[#292524]">
                    <strong>Impact attendu :</strong> {prop.expectedImpact}
                  </p>

                  {canModerateProposals(role) && (
                    <div className="space-y-3 border-t border-slate-100 pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-[#4A5060] mr-1">
                          Statut :
                        </span>
                        {(
                          [
                            'Reçue',
                            "En cours d'examen",
                            'Retenue',
                            'Publiée',
                            'Non retenue',
                          ] as ProposalStatus[]
                        ).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              handleProposalUpdate(prop.id, {
                                status: st,
                                adminNotes: noteVal,
                                objectives: objVal
                                  .split('\n')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              })
                            }
                            className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 text-xs font-medium border ${
                              prop.status === st
                                ? 'border-[#04762D] bg-[#04762D] text-white'
                                : 'border-slate-300 bg-white text-[#090C14] hover:bg-slate-50'
                            }`}
                          >
                            {st === "En cours d'examen" ? 'En cours d’examen' : st}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Note interne du comité..."
                          value={noteVal}
                          onChange={(e) =>
                            setProposalNotes((prev) => ({
                              ...prev,
                              [prop.id]: e.target.value,
                            }))
                          }
                          className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
                        />
                        <textarea
                          rows={1}
                          placeholder="Objectifs clés (un par ligne, visibles si publiée)"
                          value={objVal}
                          onChange={(e) =>
                            setProposalObjectives((prev) => ({
                              ...prev,
                              [prop.id]: e.target.value,
                            }))
                          }
                          className="min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleProposalUpdate(prop.id, {
                            adminNotes: noteVal,
                            objectives: objVal
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        className="min-h-[44px] sm:min-h-[34px] w-full sm:w-auto border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                      >
                        Enregistrer note &amp; objectifs
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
        </div>
      </div>
    );
  }

  /* 9. EVENTS */
  if (activeModule === 'events') {
    const filteredEvents = adminState.events.filter((ev) => {
      if (eventFilter === 'upcoming') return !ev.isPast;
      if (eventFilter === 'past') return ev.isPast;
      return true;
    });

    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Événements ({adminState.events.length})
          </h2>
          <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
            <select
              value={eventFilter}
              onChange={(e) =>
                setEventFilter(e.target.value as 'all' | 'upcoming' | 'past')
              }
              className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
            >
              <option value="all">Tous</option>
              <option value="upcoming">À venir</option>
              <option value="past">Passés (archives)</option>
            </select>
            <button
              type="button"
              onClick={() => onNavigate('/evenements')}
              className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
            >
              <span>Voir l’agenda public</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {filteredEvents.map((ev) => (
            <li key={ev.id} className="py-4 text-sm">
              {editingEvent?.id === ev.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runMutation(async () => {
                      await apiPut(`/api/admin/events/${ev.id}`, editingEvent);
                      setEditingEvent(null);
                      notify('Événement mis à jour.');
                      await loadAdmin();
                      await onDataChanged();
                    }, 'Erreur lors de la mise à jour de l’événement.');
                  }}
                  className="grid grid-cols-1 gap-3 bg-[#F7F8FA] p-4 sm:grid-cols-2"
                >
                  <input
                    type="text"
                    value={editingEvent.title}
                    onChange={(e) =>
                      setEditingEvent({ ...editingEvent, title: e.target.value })
                    }
                    required
                    placeholder="Titre *"
                    className="border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  />
                  <input
                    type="date"
                    value={editingEvent.date}
                    onChange={(e) =>
                      setEditingEvent({
                        ...editingEvent,
                        date: e.target.value,
                        displayDate: formatFrenchDate(e.target.value),
                      })
                    }
                    required
                    className="border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  />
                  <input
                    type="text"
                    value={editingEvent.location}
                    onChange={(e) =>
                      setEditingEvent({
                        ...editingEvent,
                        location: e.target.value,
                      })
                    }
                    placeholder="Lieu"
                    className="border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  />
                  <select
                    value={editingEvent.type}
                    onChange={(e) =>
                      setEditingEvent({
                        ...editingEvent,
                        type: e.target.value as AlliageEvent['type'],
                      })
                    }
                    className="border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  >
                    <option value="Conférence">Conférence</option>
                    <option value="Rencontre">Rencontre</option>
                    <option value="Participation institutionnelle">
                      Participation institutionnelle
                    </option>
                    <option value="Activité culturelle">
                      Activité culturelle
                    </option>
                  </select>
                  <select
                    value={editingEvent.imageUrl}
                    onChange={(e) =>
                      setEditingEvent({
                        ...editingEvent,
                        imageUrl: e.target.value,
                      })
                    }
                    className="sm:col-span-2 border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  >
                    <option value="">Visuel par défaut</option>
                    {adminState.media.map((med) => (
                      <option key={med.id} value={med.url}>
                        Visuel : {med.title}
                      </option>
                    ))}
                    {editingEvent.imageUrl &&
                      !adminState.media.some(
                        (med) => med.url === editingEvent.imageUrl
                      ) && (
                        <option value={editingEvent.imageUrl}>
                          {editingEvent.imageUrl}
                        </option>
                      )}
                  </select>
                  <input
                    type="text"
                    value={editingEvent.registrationUrl || ''}
                    onChange={(e) =>
                      setEditingEvent({
                        ...editingEvent,
                        registrationUrl: e.target.value,
                      })
                    }
                    placeholder="Lien d’inscription (optionnel)"
                    className="sm:col-span-2 border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  />
                  <textarea
                    rows={2}
                    value={editingEvent.description}
                    onChange={(e) =>
                      setEditingEvent({
                        ...editingEvent,
                        description: e.target.value,
                      })
                    }
                    placeholder="Description"
                    className="sm:col-span-2 border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  />
                  <textarea
                    rows={2}
                    value={editingEvent.report || ''}
                    onChange={(e) =>
                      setEditingEvent({
                        ...editingEvent,
                        report: e.target.value,
                      })
                    }
                    placeholder="Compte rendu / synthèse (pour événements passés)"
                    className="sm:col-span-2 border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  />
                  <label className="flex min-h-[44px] sm:min-h-0 cursor-pointer items-center gap-2.5 text-xs">
                    <input
                      type="checkbox"
                      checked={editingEvent.isPast}
                      onChange={(e) =>
                        setEditingEvent({
                          ...editingEvent,
                          isPast: e.target.checked,
                        })
                      }
                      className="h-5 w-5 sm:h-4 sm:w-4 accent-[#074FA9]"
                    />
                    Classer dans les archives (Passés)
                  </label>
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingEvent(null)}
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
                    <p className="font-medium text-[#090C14]">
                      {ev.title}{' '}
                      <span className="text-xs font-normal text-[#074FA9]">
                        · {ev.type}
                      </span>
                    </p>
                    <p className="text-xs text-[#4A5060]">
                      {ev.displayDate} · {ev.location} ·{' '}
                      {ev.isPast ? 'Archive (Passé)' : 'À venir'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/evenements/${ev.slug}`)}
                      className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border border-slate-300 px-3 py-1 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
                    >
                      <span>Voir</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingEvent(ev)}
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(async () => {
                          await apiDelete(`/api/admin/events/${ev.id}`);
                          notify('Événement supprimé.');
                          await loadAdmin();
                          await onDataChanged();
                        }, 'Erreur lors de la suppression de l’événement.')
                      }
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1 text-xs text-[#C40406] hover:bg-slate-50"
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
              await apiPost('/api/admin/events', newEvent);
              setNewEvent({
                title: '',
                type: 'Conférence',
                date: '',
                displayDate: '',
                location: '',
                description: '',
                imageUrl: '',
                registrationUrl: '',
                report: '',
                isPast: false,
              });
              notify('Événement ajouté.');
              await loadAdmin();
              await onDataChanged();
            }, 'Erreur lors de la création de l’événement.');
          }}
          className="mt-8 border-t border-slate-200 pt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <h3 className="sm:col-span-2 font-serif text-lg font-semibold">
            Créer un événement
          </h3>
          <input
            type="text"
            placeholder="Titre *"
            value={newEvent.title}
            onChange={(e) =>
              setNewEvent({ ...newEvent, title: e.target.value })
            }
            required
            className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <input
            type="date"
            value={newEvent.date}
            onChange={(e) =>
              setNewEvent({
                ...newEvent,
                date: e.target.value,
                displayDate: formatFrenchDate(e.target.value),
              })
            }
            required
            className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <input
            type="text"
            placeholder="Lieu"
            value={newEvent.location}
            onChange={(e) =>
              setNewEvent({ ...newEvent, location: e.target.value })
            }
            className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <select
            value={newEvent.type}
            onChange={(e) =>
              setNewEvent({
                ...newEvent,
                type: e.target.value as AlliageEvent['type'],
              })
            }
            className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          >
            <option value="Conférence">Conférence</option>
            <option value="Rencontre">Rencontre</option>
            <option value="Participation institutionnelle">
              Participation institutionnelle
            </option>
            <option value="Activité culturelle">Activité culturelle</option>
          </select>
          <select
            value={newEvent.imageUrl}
            onChange={(e) =>
              setNewEvent({ ...newEvent, imageUrl: e.target.value })
            }
            className="sm:col-span-2 border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          >
            <option value="">Visuel par défaut</option>
            {adminState.media.map((med) => (
              <option key={med.id} value={med.url}>
                Visuel : {med.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="URL d’inscription (optionnel)"
            value={newEvent.registrationUrl}
            onChange={(e) =>
              setNewEvent({ ...newEvent, registrationUrl: e.target.value })
            }
            className="sm:col-span-2 border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <textarea
            rows={2}
            placeholder="Description"
            value={newEvent.description}
            onChange={(e) =>
              setNewEvent({ ...newEvent, description: e.target.value })
            }
            className="sm:col-span-2 border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <label className="flex min-h-[44px] sm:min-h-0 cursor-pointer items-center gap-2.5 text-xs">
            <input
              type="checkbox"
              checked={newEvent.isPast}
              onChange={(e) =>
                setNewEvent({ ...newEvent, isPast: e.target.checked })
              }
              className="h-5 w-5 sm:h-4 sm:w-4 accent-[#074FA9]"
            />
            Classer dans les archives (Passés)
          </label>
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[38px] w-full sm:w-fit bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
          >
            Enregistrer l’événement
          </button>
        </form>
      </div>
    );
  }

  /* 10. PRESS RELEASES */
  if (activeModule === 'press') {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Communiqués de presse ({adminState.pressReleases.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/espace-presse')}
            className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
          >
            <span>Voir l’Espace presse</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>

        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {adminState.pressReleases.map((pr) => (
            <li key={pr.id} className="py-4">
              {editingPress?.id === pr.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runMutation(async () => {
                      await apiPut(`/api/admin/press/${pr.id}`, editingPress);
                      setEditingPress(null);
                      notify('Communiqué mis à jour.');
                      await loadAdmin();
                      await onDataChanged();
                    }, 'Erreur lors de la mise à jour du communiqué.');
                  }}
                  className="space-y-3 bg-[#F7F8FA] p-4"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={editingPress.title}
                      onChange={(e) =>
                        setEditingPress({ ...editingPress, title: e.target.value })
                      }
                      required
                      placeholder="Titre *"
                      className="border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                    />
                    <input
                      type="text"
                      value={editingPress.date}
                      onChange={(e) =>
                        setEditingPress({ ...editingPress, date: e.target.value })
                      }
                      placeholder="Date affichée"
                      className="border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                    />
                  </div>
                  <select
                    value={editingPress.category}
                    onChange={(e) =>
                      setEditingPress({
                        ...editingPress,
                        category: e.target.value as PressRelease['category'],
                      })
                    }
                    className="w-full border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  >
                    <option value="Communiqué officiel">Communiqué officiel</option>
                    <option value="Annonce institutionnelle">
                      Annonce institutionnelle
                    </option>
                  </select>
                  <input
                    type="text"
                    value={editingPress.summary}
                    onChange={(e) =>
                      setEditingPress({
                        ...editingPress,
                        summary: e.target.value,
                      })
                    }
                    placeholder="Synthèse"
                    className="w-full border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  />
                  <textarea
                    rows={3}
                    value={editingPress.content}
                    onChange={(e) =>
                      setEditingPress({
                        ...editingPress,
                        content: e.target.value,
                      })
                    }
                    required
                    placeholder="Contenu officiel *"
                    className="w-full border border-slate-300 bg-white px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingPress(null)}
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
                      {pr.title}
                    </p>
                    <p className="text-xs text-[#4A5060]">
                      {pr.date} · {pr.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingPress(pr)}
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(async () => {
                          await apiDelete(`/api/admin/press/${pr.id}`);
                          notify('Communiqué supprimé.');
                          await loadAdmin();
                          await onDataChanged();
                        }, 'Erreur lors de la suppression du communiqué.')
                      }
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1 text-xs text-[#C40406] hover:bg-slate-50"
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
              await apiPost('/api/admin/press', newPress);
              setNewPress({
                title: '',
                date: '',
                category: 'Communiqué officiel',
                summary: '',
                content: '',
              });
              notify('Communiqué publié.');
              await loadAdmin();
              await onDataChanged();
            }, 'Erreur lors de la publication du communiqué.');
          }}
          className="mt-6 space-y-3 border-t border-slate-200 pt-6"
        >
          <h3 className="font-serif text-lg font-semibold">
            Publier un nouveau communiqué
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Titre du communiqué *"
              value={newPress.title}
              onChange={(e) =>
                setNewPress({ ...newPress, title: e.target.value })
              }
              required
              className="sm:col-span-2 border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
            />
            <input
              type="text"
              placeholder="Date (ex. 12 novembre 2026)"
              value={newPress.date}
              onChange={(e) =>
                setNewPress({ ...newPress, date: e.target.value })
              }
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={newPress.category}
              onChange={(e) =>
                setNewPress({
                  ...newPress,
                  category: e.target.value as PressRelease['category'],
                })
              }
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
            >
              <option value="Communiqué officiel">Communiqué officiel</option>
              <option value="Annonce institutionnelle">
                Annonce institutionnelle
              </option>
            </select>
            <input
              type="text"
              placeholder="Synthèse courte"
              value={newPress.summary}
              onChange={(e) =>
                setNewPress({ ...newPress, summary: e.target.value })
              }
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
            />
          </div>
          <textarea
            rows={3}
            placeholder="Contenu officiel *"
            value={newPress.content}
            onChange={(e) =>
              setNewPress({ ...newPress, content: e.target.value })
            }
            required
            className="w-full border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[38px] w-full sm:w-fit bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
          >
            Publier le communiqué
          </button>
        </form>
      </div>
    );
  }

  /* 11. APPLICATIONS & CONTACTS */
  if (activeModule === 'applications') {
    const unreadCount = adminState.contacts.filter((c) => !c.read).length;
    const filteredApps = adminState.applications.filter(
      (app) => appStatusFilter === 'Toutes' || app.status === appStatusFilter
    );
    const filteredContacts = adminState.contacts.filter(
      (c) => !unreadOnly || !c.read
    );

    return (
      <div className="space-y-10">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
              Candidatures d’adhésion ({adminState.applications.length})
            </h2>
            <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
              <select
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value)}
                className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
              >
                <option value="Toutes">Tous les statuts</option>
                <option value="Reçue">Reçue</option>
                <option value="En cours d'examen">En cours d’examen</option>
                <option value="Entretien">Entretien</option>
                <option value="Acceptée">Acceptée</option>
                <option value="Non retenue">Non retenue</option>
              </select>
              <button
                type="button"
                onClick={() => onNavigate('/rejoindre')}
                className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
              >
                <span>Voir page Rejoindre</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {filteredApps.length === 0 ? (
            <p className="mt-4 text-sm text-[#4A5060]">
              Aucune candidature correspondante.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {filteredApps.map((app) => {
                const noteVal =
                  appNotes[app.id] !== undefined
                    ? appNotes[app.id]
                    : app.adminNotes || '';
                return (
                  <div
                    key={app.id}
                    className="border border-slate-200 p-4 space-y-2 text-sm"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="font-semibold text-[#090C14]">
                        {app.fullName} ({app.city})
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#074FA9]">
                          {app.status}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            runMutation(async () => {
                              await apiDelete(`/api/admin/applications/${app.id}`);
                              notify('Candidature supprimée.');
                              await loadAdmin();
                            }, 'Erreur lors de la suppression de la candidature.')
                          }
                          title="Supprimer la candidature"
                          className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-0 items-center justify-center border border-slate-300 px-2.5 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                        >
                          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#4A5060] break-words">
                      <span className="break-all">{app.email}</span> · {app.activity} · Expertise : {app.expertise}{' '}
                      · Disponibilité : {app.availability}
                    </p>
                    <p className="text-xs text-[#292524]">
                      <strong>Motivation :</strong> {app.motivation}
                    </p>
                    <p className="text-xs text-[#292524]">
                      <strong>Contribution :</strong> {app.contribution}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {(
                        [
                          'Reçue',
                          "En cours d'examen",
                          'Entretien',
                          'Acceptée',
                          'Non retenue',
                        ] as ApplicationStatus[]
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            runMutation(async () => {
                              await apiPut(`/api/admin/applications/${app.id}`, {
                                status: st,
                                adminNotes: noteVal,
                              });
                              notify(`Candidature mise à jour : ${st}`);
                              await loadAdmin();
                            }, 'Erreur lors de la mise à jour de la candidature.')
                          }
                          className={`min-h-[44px] sm:min-h-[34px] border px-3 py-1 text-xs ${
                            app.status === st
                              ? 'border-[#074FA9] bg-[#074FA9] text-white'
                              : 'border-slate-300'
                          }`}
                        >
                          {st === "En cours d'examen" ? 'En cours d’examen' : st}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                      <input
                        type="text"
                        placeholder="Note interne sur la candidature..."
                        value={noteVal}
                        onChange={(e) =>
                          setAppNotes((prev) => ({
                            ...prev,
                            [app.id]: e.target.value,
                          }))
                        }
                        className="w-full sm:flex-1 min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          runMutation(async () => {
                            await apiPut(`/api/admin/applications/${app.id}`, {
                              adminNotes: noteVal,
                            });
                            notify('Note de candidature enregistrée.');
                            await loadAdmin();
                          }, 'Erreur lors de la sauvegarde de la note.')
                        }
                        className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                      >
                        Enregistrer la note
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="font-serif text-xl font-semibold text-[#090C14]">
              Messages reçus ({adminState.contacts.length}
              {unreadCount > 0 ? ` · ${unreadCount} non lu(s)` : ''})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-[44px] sm:min-h-0 cursor-pointer items-center gap-2 text-xs text-[#4A5060] pr-1">
                <input
                  type="checkbox"
                  checked={unreadOnly}
                  onChange={(e) => setUnreadOnly(e.target.checked)}
                  className="h-5 w-5 sm:h-4 sm:w-4 accent-[#074FA9]"
                />
                Non lus uniquement
              </label>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    runMutation(async () => {
                      await Promise.all(
                        adminState.contacts
                          .filter((c) => !c.read)
                          .map((c) =>
                            apiPut(`/api/admin/contacts/${c.id}`, { read: true })
                          )
                      );
                      notify('Tous les messages ont été marqués comme lus.');
                      await loadAdmin();
                    }, 'Erreur lors du marquage des messages.')
                  }
                  className="min-h-[44px] sm:min-h-[34px] border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                >
                  Tout marquer lu
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
              >
                <span>Voir page Contact</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          {filteredContacts.length === 0 ? (
            <p className="mt-3 text-sm text-[#4A5060]">
              Aucun message à afficher.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredContacts.map((c) => (
                <div
                  key={c.id}
                  className={`border p-4 text-xs ${
                    c.read
                      ? 'border-slate-200 bg-white'
                      : 'border-[#074FA9] bg-[#F7F8FA]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#090C14] break-words">
                        {c.subject} — {c.name} (<span className="break-all">{c.email}</span>)
                      </p>
                      <p className="mt-1 text-[#4A5060] leading-relaxed">
                        {c.message}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          runMutation(async () => {
                            await apiPut(`/api/admin/contacts/${c.id}`, {
                              read: !c.read,
                            });
                            notify(
                              c.read
                                ? 'Message marqué comme non lu.'
                                : 'Message marqué comme lu.'
                            );
                            await loadAdmin();
                          }, 'Erreur lors de la mise à jour du message.')
                        }
                        className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-[#090C14] hover:bg-slate-50"
                      >
                        {c.read ? (
                          <>
                            <MailOpen className="h-3.5 w-3.5" />
                            <span>Non lu</span>
                          </>
                        ) : (
                          <>
                            <MailCheck className="h-3.5 w-3.5 text-[#04762D]" />
                            <span>Marquer lu</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runMutation(async () => {
                            await apiDelete(`/api/admin/contacts/${c.id}`);
                            notify('Message supprimé.');
                            await loadAdmin();
                          }, 'Erreur lors de la suppression du message.')
                        }
                        className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border border-slate-300 bg-white px-3 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Supprimer</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* 12. SUBSCRIBERS */
  if (activeModule === 'subscribers') {
    const q = normalizeSearchText(subscriberSearch);
    const filteredSubs = adminState.subscribers.filter(
      (s) => !q || normalizeSearchText(s.email).includes(q)
    );
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Abonnés à la newsletter ({adminState.subscribers.length})
          </h2>
          <div className="flex w-full sm:w-auto flex-wrap items-center gap-2">
            <input
              type="search"
              placeholder="Filtrer par e-mail..."
              value={subscriberSearch}
              onChange={(e) => setSubscriberSearch(e.target.value)}
              className="min-h-[44px] sm:min-h-[36px] w-full sm:w-auto border border-slate-300 px-3 py-1.5 text-base sm:text-xs"
            />
            {adminState.subscribers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  downloadBlob(
                    toSubscribersCsv(adminState.subscribers),
                    `alliage-abonnes-${new Date().toISOString().slice(0, 10)}.csv`,
                    'text/csv;charset=utf-8;'
                  );
                  notify('Export CSV des abonnés téléchargé.');
                }}
                className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#090C14] hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exporter CSV</span>
              </button>
            )}
          </div>
        </div>
        {filteredSubs.length === 0 ? (
          <p className="mt-4 text-sm text-[#4A5060]">
            Aucun abonné enregistré pour le moment.
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200 text-sm">
            {filteredSubs.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs text-[#090C14] break-all">
                    {s.email}
                  </span>
                  <span className="ml-3 text-[11px] text-[#4A5060]">
                    {s.createdAt.slice(0, 10)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-[#04762D]">
                    Consentement vérifié
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      runMutation(async () => {
                        await apiDelete(`/api/admin/subscribers/${s.id}`);
                        notify('Abonné supprimé (RGPD).');
                        await loadAdmin();
                      }, 'Erreur lors de la suppression de l’abonné.')
                    }
                    className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1 text-xs text-[#C40406] hover:bg-slate-50"
                  >
                    Supprimer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  /* 13. MEDIA LIBRARY */
  if (activeModule === 'media') {
    return (
      <div>
        <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
          Médiathèque ({adminState.media.length})
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
          {adminState.media.map((m) => (
            <div key={m.id} className="border border-slate-200 p-2 flex flex-col">
              <img
                src={m.url}
                alt={m.alt}
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
              <p className="mt-2 truncate text-xs font-medium text-[#090C14]">
                {m.title}
              </p>
              <p className="truncate font-mono text-[10px] text-[#4A5060]">
                {m.url}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyTextToClipboard(m.url);
                    if (ok) {
                      setCopiedId(m.id);
                      setTimeout(() => setCopiedId(null), 1800);
                    } else {
                      notify(`URL : ${m.url}`);
                    }
                  }}
                  className="inline-flex min-h-[44px] sm:min-h-[32px] items-center gap-1.5 text-xs sm:text-[11px] font-medium text-[#074FA9] hover:underline"
                >
                  {copiedId === m.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 sm:h-3 sm:w-3 text-[#04762D]" />
                      <span>Copiée</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                      <span>Copier URL</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runMutation(async () => {
                      await apiDelete(`/api/admin/media/${m.id}`);
                      notify('Média supprimé.');
                      await loadAdmin();
                      await onDataChanged();
                    }, 'Erreur lors de la suppression du média.')
                  }
                  className="inline-flex min-h-[44px] sm:min-h-[32px] items-center text-xs sm:text-[11px] text-[#C40406] hover:underline"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runMutation(async () => {
              await apiPost('/api/admin/media', newMedia);
              setNewMedia({ title: '', alt: '', url: '', dataUrl: '' });
              notify('Média ajouté à la médiathèque.');
              await loadAdmin();
              await onDataChanged();
            }, 'Impossible d’ajouter ce média.');
          }}
          className="mt-8 border-t border-slate-200 pt-6 space-y-4"
        >
          <h3 className="font-serif text-lg font-semibold">
            Téléverser ou référencer un visuel
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Titre du média *"
              value={newMedia.title}
              onChange={(e) =>
                setNewMedia({ ...newMedia, title: e.target.value })
              }
              required
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
            />
            <input
              type="text"
              placeholder="Texte alternatif (alt)"
              value={newMedia.alt}
              onChange={(e) =>
                setNewMedia({ ...newMedia, alt: e.target.value })
              }
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
            />
            <input
              type="text"
              placeholder="Chemin ou URL (si sans fichier)"
              value={newMedia.url}
              onChange={(e) =>
                setNewMedia({ ...newMedia, url: e.target.value, dataUrl: '' })
              }
              required={!newMedia.dataUrl}
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-[44px] w-full sm:w-auto justify-center sm:justify-start cursor-pointer items-center gap-2 border border-slate-300 bg-[#F7F8FA] px-3.5 py-2 text-xs font-medium text-[#090C14] hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5 text-[#074FA9]" />
              <span>
                {newMedia.dataUrl
                  ? 'Fichier image prêt à l’envoi'
                  : 'Importer un fichier (PNG, JPG, WebP, SVG)'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleMediaFileChange}
                className="sr-only"
              />
            </label>
            <button
              type="submit"
              className="min-h-[44px] sm:min-h-[38px] w-full sm:w-auto bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
            >
              Ajouter à la médiathèque
            </button>
          </div>
        </form>
      </div>
    );
  }

  /* 14. SEO SETTINGS */
  if (activeModule === 'seo' && adminState.seoSettings) {
    const seo = adminState.seoSettings;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
            Paramètres SEO &amp; Redirections
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
            >
              <span>sitemap.xml</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 border border-slate-300 px-3 py-1.5 text-xs font-medium text-[#074FA9] hover:bg-slate-50"
            >
              <span>robots.txt</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium">
              URL canonique de référence
            </label>
            <input
              type="text"
              value={seo.canonicalBaseUrl}
              onChange={(e) =>
                setAdminState((prev) => ({
                  ...prev,
                  seoSettings: {
                    ...prev.seoSettings!,
                    canonicalBaseUrl: e.target.value,
                  },
                }))
              }
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">
              Titre SEO par défaut
            </label>
            <input
              type="text"
              value={seo.defaultTitle}
              onChange={(e) =>
                setAdminState((prev) => ({
                  ...prev,
                  seoSettings: {
                    ...prev.seoSettings!,
                    defaultTitle: e.target.value,
                  },
                }))
              }
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">
              Meta description par défaut
            </label>
            <textarea
              rows={2}
              value={seo.defaultDescription}
              onChange={(e) =>
                setAdminState((prev) => ({
                  ...prev,
                  seoSettings: {
                    ...prev.seoSettings!,
                    defaultDescription: e.target.value,
                  },
                }))
              }
              className="mt-1 w-full border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              runMutation(async () => {
                await apiPut('/api/admin/seo', adminState.seoSettings);
                notify('Paramètres SEO enregistrés.');
                await onDataChanged();
              }, 'Erreur lors de la sauvegarde SEO.')
            }
            className="min-h-[44px] sm:min-h-[38px] w-full sm:w-auto bg-[#074FA9] px-5 py-2 text-xs font-medium text-white"
          >
            Enregistrer les paramètres SEO
          </button>
        </div>

        <div className="border-t border-slate-200 pt-6">
          <h3 className="font-serif text-lg font-semibold">
            Redirections actives (compatibilité d’URL)
          </h3>
          <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200 text-xs font-mono">
            {seo.redirects.map((r) => (
              <li
                key={r.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="break-all">
                  {r.fromPath} → {r.toPath}{' '}
                  <span className="text-[#4A5060]">({r.statusCode})</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    runMutation(async () => {
                      const nextRedirects = seo.redirects.filter(
                        (item) => item.id !== r.id
                      );
                      const nextSeo = { ...seo, redirects: nextRedirects };
                      await apiPut('/api/admin/seo', nextSeo);
                      setAdminState((prev) => ({
                        ...prev,
                        seoSettings: nextSeo,
                      }));
                      notify('Redirection supprimée.');
                      await onDataChanged();
                    }, 'Erreur lors de la suppression de la redirection.')
                  }
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center font-sans text-xs text-[#C40406] hover:underline"
                >
                  Supprimer
                </button>
              </li>
            ))}
          </ul>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const rawFrom = newRedirect.fromPath.trim();
              const rawTo = newRedirect.toPath.trim();
              const normalizedFrom = rawFrom.startsWith('/') ? rawFrom : `/${rawFrom}`;
              const normalizedTo =
                rawTo.startsWith('/') ||
                rawTo.startsWith('https://') ||
                rawTo.startsWith('http://')
                  ? rawTo
                  : `/${rawTo}`;
              const rule: RedirectRule = {
                id: `red-${Date.now()}`,
                fromPath: normalizedFrom,
                toPath: normalizedTo,
                statusCode: newRedirect.statusCode,
              };
              if (!isValidRedirectRule(rule)) {
                notify(
                  'Règle de redirection invalide (source /..., destination /... ou https://..., sans boucle).',
                  true
                );
                return;
              }
              runMutation(async () => {
                const nextSeo = {
                  ...seo,
                  redirects: [...seo.redirects, rule],
                };
                await apiPut('/api/admin/seo', nextSeo);
                setAdminState((prev) => ({ ...prev, seoSettings: nextSeo }));
                setNewRedirect({ fromPath: '', toPath: '', statusCode: 301 });
                notify('Redirection ajoutée.');
                await onDataChanged();
              }, 'Erreur lors de l’ajout de la redirection.');
            }}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4"
          >
            <input
              type="text"
              placeholder="Ancien chemin (/ex)"
              value={newRedirect.fromPath}
              onChange={(e) =>
                setNewRedirect({ ...newRedirect, fromPath: e.target.value })
              }
              required
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs font-mono"
            />
            <input
              type="text"
              placeholder="Destination (/cible)"
              value={newRedirect.toPath}
              onChange={(e) =>
                setNewRedirect({ ...newRedirect, toPath: e.target.value })
              }
              required
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs font-mono"
            />
            <select
              value={newRedirect.statusCode}
              onChange={(e) =>
                setNewRedirect({
                  ...newRedirect,
                  statusCode: Number(e.target.value) as 301 | 302,
                })
              }
              className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
            >
              <option value={301}>301 (Permanent)</option>
              <option value={302}>302 (Temporaire)</option>
            </select>
            <button
              type="submit"
              className="min-h-[44px] sm:min-h-[36px] bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
            >
              Ajouter
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* 15. SITE SETTINGS */
  if (activeModule === 'settings' && adminState.siteSettings) {
    const s = adminState.siteSettings;
    const updateSettings = (patch: Partial<SiteSettings>) => {
      setAdminState((prev) => ({
        ...prev,
        siteSettings: prev.siteSettings
          ? { ...prev.siteSettings, ...patch }
          : prev.siteSettings,
      }));
    };
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
              Paramètres généraux du site
            </h2>
            <p className="mt-1 text-xs text-[#4A5060]">
              Ces coordonnées et liens officiels alimentent le pied de page,
              Contact, Espace presse et Mentions légales.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              runMutation(async () => {
                const snapshot = await apiGet('/api/admin/export');
                downloadBlob(
                  JSON.stringify(snapshot, null, 2),
                  `alliage-cms-backup-${new Date().toISOString().slice(0, 10)}.json`,
                  'application/json;charset=utf-8;'
                );
                notify('Sauvegarde JSON du CMS téléchargée.');
              }, 'Erreur lors de l’exportation JSON.')
            }
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#090C14] hover:bg-slate-50"
          >
            <FileJson className="h-3.5 w-3.5 text-[#074FA9]" />
            <span>Télécharger sauvegarde JSON</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium">
              Nom de l’organisation
            </label>
            <input
              type="text"
              value={s.brandName}
              onChange={(e) => updateSettings({ brandName: e.target.value })}
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Slogan</label>
            <input
              type="text"
              value={s.slogan}
              onChange={(e) => updateSettings({ slogan: e.target.value })}
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium">
              Principe fondateur
            </label>
            <input
              type="text"
              value={s.foundingPrinciple}
              onChange={(e) =>
                updateSettings({ foundingPrinciple: e.target.value })
              }
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">E-mail officiel</label>
            <input
              type="email"
              value={s.contactEmail}
              onChange={(e) => updateSettings({ contactEmail: e.target.value })}
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">E-mail presse</label>
            <input
              type="email"
              value={s.pressEmail}
              onChange={(e) => updateSettings({ pressEmail: e.target.value })}
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Téléphone</label>
            <input
              type="text"
              value={s.phone}
              onChange={(e) => updateSettings({ phone: e.target.value })}
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">
              Directeur de la publication
            </label>
            <input
              type="text"
              value={s.publicationDirector}
              onChange={(e) =>
                updateSettings({ publicationDirector: e.target.value })
              }
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">
              Hébergeur / Mentions techniques
            </label>
            <input
              type="text"
              value={s.hostInfo}
              onChange={(e) => updateSettings({ hostInfo: e.target.value })}
              className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-sm"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h3 className="font-serif text-base font-semibold text-[#090C14]">
            Réseaux sociaux officiels
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">LinkedIn</label>
              <input
                type="url"
                value={s.socialLinks.linkedin}
                onChange={(e) =>
                  updateSettings({
                    socialLinks: { ...s.socialLinks, linkedin: e.target.value },
                  })
                }
                className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Instagram</label>
              <input
                type="url"
                value={s.socialLinks.instagram}
                onChange={(e) =>
                  updateSettings({
                    socialLinks: { ...s.socialLinks, instagram: e.target.value },
                  })
                }
                className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Facebook</label>
              <input
                type="url"
                value={s.socialLinks.facebook}
                onChange={(e) =>
                  updateSettings({
                    socialLinks: { ...s.socialLinks, facebook: e.target.value },
                  })
                }
                className="mt-1 w-full min-h-[44px] sm:min-h-[36px] border border-slate-300 px-3 py-2 text-base sm:text-xs"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            runMutation(async () => {
              await apiPut('/api/admin/settings', adminState.siteSettings);
              notify('Paramètres du site enregistrés.');
              await onDataChanged();
            }, 'Erreur lors de la sauvegarde des paramètres.')
          }
          className="min-h-[44px] sm:min-h-[38px] w-full sm:w-auto bg-[#074FA9] px-5 py-2 text-xs font-medium text-white"
        >
          Enregistrer les paramètres du site
        </button>
      </div>
    );
  }

  /* 16. USER PERMISSIONS */
  if (activeModule === 'users') {
    return (
      <div>
        <h2 className="font-serif text-2xl font-semibold text-[#090C14]">
          Utilisateurs et permissions (RBAC)
        </h2>
        <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
          {adminState.users.map((u) => (
            <div key={u.id} className="py-4 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-[#090C14]">{u.name}</p>
                  <p className="font-mono text-xs text-[#4A5060] break-all">{u.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role}
                    disabled={u.id === adminState.user.id}
                    title={
                      u.id === adminState.user.id
                        ? 'Impossible de modifier votre propre compte actif'
                        : 'Modifier le rôle'
                    }
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      runMutation(async () => {
                        await apiPut(`/api/admin/users/${u.id}`, {
                          role: nextRole,
                        });
                        notify('Rôle mis à jour.');
                        await loadAdmin();
                      }, 'Erreur lors de la mise à jour du rôle.');
                    }}
                    className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-2.5 py-1.5 text-base sm:text-xs disabled:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option value="Super administrateur">
                      Super administrateur
                    </option>
                    <option value="Administrateur">Administrateur</option>
                    <option value="Éditeur">Éditeur</option>
                    <option value="Contributeur">Contributeur</option>
                  </select>
                  <button
                    type="button"
                    disabled={u.id === adminState.user.id}
                    title={
                      u.id === adminState.user.id
                        ? 'Impossible de suspendre votre propre session active'
                        : undefined
                    }
                    onClick={() =>
                      runMutation(async () => {
                        await apiPut(`/api/admin/users/${u.id}`, {
                          active: !u.active,
                        });
                        notify(
                          u.active ? 'Compte suspendu.' : 'Compte réactivé.'
                        );
                        await loadAdmin();
                      }, 'Erreur lors de la mise à jour du statut.')
                    }
                    className={`min-h-[44px] sm:min-h-[34px] border px-3 py-1.5 text-xs disabled:opacity-60 disabled:cursor-not-allowed ${
                      u.active
                        ? 'border-[#04762D] text-[#04762D]'
                        : 'border-[#C40406] text-[#C40406]'
                    }`}
                  >
                    {u.active ? 'Actif' : 'Suspendu'}
                  </button>
                  {u.id !== adminState.user.id && (
                    <button
                      type="button"
                      onClick={() =>
                        runMutation(async () => {
                          await apiDelete(`/api/admin/users/${u.id}`);
                          notify('Compte utilisateur supprimé.');
                          await loadAdmin();
                        }, 'Erreur lors de la suppression du compte.')
                      }
                      className="min-h-[44px] sm:min-h-[34px] border border-slate-300 px-3 py-1.5 text-xs text-[#C40406] hover:bg-slate-50"
                    >
                      Supprimer
                    </button>
                  )}
                </div>
              </div>

              {u.role === 'Contributeur' && adminState.articles.length > 0 && (
                <div className="bg-[#F7F8FA] p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4A5060]">
                    Articles assignés à ce contributeur
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {adminState.articles.map((art) => {
                      const assigned =
                        u.assignedArticleIds?.includes(art.id) ?? false;
                      return (
                        <label
                          key={art.id}
                          className="flex min-h-[44px] sm:min-h-[32px] cursor-pointer items-center gap-2.5 text-xs text-[#090C14]"
                        >
                          <input
                            type="checkbox"
                            checked={assigned}
                            onChange={(e) => {
                              const current = u.assignedArticleIds || [];
                              const nextIds = e.target.checked
                                ? [...current, art.id]
                                : current.filter((x) => x !== art.id);
                              runMutation(async () => {
                                await apiPut(`/api/admin/users/${u.id}`, {
                                  assignedArticleIds: nextIds,
                                });
                                notify('Assignation d’article mise à jour.');
                                await loadAdmin();
                              }, 'Erreur lors de la mise à jour de l’assignation.');
                            }}
                            className="h-5 w-5 sm:h-4 sm:w-4 shrink-0 accent-[#074FA9]"
                          />
                          <span className="truncate">{art.title}</span>
                        </label>
                      );
                    })}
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
              await apiPost('/api/admin/users', newUser);
              setNewUser({
                name: '',
                email: '',
                role: 'Éditeur',
                password: '',
              });
              notify('Utilisateur créé.');
              await loadAdmin();
            }, 'Erreur lors de la création de l’utilisateur.');
          }}
          className="mt-8 border-t border-slate-200 pt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <h3 className="sm:col-span-2 font-serif text-lg font-semibold">
            Créer un accès administrateur ou éditorial
          </h3>
          <input
            type="text"
            placeholder="Nom *"
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            required
            className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <input
            type="email"
            placeholder="E-mail *"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            required
            className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <select
            value={newUser.role}
            onChange={(e) =>
              setNewUser({ ...newUser, role: e.target.value as UserRole })
            }
            className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          >
            <option value="Super administrateur">Super administrateur</option>
            <option value="Administrateur">Administrateur</option>
            <option value="Éditeur">Éditeur</option>
            <option value="Contributeur">Contributeur</option>
          </select>
          <input
            type="password"
            placeholder="Mot de passe provisoire *"
            value={newUser.password}
            onChange={(e) =>
              setNewUser({ ...newUser, password: e.target.value })
            }
            required
            className="border border-slate-300 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-base sm:text-xs"
          />
          <button
            type="submit"
            className="min-h-[44px] sm:min-h-[38px] w-full sm:w-fit bg-[#074FA9] px-4 py-2 text-xs font-medium text-white"
          >
            Créer le compte
          </button>
        </form>
      </div>
    );
  }

  return null;
}
