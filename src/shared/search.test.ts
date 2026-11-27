import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialSeed } from '../server/seed';
import type { PublicBootstrapData } from './types';
import {
  extractCleanPath,
  extractQueryParam,
  normalizeSearchText,
  searchAlliageContent,
} from './search';

function buildBootstrapFixture(): PublicBootstrapData {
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

test('extractCleanPath strips query parameters, hashes, and trailing slashes', () => {
  assert.equal(extractCleanPath('/nos-actions?domaine=culture'), '/nos-actions');
  assert.equal(
    extractCleanPath('/nos-actions/?domaine=sport#archives'),
    '/nos-actions'
  );
  assert.equal(extractCleanPath('/almanach#soumettre'), '/almanach');
  assert.equal(extractCleanPath('/'), '/');
  assert.equal(extractCleanPath(''), '/');
});

test('extractQueryParam parses parameters from full route or search strings', () => {
  assert.equal(
    extractQueryParam('/nos-actions?domaine=culture', 'domaine'),
    'culture'
  );
  assert.equal(
    extractQueryParam('/nos-actions?domaine=citoyennete#section', 'domaine'),
    'citoyennete'
  );
  assert.equal(extractQueryParam('?domaine=sante', 'domaine'), 'sante');
  assert.equal(extractQueryParam('/nos-actions', 'domaine'), null);
});

test('normalizeSearchText ignores French diacritics and case', () => {
  assert.equal(normalizeSearchText('Éducation & Citoyenneté'), 'education & citoyennete');
  assert.equal(normalizeSearchText('  L’Almanach  '), 'l’almanach');
});

test('searchAlliageContent matches across entities with accent folding', () => {
  const data = buildBootstrapFixture();
  const rabat = searchAlliageContent(data, 'Rabat');
  assert.ok(rabat.total >= 3);
  assert.ok(rabat.items.some((i) => i.type === 'article'));
  assert.ok(rabat.items.some((i) => i.type === 'action'));
  assert.ok(!rabat.items.some((i) => i.type === 'member'));

  const maroc = searchAlliageContent(data, 'Maroc');
  assert.ok(maroc.items.some((i) => i.type === 'member'));

  const accented = searchAlliageContent(data, 'geopolitique');
  assert.ok(accented.items.some((i) => i.title === 'Houriya Hadi'));

  const short = searchAlliageContent(data, 'a');
  assert.equal(short.total, 0);
});
