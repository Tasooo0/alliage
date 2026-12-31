import { ArrowUpRight, Clock } from 'lucide-react';
import {
  buildDomainBreakdown,
  buildOverviewStats,
  buildPipelineBreakdown,
  buildPriorityQueue,
  buildRecentActivity,
} from '../../shared/adminMetrics';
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
  PressRelease,
  UserRole,
} from '../../shared/types';
import { canAccessAdminModule, type AdminModuleId } from '../../shared/validation';

const PUBLIC_SHORTCUTS: { label: string; path: string }[] = [
  { label: 'Accueil', path: '/' },
  { label: 'À propos', path: '/a-propos' },
  { label: 'Le Réseau', path: '/le-reseau' },
  { label: 'Nos Actions', path: '/nos-actions' },
  { label: 'Actualités', path: '/actualites' },
  { label: 'L’Almanach', path: '/almanach' },
  { label: 'Événements', path: '/evenements' },
  { label: 'Espace presse', path: '/espace-presse' },
  { label: 'Rejoindre', path: '/rejoindre' },
  { label: 'Contact', path: '/contact' },
  { label: 'Mentions légales', path: '/mentions-legales' },
  { label: 'Confidentialité', path: '/politique-de-confidentialite' },
  { label: 'Cookies', path: '/politique-de-cookies' },
];

export interface AdminOverviewProps {
  role: UserRole;
  domains: DomainItem[];
  articles: Article[];
  proposals: AlmanachProposal[];
  members: Member[];
  actions: ActionInitiative[];
  events: AlliageEvent[];
  pressReleases: PressRelease[];
  applications: MembershipApplication[];
  contacts: ContactMessage[];
  subscribers: NewsletterSubscriber[];
  media: MediaAsset[];
  categories: CategoryItem[];
  authors: Author[];
  users: AdminUser[];
  onSelectModule: (mod: AdminModuleId) => void;
  onNavigate: (to: string) => void;
}

