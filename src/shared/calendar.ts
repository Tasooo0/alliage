import type { AlliageEvent } from './types';

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function formatIcsDate(isoDate: string): string {
  const clean = isoDate.replace(/[^0-9]/g, '').slice(0, 8);
  if (clean.length === 8) return clean;
  return '20261212';
}

function addOneDayIcs(yyyymmdd: string): string {
  const year = Number(yyyymmdd.slice(0, 4));
  const month = Number(yyyymmdd.slice(4, 6)) - 1;
  const day = Number(yyyymmdd.slice(6, 8));
  const dt = new Date(Date.UTC(year, month, day + 1));
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function generateEventIcs(
  event: AlliageEvent,
  baseUrl = 'https://alliage.net'
): string {
  const dtStart = formatIcsDate(event.date);
  const dtEnd = addOneDayIcs(dtStart);
  const url = `${baseUrl.replace(/\/$/, '')}/evenements/${event.slug}`;
  const summary = escapeIcsText(`${event.title} — ALLIAGE`);
  const description = escapeIcsText(
    `${event.type} · ${event.description}${event.report ? `\n\nCompte rendu : ${event.report}` : ''}`
  );
  const location = escapeIcsText(event.location);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ALLIAGE//Agenda Officiel//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@alliage.net`,
    `DTSTAMP:${dtStart}T090000Z`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `DTEND;VALUE=DATE:${dtEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
