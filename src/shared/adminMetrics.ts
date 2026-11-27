import type {
  ActionDomainId,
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
} from './types';
import { normalizeSearchText } from './search';
import { canAccessAdminModule, type AdminModuleId } from './validation';

export interface AdminSummaryInput {
  role: UserRole;
  domains?: DomainItem[];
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
}

export interface OverviewStatCard {
  id: string;
  label: string;
  value: number;
  detail: string;
  moduleId: AdminModuleId;
  publicPath?: string;
}

export interface PriorityActionItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  moduleId: AdminModuleId;
}

export interface DomainBreakdownItem {
  id: ActionDomainId;
  name: string;
  actionsCount: number;
  membersCount: number;
  total: number;
}

export interface PipelineSegment {
  label: string;
  count: number;
  colorHex: string;
}

export interface ActivityFeedItem {
  id: string;
  kind: string;
  title: string;
  dateIso: string;
  moduleId: AdminModuleId;
}

export interface AdminSearchResult {
  id: string;
  itemId?: string;
  kind: string;
  title: string;
  subtitle: string;
  moduleId: AdminModuleId;
}

export function buildOverviewStats(input: AdminSummaryInput): OverviewStatCard[] {
  const publishedArticles = input.articles.filter((a) => a.status === 'published').length;
  const draftArticles = input.articles.length - publishedArticles;
  const pendingProposals = input.proposals.filter(
    (p) => p.status === 'Reçue' || p.status === "En cours d'examen"
  ).length;
  const unreadContacts = input.contacts.filter((c) => !c.read).length;
  const pendingApps = input.applications.filter(
    (a) => a.status === 'Reçue' || a.status === "En cours d'examen"
  ).length;

  const cards: OverviewStatCard[] = [
    {
      id: 'articles',
      label: 'Articles & tribunes',
      value: input.articles.length,
      detail: `${publishedArticles} publiés · ${draftArticles} en cours`,
      moduleId: 'articles',
      publicPath: '/actualites',
    },
    {
      id: 'proposals',
      label: 'Propositions Almanach',
      value: input.proposals.length,
      detail: pendingProposals > 0 ? `${pendingProposals} à examiner` : 'Toutes traitées',
      moduleId: 'proposals',
      publicPath: '/almanach',
    },
    {
      id: 'members',
      label: 'Membres du réseau',
      value: input.members.length,
      detail: 'Fiches annuaire publiées',
      moduleId: 'members',
      publicPath: '/le-reseau',
    },
    {
      id: 'actions',
      label: 'Actions & projets',
      value: input.actions.length,
      detail: `${input.domains?.length ?? 8} domaines officiels`,
      moduleId: 'actions',
      publicPath: '/nos-actions',
    },
    {
      id: 'events',
      label: 'Événements',
      value: input.events.length,
      detail: `${input.events.filter((e) => !e.isPast).length} à venir`,
      moduleId: 'events',
      publicPath: '/evenements',
    },
    {
      id: 'press',
      label: 'Communiqués presse',
      value: input.pressReleases.length,
      detail: 'Espace presse officiel',
      moduleId: 'press',
      publicPath: '/espace-presse',
    },
    {
      id: 'applications',
      label: 'Candidatures & Messages',
      value: input.applications.length + input.contacts.length,
      detail: `${pendingApps} candidatures · ${unreadContacts} non lus`,
      moduleId: 'applications',
      publicPath: '/contact',
    },
    {
      id: 'subscribers',
      label: 'Abonnés newsletter',
      value: input.subscribers.length,
      detail: 'Consentement RGPD vérifié',
      moduleId: 'subscribers',
    },
    {
      id: 'media',
      label: 'Médiathèque',
      value: input.media.length,
      detail: 'Visuels éditoriaux',
      moduleId: 'media',
    },
    {
      id: 'categories',
      label: 'Catégories & Auteurs',
      value: input.categories.length,
      detail: `${input.authors.length} auteurs référencés`,
      moduleId: 'categories',
    },
    {
      id: 'users',
      label: 'Comptes CMS',
      value: input.users.length,
      detail: `${input.users.filter((u) => u.active).length} actifs`,
      moduleId: 'users',
    },
  ];

  return cards.filter((c) => canAccessAdminModule(input.role, c.moduleId));
}

