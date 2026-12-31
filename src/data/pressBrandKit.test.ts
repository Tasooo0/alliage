import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  BRAND_COLOR_SPECS,
  BRAND_PROPORTIONS,
  BRAND_TYPEFACES,
  buildInstitutionalPressBrief,
  CHARTE_GRAPHIQUE_HTML_URL,
  CHARTE_GRAPHIQUE_LOGO_DARK_URL,
  CHARTE_GRAPHIQUE_LOGO_TRANSPARENT_URL,
  CHARTE_GRAPHIQUE_LOGO_URL,
  PRESS_PHOTOS,
} from './pressBrandKit';

test('all press brand kit asset paths exist inside public/', () => {
  const urls = [
    CHARTE_GRAPHIQUE_HTML_URL,
    CHARTE_GRAPHIQUE_LOGO_URL,
    CHARTE_GRAPHIQUE_LOGO_DARK_URL,
    CHARTE_GRAPHIQUE_LOGO_TRANSPARENT_URL,
    ...PRESS_PHOTOS.map((p) => p.url),
  ];
  for (const url of urls) {
    const filePath = join(process.cwd(), 'public', url.replace(/^\//, ''));
    assert.equal(existsSync(filePath), true, `Missing asset: ${filePath}`);
  }
});

test('brand palette matches official 2026 charte graphique hex values and sums to 100%', () => {
  const hexes = BRAND_COLOR_SPECS.map((c) => c.hex);
  assert.ok(hexes.includes('#006233'));
  assert.ok(hexes.includes('#C1272D'));
  assert.ok(hexes.includes('#020584'));
  assert.ok(hexes.includes('#17191D'));
  assert.ok(hexes.includes('#F5F3EF'));
  assert.equal(
    BRAND_PROPORTIONS.reduce((sum, item) => sum + item.percent, 0),
    100
  );
});

test('institutional press brief contains colors, typefaces, and press contacts', () => {
  const brief = buildInstitutionalPressBrief(
    {
      brandName: 'ALLIAGE',
      slogan: 'Deux Nations. Une Ambition.',
      foundingPrinciple: 'Test principe.',
      contactEmail: 'contact@alliage.net',
      pressEmail: 'presse@alliage.net',
      phone: '+212 6 60 21 03 52',
      publicationDirector: 'Mehdi Heurteloup',
      hostInfo: 'ALLIAGE',
      socialLinks: { linkedin: '', instagram: '', x: '', facebook: '' },
      defaultLanguage: 'fr',
      arabicReady: false,
    },
    [{ id: 'culture', name: 'Culture', description: 'Patrimoine' } as never],
    [
      {
        fullName: 'Hamid Lafredi',
        title: 'Président',
        category: 'Fondateur',
      } as never,
    ]
  );

  assert.match(brief, /#006233/);
  assert.match(brief, /#C1272D/);
  assert.match(brief, /#020584/);
  assert.match(brief, /Playfair/);
  assert.match(brief, /Poppins/);
  assert.match(brief, /presse@alliage\.net/);
  assert.match(brief, /Hamid Lafredi/);
  assert.equal(BRAND_TYPEFACES.length, 3);
  assert.equal(PRESS_PHOTOS.length, 5);
});
