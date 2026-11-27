import type {
  AlmanachProposal,
  PublicAlmanachProposal,
  UserRole,
} from './types';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export function ensureUniqueSlug(
  candidate: string,
  existingSlugs: Iterable<string>,
  fallbackPrefix = 'item'
): string {
  const taken = new Set(
    Array.from(existingSlugs, (s) => String(s).trim().toLowerCase()).filter(Boolean)
  );
  const base = sanitizeSlug(candidate) || sanitizeSlug(fallbackPrefix) || 'item';
  if (!taken.has(base)) return base;
  let counter = 2;
  while (counter < 10000) {
    const suffixed = `${base.slice(0, Math.max(1, 90 - (`-${counter}`).length))}-${counter}`;
    if (!taken.has(suffixed)) return suffixed;
    counter += 1;
  }
  return `${base.slice(0, 76)}-${Date.now()}`;
}

export function isValidRedirectRule(rule: {
  fromPath?: string;
  toPath?: string;
}): boolean {
  const from = (rule.fromPath || '').trim();
  const to = (rule.toPath || '').trim();
  if (!from || !to) return false;
  if (!from.startsWith('/') || from.startsWith('//')) return false;
  if (from.includes('?') || from.includes('#') || /\s/.test(from)) return false;
  const isInternal = to.startsWith('/') && !to.startsWith('//');
  const isHttp = to.startsWith('https://') || to.startsWith('http://');
  if (!isInternal && !isHttp) return false;
  if (/\s/.test(to)) return false;
  const normFrom = from.length > 1 ? from.replace(/\/+$/, '') : from;
  const normTo = isInternal && to.length > 1 ? to.replace(/\/+$/, '') : to;
  return normFrom !== normTo;
}

export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function calculateReadingTime(content: string): number {
  const words = content
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/:::[a-zA-Z0-9_-]*/g, ' ')
    .replace(/[#*_`>\[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 210));
}

export interface TocEntry {
  id: string;
  title: string;
  level: 1 | 2 | 3;
}

export function extractTableOfContents(markdownContent: string): TocEntry[] {
  const lines = markdownContent.replace(/\r\n/g, '\n').split('\n');
  const entries: TocEntry[] = [];
  const seenIds = new Map<string, number>();

  const nextHeadingId = (cleanTitle: string): string => {
    const base = sanitizeSlug(cleanTitle) || 'section';
    const count = (seenIds.get(base) || 0) + 1;
    seenIds.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('# ')) {
      const title = stripInlineMarkdown(line.slice(2).trim());
      if (title) {
        entries.push({ id: nextHeadingId(title), title, level: 1 });
      }
    } else if (line.startsWith('## ')) {
      const title = stripInlineMarkdown(line.slice(3).trim());
      if (title) {
        entries.push({ id: nextHeadingId(title), title, level: 2 });
      }
    } else if (line.startsWith('### ')) {
      const title = stripInlineMarkdown(line.slice(4).trim());
      if (title) {
        entries.push({ id: nextHeadingId(title), title, level: 3 });
      }
    }
  }
  return entries;
}

export function toPublicProposal(
  proposal: AlmanachProposal
): PublicAlmanachProposal {
  const authorLabel = proposal.consentPublicIdentity
    ? `${proposal.firstName.trim()} (${proposal.city.trim()})`
    : 'Contribution citoyenne anonyme';

  return {
    id: proposal.id,
    slug: proposal.slug,
    title: proposal.title,
    category: proposal.category,
    authorLabel,
    description: proposal.description,
    expectedImpact: proposal.expectedImpact,
    objectives: proposal.objectives,
    status: proposal.status,
    publishedAt: proposal.publishedAt,
  };
}

