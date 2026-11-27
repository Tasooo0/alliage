import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShareUrls } from './share';

test('buildShareUrls encodes URL and title for LinkedIn, Facebook, and WhatsApp without X', () => {
  const targets = buildShareUrls(
    'https://alliage.net/nos-actions/audience-palais-royal',
    'Audience au Palais Royal : 18 propositions'
  );

  assert.equal('x' in targets, false);
  assert.ok(
    targets.linkedin.startsWith(
      'https://www.linkedin.com/sharing/share-offsite/?url='
    )
  );
  assert.ok(
    targets.linkedin.includes(
      encodeURIComponent('https://alliage.net/nos-actions/audience-palais-royal')
    )
  );
  assert.ok(targets.whatsapp.startsWith('https://wa.me/?text='));
  assert.ok(
    targets.whatsapp.includes(
      encodeURIComponent('Audience au Palais Royal : 18 propositions')
    )
  );
  assert.ok(
    targets.facebook.startsWith(
      'https://www.facebook.com/sharer/sharer.php?u='
    )
  );
});