export function buildPriorityQueue(input: AdminSummaryInput): PriorityActionItem[] {
  const items: PriorityActionItem[] = [];

  if (canAccessAdminModule(input.role, 'proposals')) {
    for (const prop of input.proposals) {
      if (prop.status === 'Reçue' || prop.status === "En cours d'examen") {
        items.push({
          id: `prop-${prop.id}`,
          title: prop.title,
          subtitle: `${prop.firstName} (${prop.city}) · ${prop.category}`,
          badge: prop.status,
          moduleId: 'proposals',
        });
      }
    }
  }

  if (canAccessAdminModule(input.role, 'applications')) {
    for (const c of input.contacts) {
      if (!c.read) {
        items.push({
          id: `msg-${c.id}`,
          title: c.subject,
          subtitle: `Message de ${c.name} (${c.email})`,
          badge: 'Non lu',
          moduleId: 'applications',
        });
      }
    }
    for (const app of input.applications) {
      if (app.status === 'Reçue' || app.status === "En cours d'examen") {
        items.push({
          id: `app-${app.id}`,
          title: `Candidature : ${app.fullName}`,
          subtitle: `${app.city} · ${app.activity}`,
          badge: app.status,
          moduleId: 'applications',
        });
      }
    }
  }

  if (canAccessAdminModule(input.role, 'articles')) {
    for (const art of input.articles) {
      if (art.status !== 'published') {
        items.push({
          id: `art-${art.id}`,
          title: art.title,
          subtitle: `${art.category} · En attente de publication`,
          badge: art.status === 'scheduled' ? 'Programmé' : 'Brouillon',
          moduleId: 'articles',
        });
      }
    }
  }

  return items.slice(0, 8);
}

const DEFAULT_DOMAIN_LABELS: Record<ActionDomainId, string> = {
  culture: 'Culture',
  sport: 'Sport',
  jeunesse: 'Jeunesse',
  emploi: 'Emploi',
  associatif: 'Associatif',
  citoyennete: 'Citoyenneté',
  social: 'Social',
  sante: 'Santé',
};

export function buildDomainBreakdown(
  domains: DomainItem[],
  actions: ActionInitiative[],
  members: Member[]
): DomainBreakdownItem[] {
  const source: { id: ActionDomainId; name: string }[] =
    domains.length > 0
      ? domains.map((d) => ({ id: d.id, name: d.name }))
      : (Object.keys(DEFAULT_DOMAIN_LABELS) as ActionDomainId[]).map((id) => ({
          id,
          name: DEFAULT_DOMAIN_LABELS[id],
        }));

  return source.map((dom) => {
    const actionsCount = actions.filter((a) => a.domainId === dom.id).length;
    const membersCount = members.filter((m) => m.domainId === dom.id).length;
    return {
      id: dom.id,
      name: dom.name,
      actionsCount,
      membersCount,
      total: actionsCount + membersCount,
    };
  });
}