export function validateProposalInput(input: {
  firstName?: string;
  city?: string;
  email?: string;
  title?: string;
  category?: string;
  description?: string;
  expectedImpact?: string;
  consentPrivacy?: boolean;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.firstName || input.firstName.trim().length < 2) {
    errors.firstName = 'Veuillez renseigner votre prénom.';
  }
  if (!input.city || input.city.trim().length < 2) {
    errors.city = 'Veuillez indiquer votre ville.';
  }
  if (!input.email || !EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Veuillez saisir une adresse e-mail valide.';
  }
  if (!input.title || input.title.trim().length < 6) {
    errors.title = 'Le titre de la proposition doit contenir au moins 6 caractères.';
  }
  if (!input.category || input.category.trim().length < 2) {
    errors.category = 'Veuillez sélectionner un domaine.';
  }
  if (!input.description || input.description.trim().length < 25) {
    errors.description =
      'Veuillez détailler votre proposition (25 caractères minimum).';
  }
  if (!input.expectedImpact || input.expectedImpact.trim().length < 15) {
    errors.expectedImpact =
      'Veuillez préciser l’impact attendu (15 caractères minimum).';
  }
  if (!input.consentPrivacy) {
    errors.consentPrivacy =
      'Vous devez accepter la politique de confidentialité pour soumettre une proposition.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateApplicationInput(input: {
  fullName?: string;
  email?: string;
  city?: string;
  activity?: string;
  expertise?: string;
  motivation?: string;
  contribution?: string;
  availability?: string;
  consentPrivacy?: boolean;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.fullName || input.fullName.trim().length < 3) {
    errors.fullName = 'Veuillez renseigner votre nom complet.';
  }
  if (!input.email || !EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Veuillez saisir une adresse e-mail valide.';
  }
  if (!input.city || input.city.trim().length < 2) {
    errors.city = 'Veuillez indiquer votre ville de résidence.';
  }
  if (!input.activity || input.activity.trim().length < 3) {
    errors.activity = 'Veuillez préciser votre activité professionnelle.';
  }
  if (!input.expertise || input.expertise.trim().length < 3) {
    errors.expertise = 'Veuillez indiquer vos domaines d’expertise.';
  }
  if (!input.motivation || input.motivation.trim().length < 25) {
    errors.motivation =
      'Veuillez présenter vos motivations (25 caractères minimum).';
  }
  if (!input.contribution || input.contribution.trim().length < 15) {
    errors.contribution =
      'Veuillez décrire la contribution envisagée (15 caractères minimum).';
  }
  if (!input.availability || input.availability.trim().length < 2) {
    errors.availability = 'Veuillez indiquer votre disponibilité.';
  }
  if (!input.consentPrivacy) {
    errors.consentPrivacy =
      'Votre consentement au traitement de vos données est requis.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateContactInput(input: {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  consentPrivacy?: boolean;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.name || input.name.trim().length < 2) {
    errors.name = 'Veuillez renseigner votre nom.';
  }
  if (!input.email || !EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Veuillez saisir une adresse e-mail valide.';
  }
  if (!input.subject || input.subject.trim().length < 3) {
    errors.subject = 'Veuillez indiquer un objet.';
  }
  if (!input.message || input.message.trim().length < 15) {
    errors.message = 'Votre message doit contenir au moins 15 caractères.';
  }
  if (!input.consentPrivacy) {
    errors.consentPrivacy =
      'Veuillez confirmer avoir pris connaissance de la politique de confidentialité.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateNewsletterInput(input: {
  email?: string;
  consent?: boolean;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.email || !EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Veuillez saisir une adresse e-mail valide.';
  }
  if (!input.consent) {
    errors.consent =
      'Veuillez confirmer votre consentement pour recevoir les communications ALLIAGE.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export type AdminModuleId =
  | 'overview'
  | 'pages'
  | 'articles'
  | 'categories'
  | 'authors'
  | 'members'
  | 'actions'
  | 'proposals'
  | 'events'
  | 'press'
  | 'applications'
  | 'subscribers'
  | 'media'
  | 'seo'
  | 'settings'
  | 'users';

const ROLE_MODULES: Record<UserRole, AdminModuleId[]> = {
  'Super administrateur': [
    'overview',
    'pages',
    'articles',
    'categories',
    'authors',
    'members',
    'actions',
    'proposals',
    'events',
    'press',
    'applications',
    'subscribers',
    'media',
    'seo',
    'settings',
    'users',
  ],
  Administrateur: [
    'overview',
    'pages',
    'articles',
    'categories',
    'authors',
    'members',
    'actions',
    'proposals',
    'events',
    'press',
    'applications',
    'subscribers',
    'media',
    'seo',
    'settings',
  ],
  Éditeur: [
    'overview',
    'pages',
    'articles',
    'categories',
    'authors',
    'actions',
    'proposals',
    'events',
    'press',
    'media',
  ],
  Contributeur: ['overview', 'articles', 'media'],
};

export function canAccessAdminModule(
  role: UserRole,
  moduleId: AdminModuleId
): boolean {
  return ROLE_MODULES[role]?.includes(moduleId) ?? false;
}

export function canPublishContent(role: UserRole): boolean {
  return (
    role === 'Super administrateur' ||
    role === 'Administrateur' ||
    role === 'Éditeur'
  );
}

export function canModerateProposals(role: UserRole): boolean {
  return role === 'Super administrateur' || role === 'Administrateur';
}
