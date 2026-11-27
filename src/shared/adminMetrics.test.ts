import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDomainBreakdown,
  buildOverviewStats,
  buildPipelineBreakdown,
  buildPriorityQueue,
  buildRecentActivity,
  searchAdminEntities,
  toProposalsCsv,
  toSubscribersCsv,
  type AdminSummaryInput,
} from './adminMetrics.ts';

function makeBaseInput(): AdminSummaryInput {
  return {
    role: 'Super administrateur',
    domains: [
      { id: 'culture', name: 'Culture', description: '', imageUrl: '', imageAlt: '' },
      { id: 'citoyennete', name: 'Citoyenneté', description: '', imageUrl: '', imageAlt: '' },
    ],
    articles: [
      {
        id: 'art-1',
        slug: 'a1',
        title: 'Sommet culturel Paris-Rabat',
        category: 'Actualité',
        excerpt: '',
        content: 'Texte',
        imageUrl: '',
        imageAlt: '',
        authorId: 'auth-1',
        status: 'published',
        publishedAt: '2026-01-01T10:00:00Z',
        featured: false,
        sources: [],
        seoTitle: '',
        seoDescription: '',
      },
      {
        id: 'art-2',
        slug: 'a2',
        title: 'Brouillon test',
        category: 'Édito',
        excerpt: '',
        content: 'Texte',
        imageUrl: '',
        imageAlt: '',
        authorId: 'auth-1',
        status: 'draft',
        publishedAt: '2026-01-02T10:00:00Z',
        featured: false,
        sources: [],
        seoTitle: '',
        seoDescription: '',
      },
    ],
    proposals: [
      {
        id: 'p1',
        slug: 'p1',
        title: 'Proposition en attente',
        category: 'Culture',
        firstName: 'Nadia',
        city: 'Rabat',
        consentPublicIdentity: true,
        consentPrivacy: true,
        description: 'Desc',
        expectedImpact: 'Impact',
        status: 'Reçue',
        createdAt: '2026-02-01T09:00:00Z',
      },
    ],
    members: [
      {
        id: 'mem-1',
        slug: 'leila-mansouri',
        fullName: 'Leïla Mansouri',
        category: 'Fondateur',
        title: 'Directrice culturelle',
        shortBio: '',
        fullBio: '',
        expertise: ['Culture'],
        domainId: 'culture',
        roleInAlliage: 'Fondatrice',
        city: 'Rabat',
        verified: true,
      },
    ],
    actions: [
      {
        id: 'act-1',
        slug: 'forum-rabat',
        title: 'Forum Culturel de Rabat',
        domainId: 'culture',
        date: '2026',
        location: 'Rabat',
        summary: '',
        description: '',
        objectives: [],
        participants: [],
        outcomes: '',
        imageUrl: '',
        imageAlt: '',
        relatedArticleSlugs: [],
        verified: true,
      },
    ],
    events: [],
    pressReleases: [],
    applications: [],
    contacts: [
      {
        id: 'c1',
        name: 'Karim',
        email: 'karim@example.com',
        subject: 'Demande de partenariat',
        message: 'Bonjour',
        createdAt: '2026-02-05T12:00:00Z',
        read: false,
      },
    ],
    subscribers: [
      {
        id: 'sub-1',
        email: 'lecteur@alliage.net',
        consent: true,
        createdAt: '2026-03-01T10:00:00Z',
      },
    ],
    media: [],
    categories: [],
    authors: [],
    users: [],
  };
}

test('buildOverviewStats filters cards according to RBAC role and uses dynamic domain count', () => {
  const superCards = buildOverviewStats(makeBaseInput());
  assert.ok(superCards.some((c) => c.moduleId === 'users'));
  assert.ok(superCards.some((c) => c.moduleId === 'subscribers'));
  const actionsCard = superCards.find((c) => c.moduleId === 'actions');
  assert.equal(actionsCard?.detail, '2 domaines officiels');

  const contributorCards = buildOverviewStats({
    ...makeBaseInput(),
    role: 'Contributeur',
  });
  assert.deepEqual(
    contributorCards.map((c) => c.moduleId),
    ['articles', 'media']
  );
});

test('buildPriorityQueue surfaces pending proposals, unread messages, and drafts', () => {
  const queue = buildPriorityQueue(makeBaseInput());
  assert.equal(queue.length, 3);
  assert.deepEqual(
    queue.map((item) => item.moduleId),
    ['proposals', 'applications', 'articles']
  );
});

test('buildDomainBreakdown aggregates actions and members per domain', () => {
  const base = makeBaseInput();
  const breakdown = buildDomainBreakdown(base.domains || [], base.actions, base.members);
  const culture = breakdown.find((d) => d.id === 'culture');
  assert.equal(culture?.actionsCount, 1);
  assert.equal(culture?.membersCount, 1);
  assert.equal(culture?.total, 2);
});

test('buildPipelineBreakdown and buildRecentActivity calculate accurate segments and order', () => {
  const base = makeBaseInput();
  const pipe = buildPipelineBreakdown(base);
  assert.equal(pipe.articles[0].count, 1);
  assert.equal(pipe.articles[2].count, 1);

  const feed = buildRecentActivity(base);
  assert.equal(feed[0].kind, 'Newsletter');
  assert.equal(feed[1].kind, 'Message');
});

test('searchAdminEntities respects RBAC and matches across entities', () => {
  const base = makeBaseInput();
  const rabatResults = searchAdminEntities('rabat', base);
  assert.ok(rabatResults.some((r) => r.kind === 'Article' && r.itemId === 'art-1'));
  assert.ok(rabatResults.some((r) => r.kind === 'Membre' && r.itemId === 'mem-1'));
  assert.ok(rabatResults.some((r) => r.kind === 'Action' && r.itemId === 'act-1'));

  const contributorResults = searchAdminEntities('rabat', {
    ...base,
    role: 'Contributeur',
  });
  assert.ok(contributorResults.every((r) => r.kind === 'Article'));

  const unaccentedQuery = searchAdminEntities('leila', base);
  assert.ok(unaccentedQuery.some((r) => r.kind === 'Membre' && r.title === 'Leïla Mansouri'));

  const unaccentedCategory = searchAdminEntities('edito', base);
  assert.ok(unaccentedCategory.some((r) => r.kind === 'Article' && r.title === 'Brouillon test'));

  const unaccentedStatus = searchAdminEntities('recue', base);
  assert.ok(unaccentedStatus.some((r) => r.kind === 'Almanach' && r.itemId === 'p1'));
});

test('toSubscribersCsv and toProposalsCsv output valid escaped rows', () => {
  const csv = toSubscribersCsv([
    {
      id: 'sub-1',
      email: 'test,user@example.com',
      consent: true,
      createdAt: '2026-04-01T12:00:00Z',
    },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines[0], 'id,email,consentement,date_inscription');
  assert.equal(lines[1], 'sub-1,"test,user@example.com",oui,2026-04-01T12:00:00Z');

  const propCsv = toProposalsCsv(makeBaseInput().proposals);
  assert.ok(propCsv.startsWith('id,titre,domaine,prenom,ville,statut,date_soumission\n'));
  assert.ok(propCsv.includes('Proposition en attente'));
});