export function AdminOverview(props: AdminOverviewProps) {
  const { role, onSelectModule, onNavigate } = props;

  const summaryInput = {
    role: props.role,
    domains: props.domains,
    articles: props.articles,
    proposals: props.proposals,
    members: props.members,
    actions: props.actions,
    events: props.events,
    pressReleases: props.pressReleases,
    applications: props.applications,
    contacts: props.contacts,
    subscribers: props.subscribers,
    media: props.media,
    categories: props.categories,
    authors: props.authors,
    users: props.users,
  };

  const overviewStats = buildOverviewStats(summaryInput);
  const priorityQueue = buildPriorityQueue(summaryInput);
  const domainBreakdown = buildDomainBreakdown(
    props.domains,
    props.actions,
    props.members
  );
  const maxDomainTotal = Math.max(
    1,
    ...domainBreakdown.map((d) => d.total)
  );
  const pipelines = buildPipelineBreakdown({
    articles: props.articles,
    proposals: props.proposals,
    applications: props.applications,
  });
  const recentActivity = buildRecentActivity(summaryInput);

  const showAnalytics =
    canAccessAdminModule(role, 'actions') ||
    canAccessAdminModule(role, 'members') ||
    canAccessAdminModule(role, 'proposals');

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 sm:pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#074FA9]">
            Centre de pilotage
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#090C14]">
            Vue d’ensemble éditoriale &amp; institutionnelle
          </h2>
          <p className="mt-1.5 text-sm text-[#4A5060]">
            Connecté en tant que <strong>{role}</strong>. Données en temps réel
            synchronisées avec le portail public ALLIAGE.
          </p>
        </div>
      </div>

      {/* Executive KPI Grid */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {overviewStats.map((stat) => (
          <div
            key={stat.id}
            className="flex flex-col justify-between border border-slate-200 bg-white p-3.5 sm:p-4 hover:border-[#074FA9] transition-colors"
          >
            <button
              type="button"
              onClick={() => onSelectModule(stat.moduleId)}
              className="text-left"
            >
              <p className="text-xs font-medium text-[#4A5060]">{stat.label}</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#090C14] tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1 text-[11px] text-[#4A5060]">{stat.detail}</p>
            </button>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px]">
              <button
                type="button"
                onClick={() => onSelectModule(stat.moduleId)}
                className="inline-flex min-h-[40px] sm:min-h-0 items-center font-medium text-[#074FA9] hover:underline"
              >
                Gérer →
              </button>
              {stat.publicPath && (
                <button
                  type="button"
                  onClick={() => onNavigate(stat.publicPath!)}
                  className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1 text-[#4A5060] hover:text-[#090C14]"
                >
                  <span>Voir page</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Visual Analytics Section */}
      {showAnalytics && (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
          {/* Domain Activity Breakdown */}
          <div className="border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-semibold text-[#090C14]">
                Couverture des {domainBreakdown.length} domaines officiels
              </h3>
              <span className="text-[11px] text-[#4A5060]">
                Actions &amp; Membres
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {domainBreakdown.map((dom) => {
                const actionsPct = Math.round(
                  (dom.actionsCount / maxDomainTotal) * 100
                );
                const membersPct = Math.round(
                  (dom.membersCount / maxDomainTotal) * 100
                );
                return (
                  <div key={dom.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#090C14]">
                        {dom.name}
                      </span>
                      <span className="font-mono text-[11px] text-[#4A5060] tabular-nums">
                        {dom.actionsCount} act. · {dom.membersCount} memb.
                      </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden bg-[#EFF2F6]">
                      <div
                        style={{ width: `${actionsPct}%` }}
                        className="bg-[#074FA9] transition-all duration-300"
                        title={`${dom.actionsCount} action(s)`}
                      />
                      <div
                        style={{ width: `${membersPct}%` }}
                        className="bg-[#058F37] transition-all duration-300"
                        title={`${dom.membersCount} membre(s)`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-[11px] text-[#4A5060]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[#074FA9]" aria-hidden="true" />
                Actions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[#058F37]" aria-hidden="true" />
                Membres référents
              </span>
            </div>
          </div>

          {/* Workflow Pipelines */}
          <div className="border border-slate-200 p-4 sm:p-5 space-y-5">
            <h3 className="font-serif text-lg font-semibold text-[#090C14]">
              Pipelines éditorial &amp; citoyen
            </h3>

            {[
              {
                title: 'Publications éditoriales',
                segments: pipelines.articles,
                mod: 'articles' as AdminModuleId,
              },
              {
                title: 'Propositions de L’Almanach',
                segments: pipelines.proposals,
                mod: 'proposals' as AdminModuleId,
              },
              {
                title: 'Candidatures d’adhésion',
                segments: pipelines.applications,
                mod: 'applications' as AdminModuleId,
              },
            ]
              .filter((p) => canAccessAdminModule(role, p.mod))
              .map((pipe) => {
                const total = Math.max(
                  1,
                  pipe.segments.reduce((acc, s) => acc + s.count, 0)
                );
                return (
                  <div key={pipe.title} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => onSelectModule(pipe.mod)}
                        className="font-medium text-[#090C14] hover:text-[#074FA9] hover:underline"
                      >
                        {pipe.title}
                      </button>
                      <span className="font-mono text-[11px] text-[#4A5060] tabular-nums">
                        {pipe.segments.reduce((acc, s) => acc + s.count, 0)} au total
                      </span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden bg-[#EFF2F6]">
                      {pipe.segments.map((seg) =>
                        seg.count > 0 ? (
                          <div
                            key={seg.label}
                            style={{
                              width: `${(seg.count / total) * 100}%`,
                              backgroundColor: seg.colorHex,
                            }}
                            title={`${seg.label} : ${seg.count}`}
                          />
                        ) : null
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#4A5060]">
                      {pipe.segments.map((seg) => (
                        <span
                          key={seg.label}
                          className="inline-flex items-center gap-1.5"
                        >
                          <span
                            className="h-2 w-2 shrink-0"
                            style={{ backgroundColor: seg.colorHex }}
                            aria-hidden="true"
                          />
                          <span>
                            {seg.label} ({seg.count})
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Priority Queue & Recent Activity Split */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="border border-slate-200 p-4 sm:p-5">
          <h3 className="font-serif text-lg font-semibold text-[#090C14]">
            File d’actions prioritaires ({priorityQueue.length})
          </h3>
          {priorityQueue.length === 0 ? (
            <p className="mt-3 text-xs text-[#4A5060]">
              Aucune action en attente : toutes les propositions, candidatures et dépêches sont traitées.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200 border-t border-slate-200">
              {priorityQueue.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#090C14]">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-[#4A5060]">
                      {item.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="border border-slate-300 px-2 py-0.5 text-[10px] font-medium text-[#C40406]">
                      {item.badge}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectModule(item.moduleId)}
                      className="inline-flex min-h-[44px] sm:min-h-[32px] items-center bg-[#074FA9] px-3 sm:px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-medium text-white hover:bg-[#053B80]"
                    >
                      Traiter →
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border border-slate-200 p-4 sm:p-5">
          <h3 className="font-serif text-lg font-semibold text-[#090C14]">
            Activité récente sur la plateforme
          </h3>
          {recentActivity.length === 0 ? (
            <p className="mt-3 text-xs text-[#4A5060]">
              Aucune activité récente disponible.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200 border-t border-slate-200">
              {recentActivity.map((act) => (
                <li
                  key={act.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onSelectModule(act.moduleId)}
                    className="flex min-w-0 items-center gap-2 text-left hover:text-[#074FA9]"
                  >
                    <span className="shrink-0 border border-slate-200 bg-[#F7F8FA] px-1.5 py-0.5 text-[10px] font-medium text-[#4A5060]">
                      {act.kind}
                    </span>
                    <span className="truncate font-medium text-[#090C14]">
                      {act.title}
                    </span>
                  </button>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-[#4A5060]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {act.dateIso.slice(0, 10)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Direct Public Site Navigation Strip */}
      <div className="border border-slate-200 bg-[#F7F8FA] p-4 sm:p-5">
        <h3 className="font-serif text-base font-semibold text-[#090C14]">
          Raccourcis directs vers le site public
        </h3>
        <div className="mt-3 -mx-4 px-4 flex flex-nowrap overflow-x-auto no-scrollbar snap-x gap-2 sm:mx-0 sm:px-0 sm:flex-wrap">
          {PUBLIC_SHORTCUTS.map((sc) => (
            <button
              key={sc.path}
              type="button"
              onClick={() => onNavigate(sc.path)}
              className="inline-flex min-h-[44px] sm:min-h-[34px] shrink-0 snap-start items-center gap-1.5 border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#090C14] hover:border-[#074FA9] hover:text-[#074FA9]"
            >
              <span>{sc.label}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
