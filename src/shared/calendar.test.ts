import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeIcsText, formatIcsDate, generateEventIcs } from './calendar';
import type { AlliageEvent } from './types';

test('escapeIcsText escapes reserved RFC 5545 characters', () => {
  assert.equal(
    escapeIcsText('Paris, France; Maroc\nLigne 2'),
    'Paris\\, France\\; Maroc\\nLigne 2'
  );
});

test('formatIcsDate normalizes ISO dates to YYYYMMDD', () => {
  assert.equal(formatIcsDate('2026-12-12'), '20261212');
  assert.equal(formatIcsDate('2026-10-19T14:00:00Z'), '20261019');
});

test('generateEventIcs produces valid VCALENDAR output with all-day bounds', () => {
  const evt: AlliageEvent = {
    id: 'evt-3',
    slug: 'atelier-almanach-2027',
    title: 'Atelier L’Almanach, Paris & Rabat',
    type: 'Conférence',
    date: '2026-12-31',
    displayDate: '31 décembre 2026',
    location: 'Paris, France',
    description: 'Session de travail ; priorités 2027.',
    imageUrl: '/img.jpg',
    imageAlt: 'Atelier',
    isPast: false,
    verified: true,
  };

  const ics = generateEventIcs(evt, 'https://alliage.net/');
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('END:VCALENDAR'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261231'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20270101'));
  assert.ok(ics.includes('SUMMARY:Atelier L’Almanach\\, Paris & Rabat — ALLIAGE'));
  assert.ok(ics.includes('URL:https://alliage.net/evenements/atelier-almanach-2027'));
});
