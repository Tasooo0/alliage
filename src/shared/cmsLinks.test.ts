import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialSeed } from '../server/seed';
import {
  buildAdminUrl,
  isAdminRoutePath,
  parseAdminDeepLink,
  resolveAdminTargetForPublicPath,
} from './cmsLinks';
import type { PublicBootstrapData } from './types';

function makeData(): PublicBootstrapData {
  const db = createInitialSeed();
  return {
    siteSettings: db.siteSettings,
    seoSettings: db.seoSettings,
    domains: db.domains,
    timeline: db.timeline,
    pages: db.pages,
    categories: db.categories,
    authors: db.authors,
    articles: db.articles.filter((a) => a.status === 'published'),
    members: db.members,
    actions: db.actions,
    publishedProposals: db.proposals.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      category: p.category,
      authorLabel: `${p.firstName} (${p.city})`,
      description: p.description,
      expectedImpact: p.expectedImpact,
      objectives: p.objectives,
      status: p.status,
      publishedAt: p.publishedAt,
    })),
    events: db.events,
    pressReleases: db.pressReleases,
    media: db.media,
  };
}

test('isAdminRoutePath recognizes all administrative aliases', () => {
  assert.equal(isAdminRoutePath('/admin'), true);
  assert.equal(isAdminRoutePath('/dashboard'), true);
  assert.equal(isAdminRoutePath('/espace-administratif'), true);
  assert.equal(isAdminRoutePath('/cms'), true);
  assert.equal(isAdminRoutePath('/a-propos'), false);
});

test('buildAdminUrl encodes module and optional item ID cleanly', () => {
  assert.equal(buildAdminUrl('overview'), '/admin');
  assert.equal(buildAdminUrl('articles'), '/admin?module=articles');
  assert.equal(
    buildAdminUrl('pages', 'page-apropos'),
    '/admin?module=pages&id=page-apropos'
  );
});

test('parseAdminDeepLink validates module access per role', () => {
  assert.deepEqual(
    parseAdminDeepLink('?module=articles&id=art-1', 'Éditeur'),
    { moduleId: 'articles', itemId: 'art-1' }
  );
  // Contributeur cannot access users or settings
  assert.deepEqual(
    parseAdminDeepLink('?module=settings', 'Contributeur'),
    { moduleId: 'overview' }
  );
  // Unknown module falls back cleanly
  assert.deepEqual(
    parseAdminDeepLink('?module=unknown-module', 'Super administrateur'),
    { moduleId: 'overview' }
  );
});

test('resolveAdminTargetForPublicPath maps detail and page URLs to exact CMS targets', () => {
  const data = makeData();
  const art = data.articles[0];
  assert.deepEqual(
    resolveAdminTargetForPublicPath(`/actualites/${art.slug}`, '', data),
    { moduleId: 'articles', itemId: art.id, label: 'Modifier cet article' }
  );

  const mem = data.members[0];
  assert.deepEqual(
    resolveAdminTargetForPublicPath(`/le-reseau/${mem.slug}`, '', data),
    { moduleId: 'members', itemId: mem.id, label: 'Modifier cette fiche membre' }
  );

  assert.deepEqual(
    resolveAdminTargetForPublicPath('/a-propos', '', data),
    { moduleId: 'pages', itemId: 'page-apropos', label: 'Modifier « À propos »' }
  );
});
