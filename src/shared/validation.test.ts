import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateReadingTime,
  canAccessAdminModule,
  canModerateProposals,
  canPublishContent,
  ensureUniqueSlug,
  extractTableOfContents,
  isValidRedirectRule,
  sanitizeSlug,
  stripInlineMarkdown,
  toPublicProposal,
  validateApplicationInput,
  validateContactInput,
  validateNewsletterInput,
  validateProposalInput,
} from './validation';

test('sanitizeSlug normalizes French diacritics and punctuation', () => {
  assert.equal(
    sanitizeSlug("L'Almanach : Coopération Éducative & Jeunesse"),
    'l-almanach-cooperation-educative-jeunesse'
  );
});

test('calculateReadingTime estimates at least 1 minute and scales with words', () => {
  assert.equal(calculateReadingTime('Court texte.'), 1);
  const longText = Array.from({ length: 450 }, () => 'alliage').join(' ');
  assert.equal(calculateReadingTime(longText), 3);
});

test('extractTableOfContents strips inline markdown and deduplicates heading IDs', () => {
  const md = `## **Contexte** institutionnel\r\nParagraphe.\r\n### [Propositions](https://alliage.net) clés\r\nSuite.\r\n## Contexte institutionnel`;
  const toc = extractTableOfContents(md);
  assert.deepEqual(toc, [
    { id: 'contexte-institutionnel', title: 'Contexte institutionnel', level: 2 },
    { id: 'propositions-cles', title: 'Propositions clés', level: 3 },
    { id: 'contexte-institutionnel-2', title: 'Contexte institutionnel', level: 2 },
  ]);
  assert.equal(stripInlineMarkdown('**Texte** `code` et [lien](/test)'), 'Texte code et lien');
});

test('ensureUniqueSlug prevents collisions and provides safe fallback', () => {
  const existing = ['forum-rabat', 'forum-rabat-2'];
  assert.equal(ensureUniqueSlug('Forum Rabat', existing), 'forum-rabat-3');
  assert.equal(ensureUniqueSlug('Nouveau Projet', existing), 'nouveau-projet');
  assert.equal(ensureUniqueSlug('***', ['article'], 'article'), 'article-2');
});

test('isValidRedirectRule rejects open/javascript/loop redirects and allows valid targets', () => {
  assert.equal(isValidRedirectRule({ fromPath: '/ancien', toPath: '/nouveau' }), true);
  assert.equal(isValidRedirectRule({ fromPath: '/partenaires', toPath: 'https://alliage.net' }), true);
  assert.equal(isValidRedirectRule({ fromPath: '/meme', toPath: '/meme/' }), false);
  assert.equal(isValidRedirectRule({ fromPath: '//evil.com', toPath: '/ok' }), false);
  assert.equal(isValidRedirectRule({ fromPath: '/xss', toPath: 'javascript:alert(1)' }), false);
  assert.equal(isValidRedirectRule({ fromPath: '/proto', toPath: '//evil.com' }), false);
});

test('toPublicProposal strips private email and adminNotes and respects identity consent', () => {
  const publicWithConsent = toPublicProposal({
    id: 'prop-1',
    slug: 'mobilite-etudiante',
    title: 'Corridor de mobilité étudiante',
    category: 'Jeunesse',
    firstName: 'Yasmine',
    city: 'Rabat',
    email: 'secret@example.com',
    consentPublicIdentity: true,
    consentPrivacy: true,
    description: 'Description détaillée du projet.',
    expectedImpact: 'Impact attendu.',
    status: 'Publiée',
    adminNotes: 'Note interne confidentielle',
    createdAt: '2026-10-20T10:00:00Z',
    publishedAt: '2026-10-22T10:00:00Z',
  });

  assert.equal('email' in publicWithConsent, false);
  assert.equal('adminNotes' in publicWithConsent, false);
  assert.equal(publicWithConsent.authorLabel, 'Yasmine (Rabat)');

  const publicAnonymous = toPublicProposal({
    id: 'prop-2',
    slug: 'residency-arts',
    title: 'Résidences croisées',
    category: 'Culture',
    firstName: 'Karim',
    city: 'Lyon',
    email: 'karim@example.com',
    consentPublicIdentity: false,
    consentPrivacy: true,
    description: 'Description.',
    expectedImpact: 'Impact.',
    status: 'Publiée',
    createdAt: '2026-10-20T10:00:00Z',
  });
  assert.equal(publicAnonymous.authorLabel, 'Contribution citoyenne anonyme');
});

test('validateProposalInput rejects invalid/missing fields and accepts complete submission', () => {
  const invalid = validateProposalInput({ firstName: 'A', email: 'bad' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.firstName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.consentPrivacy);

  const valid = validateProposalInput({
    firstName: 'Nadia',
    city: 'Paris',
    email: 'nadia@example.org',
    title: 'Jumelage de lycées professionnels',
    category: 'Jeunesse',
    description:
      'Mettre en place des échanges techniques et linguistiques entre lycées de Paris et Casablanca.',
    expectedImpact: 'Renforcer l’employabilité et la mobilité des apprentis.',
    consentPrivacy: true,
  });
  assert.equal(valid.valid, true);
});

test('validateApplicationInput, validateContactInput, validateNewsletterInput enforce required consent', () => {
  assert.equal(
    validateNewsletterInput({ email: 'a@b.fr', consent: false }).valid,
    false
  );
  assert.equal(
    validateNewsletterInput({ email: 'a@b.fr', consent: true }).valid,
    true
  );
  assert.equal(
    validateContactInput({
      name: 'Ali',
      email: 'ali@test.fr',
      subject: 'Partenariat',
      message: 'Bonjour, souhaitons échanger au sujet de nos actions.',
      consentPrivacy: true,
    }).valid,
    true
  );
  assert.equal(
    validateApplicationInput({
      fullName: 'Salma Benali',
      email: 'salma@test.fr',
      city: 'Casablanca',
      activity: 'Architecte urbaniste',
      expertise: 'Urbanisme durable',
      motivation: 'Je souhaite contribuer activement aux projets franco-marocains.',
      contribution: 'Animation d’ateliers thématiques sur la ville durable.',
      availability: '4 heures par semaine',
      consentPrivacy: true,
    }).valid,
    true
  );
});

test('RBAC permissions strictly scope Contributor vs Editor vs Admin vs Super Admin', () => {
  assert.equal(canAccessAdminModule('Contributeur', 'articles'), true);
  assert.equal(canAccessAdminModule('Contributeur', 'users'), false);
  assert.equal(canAccessAdminModule('Contributeur', 'proposals'), false);
  assert.equal(canPublishContent('Contributeur'), false);

  assert.equal(canAccessAdminModule('Éditeur', 'articles'), true);
  assert.equal(canAccessAdminModule('Éditeur', 'settings'), false);
  assert.equal(canPublishContent('Éditeur'), true);
  assert.equal(canModerateProposals('Éditeur'), false);

  assert.equal(canModerateProposals('Administrateur'), true);
  assert.equal(canAccessAdminModule('Administrateur', 'users'), false);
  assert.equal(canAccessAdminModule('Super administrateur', 'users'), true);
});