export function buildPipelineBreakdown(input: {
  articles: Article[];
  proposals: AlmanachProposal[];
  applications: MembershipApplication[];
}): {
  articles: PipelineSegment[];
  proposals: PipelineSegment[];
  applications: PipelineSegment[];
} {
  return {
    articles: [
      {
        label: 'Publiés',
        count: input.articles.filter((a) => a.status === 'published').length,
        colorHex: '#058F37',
      },
      {
        label: 'Programmés',
        count: input.articles.filter((a) => a.status === 'scheduled').length,
        colorHex: '#074FA9',
      },
      {
        label: 'Brouillons',
        count: input.articles.filter((a) => a.status === 'draft').length,
        colorHex: '#94A3B8',
      },
    ],
    proposals: [
      {
        label: 'Publiées',
        count: input.proposals.filter((p) => p.status === 'Publiée').length,
        colorHex: '#058F37',
      },
      {
        label: 'Retenues',
        count: input.proposals.filter((p) => p.status === 'Retenue').length,
        colorHex: '#074FA9',
      },
      {
        label: 'À examiner',
        count: input.proposals.filter(
          (p) => p.status === 'Reçue' || p.status === "En cours d'examen"
        ).length,
        colorHex: '#E10407',
      },
      {
        label: 'Non retenues',
        count: input.proposals.filter((p) => p.status === 'Non retenue').length,
        colorHex: '#CBD5E1',
      },
    ],
    applications: [
      {
        label: 'Acceptées',
        count: input.applications.filter((a) => a.status === 'Acceptée').length,
        colorHex: '#058F37',
      },
      {
        label: 'Entretien / Examen',
        count: input.applications.filter(
          (a) => a.status === 'Entretien' || a.status === "En cours d'examen"
        ).length,
        colorHex: '#074FA9',
      },
      {
        label: 'Reçues',
        count: input.applications.filter((a) => a.status === 'Reçue').length,
        colorHex: '#E10407',
      },
      {
        label: 'Non retenues',
        count: input.applications.filter((a) => a.status === 'Non retenue').length,
        colorHex: '#CBD5E1',
      },
    ],
  };
}

