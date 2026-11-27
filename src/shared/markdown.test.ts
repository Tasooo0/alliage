import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyEditorFormatting,
  countArticleMetrics,
  insertImageMarkdown,
  parseArticleBlocks,
  parseInlineMarkdown,
} from './markdown';

test('parseArticleBlocks parses H1-H4, images with captions, callouts, lists, quotes, and dividers', () => {
  const md = [
    '# Grand titre',
    '## Section A',
    '### Sous-section B',
    '#### Intertitre C',
    '![Rencontre à Rabat|Audience officielle au Palais Royal](/uploads/photo.jpg)',
    '> Une citation marquante.',
    ':::encadre Point clé\nCoopération durable entre les deux rives.\n:::',
    '- Élément un\n- Élément deux',
    '1. Étape une\n2. Étape deux',
    '---',
    'Paragraphe avec **gras**, *italique* et [lien](https://alliage.net).',
  ].join('\n\n');

  const blocks = parseArticleBlocks(md);
  assert.equal(blocks[0].type, 'heading');
  assert.equal((blocks[0] as { level: number }).level, 1);
  assert.equal(blocks[1].type, 'heading');
  assert.equal((blocks[1] as { level: number }).level, 2);
  assert.equal(blocks[2].type, 'heading');
  assert.equal((blocks[2] as { level: number }).level, 3);
  assert.equal(blocks[3].type, 'heading');
  assert.equal((blocks[3] as { level: number }).level, 4);

  assert.deepEqual(blocks[4], {
    type: 'image',
    url: '/uploads/photo.jpg',
    alt: 'Rencontre à Rabat',
    caption: 'Audience officielle au Palais Royal',
  });
  assert.equal(blocks[5].type, 'quote');
  assert.deepEqual(blocks[6], {
    type: 'callout',
    title: 'Point clé',
    text: 'Coopération durable entre les deux rives.',
  });
  assert.deepEqual(blocks[7], {
    type: 'list',
    ordered: false,
    items: ['Élément un', 'Élément deux'],
  });
  assert.deepEqual(blocks[8], {
    type: 'list',
    ordered: true,
    items: ['Étape une', 'Étape deux'],
  });
  assert.equal(blocks[9].type, 'divider');
  assert.equal(blocks[10].type, 'paragraph');
});

test('parseInlineMarkdown parses bold, italic, code, and safe links while rejecting javascript URLs', () => {
  const segs = parseInlineMarkdown(
    'Un **mot fort**, *emphase*, `code`, [ALLIAGE](https://alliage.net) et [bad](javascript:alert(1)).'
  );
  assert.ok(segs.some((s) => s.type === 'bold' && s.text === 'mot fort'));
  assert.ok(segs.some((s) => s.type === 'italic' && s.text === 'emphase'));
  assert.ok(segs.some((s) => s.type === 'code' && s.text === 'code'));
  assert.ok(
    segs.some(
      (s) => s.type === 'link' && s.text === 'ALLIAGE' && s.href === 'https://alliage.net'
    )
  );
  assert.equal(
    segs.some((s) => s.type === 'link' && s.href.includes('javascript')),
    false
  );
});

test('countArticleMetrics ignores image URLs in word count and counts headings and images', () => {
  const md = `# Titre\n\n## Sous-titre\n\n![Photo|/uploads/test.jpg](https://cdn.example.com/very-long-url-slug.jpg)\n\nQuatre mots dans texte.`;
  const metrics = countArticleMetrics(md);
  assert.equal(metrics.headings, 2);
  assert.equal(metrics.images, 1);
  assert.equal(metrics.words, 7);
});

test('applyEditorFormatting and insertImageMarkdown insert H1/H2/bold/images cleanly', () => {
  const h1 = applyEditorFormatting('Intro.', 6, 6, 'h1');
  assert.equal(h1.nextValue, 'Intro.\n\n# Grand titre de section');

  const h2 = applyEditorFormatting('Bonjour', 0, 7, 'h2');
  assert.equal(h2.nextValue, '## Bonjour');

  const bold = applyEditorFormatting('Hello world', 6, 11, 'bold');
  assert.equal(bold.nextValue, 'Hello **world**');

  const img = insertImageMarkdown('Texte.', 6, 6, {
    url: '/uploads/rabat.jpg',
    alt: 'Rabat',
    caption: 'Palais Royal',
  });
  assert.equal(img.nextValue, 'Texte.\n\n![Rabat|Palais Royal](/uploads/rabat.jpg)');
});

test('parseArticleBlocks deduplicates heading IDs and strips inline markers from anchor IDs', () => {
  const blocks = parseArticleBlocks('## **Bilan** 2026\n\nTexte\n\n## Bilan 2026\n\n### `Synthèse`');
  const headings = blocks.filter((b) => b.type === 'heading');
  assert.equal(headings.length, 3);
  assert.equal(headings[0].id, 'bilan-2026');
  assert.equal(headings[1].id, 'bilan-2026-2');
  assert.equal(headings[2].id, 'synthese');
});
