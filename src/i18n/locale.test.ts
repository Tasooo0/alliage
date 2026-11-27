import assert from 'node:assert/strict';
import test from 'node:test';
import { formatFrenchDate, getUiLabels, LOCALES } from './locale.ts';

test('formatFrenchDate formats YYYY-MM-DD without UTC timezone day shift', () => {
  assert.equal(formatFrenchDate('2026-12-12'), '12 décembre 2026');
  assert.equal(formatFrenchDate('2026-01-01'), '1 janvier 2026');
  assert.equal(formatFrenchDate('2026-10-15T14:30:00Z'), '15 octobre 2026');
  assert.equal(formatFrenchDate(''), '');
  assert.equal(formatFrenchDate('Prochainement'), 'Prochainement');
});

test('LOCALES and getUiLabels only expose French LTR copy', () => {
  assert.deepEqual(Object.keys(LOCALES), ['fr']);
  assert.equal(LOCALES.fr.dir, 'ltr');
  assert.equal(LOCALES.fr.ogLocale, 'fr_FR');
  const labels = getUiLabels('fr');
  assert.equal(labels.nav.home, 'Accueil');
  assert.equal(labels.nav.almanach, 'Almanach');
});
