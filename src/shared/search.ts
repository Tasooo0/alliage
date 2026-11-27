import type { PublicBootstrapData } from './types';

export function extractCleanPath(rawPath: string): string {
  const withoutHash = rawPath.split('#')[0] || '/';
  const withoutQuery = withoutHash.split('?')[0] || '/';
  const trimmed = withoutQuery.replace(/\/+$/, '');
  return trimmed || '/';
}

export function extractQueryParam(
  rawUrlOrSearch: string,
  key: string
): string | null {
  const qIndex = rawUrlOrSearch.indexOf('?');
  const searchPart =
    qIndex >= 0
      ? rawUrlOrSearch.slice(qIndex + 1).split('#')[0]
      : rawUrlOrSearch.startsWith('#')
      ? ''
      : rawUrlOrSearch;
  if (!searchPart) return null;
  const params = new URLSearchParams(searchPart);
  return params.get(key);
}

export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export type SearchResultType =
  | 'article'
  | 'action'
  | 'member'
  | 'proposal'
  | 'event'
  | 'press'
  | 'page';

export interface SearchResultItem {
  id: string;
  type: SearchResultType;
  typeLabel: string;
  title: string;
  subtitle: string;
  url: string;
  score: number;
}

export interface SearchResultsBundle {
  query: string;
  total: number;
  items: SearchResultItem[];
}

function scoreFields(
  queryNorm: string,
  title: string,
  secondary: string
): number {
  if (!queryNorm) return 0;
  const t = normalizeSearchText(title);
  const s = normalizeSearchText(secondary);
  if (t === queryNorm) return 100;
  if (t.startsWith(queryNorm)) return 80;
  if (t.includes(queryNorm)) return 60;
  if (s.includes(queryNorm)) return 30;
  const tokens = queryNorm.split(/\s+/).filter((tok) => tok.length >= 2);
  if (
    tokens.length > 1 &&
    tokens.every((tok) => t.includes(tok) || s.includes(tok))
  ) {
    return 45;
  }
  return 0;
}

export function searchAlliageContent(
  data: PublicBootstrapData,
  query: string
): SearchResultsBundle {
  const q = normalizeSearchText(query);
  if (q.length < 2) {
    return { query: query.trim(), total: 0, items: [] };
  }

  const results: SearchResultItem[] = [];

  for (const art of data.articles) {
    const score = scoreFields(
      q,
      art.title,
      `${art.category} ${art.excerpt} ${art.content}`
    );
    if (score > 0) {
      results.push({
        id: `art-${art.id}`,
        type: 'article',
        typeLabel: `Publication · ${art.category}`,
        title: art.title,
        subtitle: art.excerpt,
        url: `/actualites/${art.slug}`,
        score,
      });
    }
  }

  for (const act of data.actions) {
    const domainName =
      data.domains.find((d) => d.id === act.domainId)?.name || 'Action';
    const score = scoreFields(
      q,
      act.title,
      `${domainName} ${act.location} ${act.summary} ${act.description}`
    );
    if (score > 0) {
      results.push({
        id: `act-${act.id}`,
        type: 'action',
        typeLabel: `Action · ${domainName}`,
        title: act.title,
        subtitle: `${act.date} · ${act.location}`,
        url: `/nos-actions/${act.slug}`,
        score,
      });
    }
  }

  for (const m of data.members) {
    const score = scoreFields(
      q,
      m.fullName,
      `${m.category} ${m.title} ${m.city} ${m.shortBio} ${m.expertise.join(' ')}`
    );
    if (score > 0) {
      results.push({
        id: `mem-${m.id}`,
        type: 'member',
        typeLabel: `Réseau · ${m.category}`,
        title: m.fullName,
        subtitle: `${m.title} · ${m.city}`,
        url: `/le-reseau/${m.slug}`,
        score,
      });
    }
  }

  for (const prop of data.publishedProposals) {
    const score = scoreFields(
      q,
      prop.title,
      `${prop.category} ${prop.authorLabel} ${prop.description} ${prop.expectedImpact}`
    );
    if (score > 0) {
      results.push({
        id: `prop-${prop.id}`,
        type: 'proposal',
        typeLabel: `Almanach · ${prop.category}`,
        title: prop.title,
        subtitle: prop.authorLabel,
        url: `/almanach/${prop.slug}`,
        score,
      });
    }
  }

  for (const ev of data.events) {
    const score = scoreFields(
      q,
      ev.title,
      `${ev.type} ${ev.location} ${ev.displayDate} ${ev.description}`
    );
    if (score > 0) {
      results.push({
        id: `ev-${ev.id}`,
        type: 'event',
        typeLabel: `Événement · ${ev.type}`,
        title: ev.title,
        subtitle: `${ev.displayDate} · ${ev.location}`,
        url: `/evenements/${ev.slug}`,
        score,
      });
    }
  }

  for (const pr of data.pressReleases) {
    const score = scoreFields(
      q,
      pr.title,
      `${pr.category} ${pr.date} ${pr.summary} ${pr.content}`
    );
    if (score > 0) {
      results.push({
        id: `pr-${pr.id}`,
        type: 'press',
        typeLabel: `Presse · ${pr.category}`,
        title: pr.title,
        subtitle: pr.date,
        url: `/espace-presse`,
        score,
      });
    }
  }

  for (const page of data.pages) {
    const sectionsText = page.sections
      .map((s) => `${s.heading} ${s.body}`)
      .join(' ');
    const score = scoreFields(
      q,
      page.title,
      `${page.subtitle} ${sectionsText}`
    );
    if (score > 0) {
      results.push({
        id: `page-${page.id}`,
        type: 'page',
        typeLabel: 'Page institutionnelle',
        title: page.title,
        subtitle: page.subtitle,
        url: page.slug || '/',
        score,
      });
    }
  }

  results.sort((a, b) => b.score - a.score);

  return {
    query: query.trim(),
    total: results.length,
    items: results,
  };
}