export function buildRecentActivity(input: AdminSummaryInput): ActivityFeedItem[] {
  const events: ActivityFeedItem[] = [];

  if (canAccessAdminModule(input.role, 'articles')) {
    for (const a of input.articles) {
      events.push({
        id: `act-art-${a.id}`,
        kind: 'Article',
        title: a.title,
        dateIso: a.publishedAt,
        moduleId: 'articles',
      });
    }
  }
  if (canAccessAdminModule(input.role, 'proposals')) {
    for (const p of input.proposals) {
      events.push({
        id: `act-prop-${p.id}`,
        kind: 'Almanach',
        title: p.title,
        dateIso: p.createdAt,
        moduleId: 'proposals',
      });
    }
  }
  if (canAccessAdminModule(input.role, 'applications')) {
    for (const app of input.applications) {
      events.push({
        id: `act-app-${app.id}`,
        kind: 'Candidature',
        title: `${app.fullName} (${app.city})`,
        dateIso: app.createdAt,
        moduleId: 'applications',
      });
    }
    for (const c of input.contacts) {
      events.push({
        id: `act-msg-${c.id}`,
        kind: 'Message',
        title: `${c.subject} — ${c.name}`,
        dateIso: c.createdAt,
        moduleId: 'applications',
      });
    }
  }
  if (canAccessAdminModule(input.role, 'subscribers')) {
    for (const s of input.subscribers) {
      events.push({
        id: `act-sub-${s.id}`,
        kind: 'Newsletter',
        title: s.email,
        dateIso: s.createdAt,
        moduleId: 'subscribers',
      });
    }
  }

  return events
    .sort((a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime())
    .slice(0, 8);
}

export function searchAdminEntities(
  rawQuery: string,
  input: AdminSummaryInput
): AdminSearchResult[] {
  const q = normalizeSearchText(rawQuery);
  if (q.length < 2) return [];

  const results: AdminSearchResult[] = [];

  if (canAccessAdminModule(input.role, 'articles')) {
    for (const a of input.articles) {
      if (
        normalizeSearchText(`${a.title} ${a.category} ${a.excerpt}`).includes(q)
      ) {
        results.push({
          id: `art-${a.id}`,
          itemId: a.id,
          kind: 'Article',
          title: a.title,
          subtitle: `${a.category} · ${a.status}`,
          moduleId: 'articles',
        });
      }
    }
  }
  if (canAccessAdminModule(input.role, 'members')) {
    for (const m of input.members) {
      if (
        normalizeSearchText(
          `${m.fullName} ${m.title} ${m.city} ${m.category}`
        ).includes(q)
      ) {
        results.push({
          id: `mem-${m.id}`,
          itemId: m.id,
          kind: 'Membre',
          title: m.fullName,
          subtitle: `${m.category} · ${m.city}`,
          moduleId: 'members',
        });
      }
    }
  }
  if (canAccessAdminModule(input.role, 'actions')) {
    for (const ac of input.actions) {
      if (
        normalizeSearchText(`${ac.title} ${ac.location} ${ac.domainId}`).includes(
          q
        )
      ) {
        results.push({
          id: `act-${ac.id}`,
          itemId: ac.id,
          kind: 'Action',
          title: ac.title,
          subtitle: `${ac.domainId} · ${ac.location}`,
          moduleId: 'actions',
        });
      }
    }
  }
  if (canAccessAdminModule(input.role, 'proposals')) {
    for (const p of input.proposals) {
      if (
        normalizeSearchText(
          `${p.title} ${p.firstName} ${p.city} ${p.category} ${p.status}`
        ).includes(q)
      ) {
        results.push({
          id: `prop-${p.id}`,
          itemId: p.id,
          kind: 'Almanach',
          title: p.title,
          subtitle: `${p.status} · ${p.firstName}`,
          moduleId: 'proposals',
        });
      }
    }
  }
  if (canAccessAdminModule(input.role, 'events')) {
    for (const ev of input.events) {
      if (
        normalizeSearchText(`${ev.title} ${ev.location} ${ev.type}`).includes(q)
      ) {
        results.push({
          id: `evt-${ev.id}`,
          itemId: ev.id,
          kind: 'Événement',
          title: ev.title,
          subtitle: `${ev.displayDate} · ${ev.location}`,
          moduleId: 'events',
        });
      }
    }
  }
  if (canAccessAdminModule(input.role, 'press')) {
    for (const pr of input.pressReleases) {
      if (normalizeSearchText(`${pr.title} ${pr.summary}`).includes(q)) {
        results.push({
          id: `pr-${pr.id}`,
          itemId: pr.id,
          kind: 'Presse',
          title: pr.title,
          subtitle: pr.date,
          moduleId: 'press',
        });
      }
    }
  }
  if (canAccessAdminModule(input.role, 'applications')) {
    for (const app of input.applications) {
      if (
        normalizeSearchText(
          `${app.fullName} ${app.email} ${app.city} ${app.status}`
        ).includes(q)
      ) {
        results.push({
          id: `app-${app.id}`,
          itemId: app.id,
          kind: 'Candidature',
          title: app.fullName,
          subtitle: `${app.status} · ${app.city}`,
          moduleId: 'applications',
        });
      }
    }
    for (const c of input.contacts) {
      if (normalizeSearchText(`${c.subject} ${c.name} ${c.email}`).includes(q)) {
        results.push({
          id: `msg-${c.id}`,
          itemId: c.id,
          kind: 'Message',
          title: c.subject,
          subtitle: `${c.name} · ${c.read ? 'Lu' : 'Non lu'}`,
          moduleId: 'applications',
        });
      }
    }
  }

  return results.slice(0, 10);
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ');
  if (/[",;]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function toSubscribersCsv(subscribers: NewsletterSubscriber[]): string {
  const header = 'id,email,consentement,date_inscription';
  const rows = subscribers.map((s) =>
    [
      escapeCsvCell(s.id),
      escapeCsvCell(s.email),
      s.consent ? 'oui' : 'non',
      escapeCsvCell(s.createdAt),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function toProposalsCsv(proposals: AlmanachProposal[]): string {
  const header = 'id,titre,domaine,prenom,ville,statut,date_soumission';
  const rows = proposals.map((p) =>
    [
      escapeCsvCell(p.id),
      escapeCsvCell(p.title),
      escapeCsvCell(p.category),
      escapeCsvCell(p.firstName),
      escapeCsvCell(p.city),
      escapeCsvCell(p.status),
      escapeCsvCell(p.createdAt),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
