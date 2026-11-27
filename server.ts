import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import type { ViteDevServer } from 'vite';
import { loadDatabase, updateDatabase } from './src/server/store';
import { hashPassword, verifyPassword } from './src/server/seed';
import {
  canAccessAdminModule,
  canModerateProposals,
  canPublishContent,
  ensureUniqueSlug,
  isValidRedirectRule,
  sanitizeSlug,
  toPublicProposal,
  validateApplicationInput,
  validateContactInput,
  validateNewsletterInput,
  validateProposalInput,
  type AdminModuleId,
} from './src/shared/validation';
import { isSafeMediaUrl } from './src/shared/markdown';
import type {
  ActionInitiative,
  AdminUser,
  AlliageEvent,
  AlmanachProposal,
  Article,
  ArticleStatus,
  CategoryItem,
  ProposalStatus,
  PublicBootstrapData,
  UserRole,
} from './src/shared/types';

dotenv.config();

function resolveServerPort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const parsed = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
      return parsed;
    }
  }
  return 3000;
}

const PORT = resolveServerPort();
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(process.cwd() + 'alliage-secret').digest('hex');

interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(data, 'base64url').toString('utf-8')
    ) as SessionPayload;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        result[k] = decodeURIComponent(v);
      } catch {
        result[k] = v;
      }
    }
  }
  return result;
}

const ALLOWED_ARTICLE_STATUSES: ArticleStatus[] = ['draft', 'scheduled', 'published'];
const ALLOWED_USER_ROLES: UserRole[] = [
  'Super administrateur',
  'Administrateur',
  'Éditeur',
  'Contributeur',
];
const ALLOWED_APPLICATION_STATUSES = [
  'Reçue',
  "En cours d'examen",
  'Entretien',
  'Acceptée',
  'Non retenue',
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeSvgMarkup(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|xlink:href)\s*=\s*(?:"\s*(?:javascript|vbscript):[^"]*"|'\s*(?:javascript|vbscript):[^']*')/gi, '$1="#"');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Simple in-memory rate limiter for public forms & login
const rateBucket = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    if (rateBucket.size > 500) {
      for (const [k, v] of rateBucket.entries()) {
        if (now > v.resetAt) rateBucket.delete(k);
      }
    }
    const entry = rateBucket.get(key);
    if (!entry || now > entry.resetAt) {
      rateBucket.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (entry.count >= maxRequests) {
      return res.status(429).json({
        error:
          'Trop de requêtes effectuées en peu de temps. Merci de réessayer dans quelques instants.',
      });
    }
    entry.count += 1;
    return next();
  };
}

interface AuthedRequest extends Request {
  sessionUser?: SessionPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const cookies = parseCookies(req);
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : undefined;
  const token = bearerToken || cookies.alliage_session;
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Authentification requise.' });
  }
  const db = loadDatabase();
  const user = db.users.find((u) => u.id === payload.userId && u.active);
  if (!user) {
    return res.status(401).json({ error: 'Compte inactif ou introuvable.' });
  }
  req.sessionUser = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    exp: payload.exp,
  };
  return next();
}

function requireModule(moduleId: AdminModuleId) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.sessionUser) {
      return res.status(401).json({ error: 'Authentification requise.' });
    }
    if (!canAccessAdminModule(req.sessionUser.role, moduleId)) {
      return res
        .status(403)
        .json({ error: 'Permissions insuffisantes pour ce module.' });
    }
    return next();
  };
}

function getEffectiveArticleStatus(article: Article): ArticleStatus {
  if (
    article.status === 'scheduled' &&
    article.scheduledAt &&
    new Date(article.scheduledAt).getTime() <= Date.now()
  ) {
    return 'published';
  }
  return article.status;
}

function sanitizeUser(u: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  assignedArticleIds?: string[];
}): AdminUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    active: u.active,
    assignedArticleIds: u.assignedArticleIds,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Hardening headers compatible with cross-origin iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Ensure initial DB exists
  loadDatabase();

  // Redirect management middleware
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/src/')) {
      return next();
    }
    const db = loadDatabase();
    const normReqPath = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path;
    const match = db.seoSettings.redirects.find((r) => {
      const from = r.fromPath.trim();
      const normFrom = from.length > 1 ? from.replace(/\/+$/, '') : from;
      return normFrom === normReqPath && isValidRedirectRule(r);
    });
    if (match) {
      return res.redirect(match.statusCode === 302 ? 302 : 301, match.toPath.trim());
    }
    return next();
  });

  // SEO: robots.txt
  app.get('/robots.txt', (req, res) => {
    const db = loadDatabase();
    const base =
      process.env.APP_URL ||
      db.seoSettings.canonicalBaseUrl ||
      `${req.protocol}://${req.get('host')}`;
    res.type('text/plain');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /espace-administratif',
        'Disallow: /cms',
        'Disallow: /dashboard',
        'Disallow: /api/',
        `Sitemap: ${base.replace(/\/$/, '')}/sitemap.xml`,
      ].join('\n')
    );
  });

  // SEO: dynamic sitemap.xml
  app.get('/sitemap.xml', (req, res) => {
    const db = loadDatabase();
    const base = (
      process.env.APP_URL ||
      db.seoSettings.canonicalBaseUrl ||
      `${req.protocol}://${req.get('host')}`
    ).replace(/\/$/, '');

    const staticPaths = [
      '/',
      '/a-propos',
      '/le-reseau',
      '/nos-actions',
      '/actualites',
      '/almanach',
      '/evenements',
      '/espace-presse',
      '/rejoindre',
      '/contact',
      '/mentions-legales',
      '/politique-de-confidentialite',
      '/politique-de-cookies',
    ];

    const dynamicPaths = [
      ...db.members.map((m) => `/le-reseau/${m.slug}`),
      ...db.actions.map((a) => `/nos-actions/${a.slug}`),
      ...db.articles
        .filter((a) => getEffectiveArticleStatus(a) === 'published')
        .map((a) => `/actualites/${a.slug}`),
      ...db.proposals
        .filter((p) => p.status === 'Publiée')
        .map((p) => `/almanach/${p.slug}`),
      ...db.events.map((e) => `/evenements/${e.slug}`),
    ];

    const urls = [...staticPaths, ...dynamicPaths]
      .map(
        (p) =>
          `<url><loc>${escapeXml(`${base}${p}`)}</loc><changefreq>weekly</changefreq></url>`
      )
      .join('');

    res.type('application/xml');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`
    );
  });

  // Health endpoint for fast server readiness checks
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public bootstrap API
  app.get('/api/bootstrap', (_req, res) => {
    const db = loadDatabase();
    const publishedArticles = db.articles
      .filter((a) => getEffectiveArticleStatus(a) === 'published')
      .sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );

    const publishedProposals = db.proposals
      .filter((p) => p.status === 'Publiée')
      .sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt).getTime() -
          new Date(a.publishedAt || a.createdAt).getTime()
      )
      .map(toPublicProposal);

    const payload: PublicBootstrapData = {
      siteSettings: db.siteSettings,
      seoSettings: db.seoSettings,
      domains: db.domains,
      timeline: [...db.timeline].sort((a, b) => a.order - b.order),
      pages: db.pages,
      categories: db.categories,
      authors: db.authors,
      articles: publishedArticles,
      members: db.members,
      actions: db.actions,
      publishedProposals,
      events: db.events,
      pressReleases: db.pressReleases,
      media: db.media,
    };

    res.json(payload);
  });

  // Public form: Almanach Proposal submission
  app.post('/api/proposals', rateLimit(10, 60_000), (req, res) => {
    const body = req.body ?? {};
    if (body.website_hp) {
      // Honeypot field triggered
      return res.status(201).json({ ok: true });
    }
    const validation = validateProposalInput(body);
    if (!validation.valid) {
      return res
        .status(400)
        .json({ error: 'Formulaire incomplet', errors: validation.errors });
    }

    const id = `prop-${crypto.randomUUID().slice(0, 8)}`;
    updateDatabase((db) => {
      const slug = ensureUniqueSlug(
        String(body.title),
        db.proposals.map((p) => p.slug),
        id
      );
      db.proposals.unshift({
        id,
        slug,
        title: String(body.title).trim(),
        category: String(body.category).trim(),
        firstName: String(body.firstName).trim(),
        city: String(body.city).trim(),
        email: String(body.email).trim().toLowerCase(),
        consentPublicIdentity: Boolean(body.consentPublicIdentity),
        consentPrivacy: true,
        description: String(body.description).trim(),
        expectedImpact: String(body.expectedImpact).trim(),
        objectives: Array.isArray(body.objectives)
          ? body.objectives.map((o: unknown) => String(o).trim()).filter(Boolean)
          : undefined,
        status: 'Reçue',
        createdAt: new Date().toISOString(),
      });
    });

    return res.status(201).json({
      ok: true,
      message:
        'Votre proposition a bien été enregistrée. Elle sera examinée par le comité éditorial d’ALLIAGE selon la charte de L’Almanach.',
    });
  });

  // Public form: Membership application
  app.post('/api/applications', rateLimit(8, 60_000), (req, res) => {
    const body = req.body ?? {};
    if (body.website_hp) {
      return res.status(201).json({ ok: true });
    }
    const validation = validateApplicationInput(body);
    if (!validation.valid) {
      return res
        .status(400)
        .json({ error: 'Formulaire incomplet', errors: validation.errors });
    }

    const id = `app-${crypto.randomUUID().slice(0, 8)}`;
    updateDatabase((db) => {
      db.applications.unshift({
        id,
        fullName: String(body.fullName).trim(),
        email: String(body.email).trim().toLowerCase(),
        city: String(body.city).trim(),
        activity: String(body.activity).trim(),
        expertise: String(body.expertise).trim(),
        motivation: String(body.motivation).trim(),
        contribution: String(body.contribution).trim(),
        availability: String(body.availability).trim(),
        consentPrivacy: true,
        status: 'Reçue',
        createdAt: new Date().toISOString(),
      });
    });

    return res.status(201).json({
      ok: true,
      message:
        'Votre candidature a bien été transmise au comité d’ALLIAGE. Aucune adhésion n’est automatique : vous serez recontacté après étude de votre dossier.',
    });
  });

  // Public form: Contact message
  app.post('/api/contact', rateLimit(10, 60_000), (req, res) => {
    const body = req.body ?? {};
    if (body.website_hp) {
      return res.status(201).json({ ok: true });
    }
    const validation = validateContactInput(body);
    if (!validation.valid) {
      return res
        .status(400)
        .json({ error: 'Formulaire incomplet', errors: validation.errors });
    }

    const id = `msg-${crypto.randomUUID().slice(0, 8)}`;
    updateDatabase((db) => {
      db.contacts.unshift({
        id,
        name: String(body.name).trim(),
        email: String(body.email).trim().toLowerCase(),
        subject: String(body.subject).trim(),
        message: String(body.message).trim(),
        createdAt: new Date().toISOString(),
        read: false,
      });
    });

    return res.status(201).json({
      ok: true,
      message:
        'Votre message a bien été transmis à l’équipe ALLIAGE. Nous vous répondrons dans les meilleurs délais.',
    });
  });

  // Public form: Newsletter subscription
  app.post('/api/newsletter', rateLimit(12, 60_000), (req, res) => {
    const body = req.body ?? {};
    const validation = validateNewsletterInput(body);
    if (!validation.valid) {
      return res
        .status(400)
        .json({ error: 'Formulaire invalide', errors: validation.errors });
    }

    const email = String(body.email).trim().toLowerCase();
    updateDatabase((db) => {
      const existing = db.subscribers.find((s) => s.email === email);
      if (!existing) {
        db.subscribers.unshift({
          id: `sub-${crypto.randomUUID().slice(0, 8)}`,
          email,
          consent: true,
          createdAt: new Date().toISOString(),
        });
      }
    });

    return res.status(201).json({
      ok: true,
      message:
        'Votre inscription à la lettre d’information ALLIAGE est enregistrée.',
    });
  });

  // Auth: Login
  app.post('/api/auth/login', rateLimit(15, 60_000), (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ error: 'E-mail et mot de passe requis.' });
    }
    const db = loadDatabase();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
    );
    if (!user || !user.active || !verifyPassword(String(password), user.passwordHash)) {
      return res
        .status(401)
        .json({ error: 'Identifiants invalides ou compte désactivé.' });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    const isHttps =
      req.secure ||
      String(req.headers['x-forwarded-proto'] || '').includes('https');

    res.cookie('alliage_session', token, {
      httpOnly: true,
      sameSite: isHttps ? 'none' : 'lax',
      secure: isHttps,
      maxAge: 1000 * 60 * 60 * 12,
      path: '/',
    });

    return res.json({
      user: sanitizeUser(user),
      token,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const isHttps =
      req.secure ||
      String(req.headers['x-forwarded-proto'] || '').includes('https');
    res.clearCookie('alliage_session', {
      path: '/',
      sameSite: isHttps ? 'none' : 'lax',
      secure: isHttps,
    });
    res.json({ ok: true });
  });

  app.get('/api/auth/session', (req, res) => {
    const cookies = parseCookies(req);
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : undefined;
    const payload = verifyToken(bearerToken || cookies.alliage_session);
    if (!payload) {
      return res.json({ user: null });
    }
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === payload.userId && u.active);
    if (!user) return res.json({ user: null });
    return res.json({ user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.sessionUser!.userId);
    if (!user) return res.status(401).json({ error: 'Non authentifié' });
    return res.json({ user: sanitizeUser(user) });
  });

  // Admin: Full CMS state scoped by user role
  app.get('/api/admin/state', requireAuth, (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const user = db.users.find((u) => u.id === req.sessionUser!.userId)!;
    const role = user.role;

    const visibleArticles =
      role === 'Contributeur'
        ? db.articles.filter(
            (a) =>
              user.assignedArticleIds?.includes(a.id) ||
              a.authorId === user.id
          )
        : db.articles;

    return res.json({
      user: sanitizeUser(user),
      siteSettings: canAccessAdminModule(role, 'settings') ? db.siteSettings : null,
      seoSettings: canAccessAdminModule(role, 'seo') ? db.seoSettings : null,
      pages: canAccessAdminModule(role, 'pages') ? db.pages : [],
      timeline: canAccessAdminModule(role, 'pages') ? db.timeline : [],
      domains: canAccessAdminModule(role, 'pages') ? db.domains : [],
      categories: canAccessAdminModule(role, 'categories') ? db.categories : [],
      authors: canAccessAdminModule(role, 'authors') ? db.authors : [],
      articles: canAccessAdminModule(role, 'articles') ? visibleArticles : [],
      members: canAccessAdminModule(role, 'members') ? db.members : [],
      actions: canAccessAdminModule(role, 'actions') ? db.actions : [],
      proposals: canAccessAdminModule(role, 'proposals') ? db.proposals : [],
      events: canAccessAdminModule(role, 'events') ? db.events : [],
      pressReleases: canAccessAdminModule(role, 'press') ? db.pressReleases : [],
      applications: canAccessAdminModule(role, 'applications')
        ? db.applications
        : [],
      contacts: canAccessAdminModule(role, 'applications') ? db.contacts : [],
      subscribers: canAccessAdminModule(role, 'subscribers')
        ? db.subscribers
        : [],
      media: canAccessAdminModule(role, 'media') ? db.media : [],
      users: canAccessAdminModule(role, 'users')
        ? db.users.map(sanitizeUser)
        : [],
    });
  });

  // Admin: Articles CRUD
  app.post(
    '/api/admin/articles',
    requireAuth,
    requireModule('articles'),
    (req: AuthedRequest, res) => {
      const role = req.sessionUser!.role;
      const body = req.body ?? {};
      if (!body.title || !body.content) {
        return res.status(400).json({ error: 'Titre et contenu requis.' });
      }
      if (body.status !== undefined && !ALLOWED_ARTICLE_STATUSES.includes(body.status)) {
        return res.status(400).json({ error: 'Statut éditorial invalide.' });
      }
      const requestedStatus: ArticleStatus = body.status || 'draft';
      const finalStatus: ArticleStatus =
        canPublishContent(role) ? requestedStatus : 'draft';

      const id = `art-${crypto.randomUUID().slice(0, 8)}`;

      const sanitizedTags = Array.isArray(body.tags)
        ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
        : [];
      const sanitizedSources = Array.isArray(body.sources)
        ? body.sources.map((s: unknown) => String(s).trim()).filter(Boolean)
        : [];

      const article: Article = {
        id,
        slug: id,
        title: String(body.title).trim(),
        subtitle: body.subtitle ? String(body.subtitle).trim() : undefined,
        category: body.category || 'Actualité',
        excerpt: String(body.excerpt || '').trim(),
        content: String(body.content),
        imageUrl:
          String(body.imageUrl || '').trim() ||
          '/src/assets/images/hero_paris_rabat_bridge_1794663501715.jpg',
        imageAlt: String(body.imageAlt || body.title).trim(),
        imageCaption: body.imageCaption
          ? String(body.imageCaption).trim()
          : undefined,
        authorId: String(body.authorId || 'auth-1'),
        status: finalStatus,
        publishedAt: body.publishedAt || new Date().toISOString(),
        scheduledAt:
          finalStatus === 'scheduled'
            ? body.scheduledAt || new Date(Date.now() + 3600_000).toISOString()
            : body.scheduledAt || undefined,
        updatedAt: new Date().toISOString(),
        location: body.location ? String(body.location).trim() : undefined,
        tags: sanitizedTags.length > 0 ? sanitizedTags : undefined,
        featured: Boolean(body.featured),
        sources: sanitizedSources,
        seoTitle: String(body.seoTitle || body.title).trim(),
        seoDescription: String(body.seoDescription || body.excerpt || '').trim(),
        canonicalUrl: body.canonicalUrl
          ? String(body.canonicalUrl).trim()
          : undefined,
      };

      updateDatabase((db) => {
        article.slug = ensureUniqueSlug(
          String(body.slug || body.title),
          db.articles.map((a) => a.slug),
          id
        );
        db.articles.unshift(article);
        if (role === 'Contributeur') {
          const usr = db.users.find((u) => u.id === req.sessionUser!.userId);
          if (usr) {
            usr.assignedArticleIds = [...(usr.assignedArticleIds || []), id];
          }
        }
      });

      return res.status(201).json({ article });
    }
  );

  app.put(
    '/api/admin/articles/:id',
    requireAuth,
    requireModule('articles'),
    (req: AuthedRequest, res) => {
      const role = req.sessionUser!.role;
      const { id } = req.params;
      const db = loadDatabase();
      const idx = db.articles.findIndex((a) => a.id === id);
      if (idx === -1) {
        return res.status(404).json({ error: 'Article introuvable.' });
      }
      if (role === 'Contributeur') {
        const usr = db.users.find((u) => u.id === req.sessionUser!.userId);
        if (
          !usr?.assignedArticleIds?.includes(id) &&
          db.articles[idx].authorId !== req.sessionUser!.userId
        ) {
          return res
            .status(403)
            .json({ error: 'Accès limité aux articles qui vous sont assignés.' });
        }
      }

      const body = req.body ?? {};
      if (body.status !== undefined && !ALLOWED_ARTICLE_STATUSES.includes(body.status)) {
        return res.status(400).json({ error: 'Statut éditorial invalide.' });
      }
      const nextStatus: ArticleStatus = canPublishContent(role)
        ? body.status ?? db.articles[idx].status
        : 'draft';

      let updated!: Article;
      updateDatabase((draft) => {
        const prev = draft.articles[idx];
        const nextTags = Array.isArray(body.tags)
          ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
          : prev.tags;
        const nextSources = Array.isArray(body.sources)
          ? body.sources.map((s: unknown) => String(s).trim()).filter(Boolean)
          : prev.sources;
        const nextSlug =
          body.slug !== undefined && String(body.slug).trim()
            ? ensureUniqueSlug(
                String(body.slug),
                draft.articles.filter((a) => a.id !== id).map((a) => a.slug),
                prev.slug
              )
            : prev.slug;
        updated = {
          ...prev,
          title: body.title !== undefined ? String(body.title).trim() : prev.title,
          subtitle:
            body.subtitle !== undefined
              ? String(body.subtitle).trim() || undefined
              : prev.subtitle,
          slug: nextSlug,
          category: body.category ?? prev.category,
          excerpt:
            body.excerpt !== undefined ? String(body.excerpt).trim() : prev.excerpt,
          content:
            body.content !== undefined ? String(body.content) : prev.content,
          imageUrl:
            body.imageUrl !== undefined ? String(body.imageUrl) : prev.imageUrl,
          imageAlt:
            body.imageAlt !== undefined ? String(body.imageAlt) : prev.imageAlt,
          imageCaption:
            body.imageCaption !== undefined
              ? String(body.imageCaption).trim() || undefined
              : prev.imageCaption,
          authorId: body.authorId ?? prev.authorId,
          status: nextStatus,
          publishedAt: body.publishedAt ?? prev.publishedAt,
          scheduledAt:
            body.scheduledAt !== undefined
              ? body.scheduledAt || undefined
              : nextStatus === 'scheduled' && !prev.scheduledAt
              ? new Date(Date.now() + 3600_000).toISOString()
              : prev.scheduledAt,
          updatedAt: new Date().toISOString(),
          location:
            body.location !== undefined
              ? String(body.location).trim() || undefined
              : prev.location,
          tags: nextTags && nextTags.length > 0 ? nextTags : undefined,
          featured:
            body.featured !== undefined ? Boolean(body.featured) : prev.featured,
          sources: nextSources,
          seoTitle:
            body.seoTitle !== undefined ? String(body.seoTitle) : prev.seoTitle,
          seoDescription:
            body.seoDescription !== undefined
              ? String(body.seoDescription)
              : prev.seoDescription,
          canonicalUrl:
            body.canonicalUrl !== undefined
              ? String(body.canonicalUrl).trim() || undefined
              : prev.canonicalUrl,
        };
        draft.articles[idx] = updated;
      });

      return res.json({ article: updated });
    }
  );

  app.delete(
    '/api/admin/articles/:id',
    requireAuth,
    requireModule('articles'),
    (req: AuthedRequest, res) => {
      if (!canPublishContent(req.sessionUser!.role)) {
        return res
          .status(403)
          .json({ error: 'Seuls les éditeurs et administrateurs peuvent supprimer.' });
      }
      updateDatabase((db) => {
        db.articles = db.articles.filter((a) => a.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Categories & Authors
  app.post(
    '/api/admin/categories',
    requireAuth,
    requireModule('categories'),
    (req, res) => {
      const { name, description } = req.body ?? {};
      if (!name || !String(name).trim()) {
        return res.status(400).json({ error: 'Nom requis.' });
      }
      const id = `cat-${crypto.randomUUID().slice(0, 6)}`;
      const item = {
        id,
        name: String(name).trim() as CategoryItem['name'],
        slug: id,
        description: String(description || '').trim(),
      };
      updateDatabase((db) => {
        item.slug = ensureUniqueSlug(
          String(name),
          db.categories.map((c) => c.slug),
          id
        );
        db.categories.push(item);
      });
      return res.status(201).json({ category: item });
    }
  );

  app.put(
    '/api/admin/categories/:id',
    requireAuth,
    requireModule('categories'),
    (req, res) => {
      const { name, description } = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const cat = db.categories.find((c) => c.id === req.params.id);
        if (cat) {
          found = true;
          if (name && String(name).trim()) {
            cat.name = String(name).trim() as CategoryItem['name'];
            cat.slug = ensureUniqueSlug(
              String(name),
              db.categories.filter((c) => c.id !== req.params.id).map((c) => c.slug),
              cat.id
            );
          }
          if (description !== undefined)
            cat.description = String(description).trim();
        }
      });
      if (!found) return res.status(404).json({ error: 'Catégorie introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/categories/:id',
    requireAuth,
    requireModule('categories'),
    (req, res) => {
      updateDatabase((db) => {
        db.categories = db.categories.filter((c) => c.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/authors',
    requireAuth,
    requireModule('authors'),
    (req, res) => {
      const { name, role, bio } = req.body ?? {};
      if (!name) return res.status(400).json({ error: 'Nom requis.' });
      const author = {
        id: `auth-${crypto.randomUUID().slice(0, 6)}`,
        name: String(name).trim(),
        role: String(role || '').trim(),
        bio: String(bio || '').trim(),
      };
      updateDatabase((db) => {
        db.authors.push(author);
      });
      return res.status(201).json({ author });
    }
  );

  app.put(
    '/api/admin/authors/:id',
    requireAuth,
    requireModule('authors'),
    (req, res) => {
      const { name, role, bio } = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const author = db.authors.find((a) => a.id === req.params.id);
        if (author) {
          found = true;
          if (name !== undefined) author.name = String(name).trim();
          if (role !== undefined) author.role = String(role).trim();
          if (bio !== undefined) author.bio = String(bio).trim();
        }
      });
      if (!found) return res.status(404).json({ error: 'Auteur introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/authors/:id',
    requireAuth,
    requireModule('authors'),
    (req, res) => {
      updateDatabase((db) => {
        db.authors = db.authors.filter((a) => a.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Members CRUD
  app.post(
    '/api/admin/members',
    requireAuth,
    requireModule('members'),
    (req, res) => {
      const body = req.body ?? {};
      if (!body.fullName || !String(body.fullName).trim()) {
        return res.status(400).json({ error: 'Nom complet requis.' });
      }
      const id = `mem-${crypto.randomUUID().slice(0, 6)}`;
      const member = {
        id,
        slug: id,
        fullName: String(body.fullName).trim(),
        category: body.category || 'Membre actif',
        title: String(body.title || '').trim(),
        shortBio: String(body.shortBio || '').trim(),
        fullBio: String(body.fullBio || body.shortBio || '').trim(),
        expertise: Array.isArray(body.expertise)
          ? body.expertise.map((s: unknown) => String(s).trim()).filter(Boolean)
          : String(body.expertise || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
        domainId: body.domainId || 'citoyennete',
        roleInAlliage: String(body.roleInAlliage || '').trim(),
        city: String(body.city || '').trim(),
        photoUrl: body.photoUrl ? String(body.photoUrl).trim() : undefined,
        verified: true,
      };
      updateDatabase((db) => {
        member.slug = ensureUniqueSlug(
          String(body.fullName),
          db.members.map((m) => m.slug),
          id
        );
        db.members.push(member);
      });
      return res.status(201).json({ member });
    }
  );

  app.put(
    '/api/admin/members/:id',
    requireAuth,
    requireModule('members'),
    (req, res) => {
      const { id } = req.params;
      const body = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const idx = db.members.findIndex((m) => m.id === id);
        if (idx !== -1) {
          found = true;
          const prev = db.members[idx];
          const nextExpertise =
            body.expertise !== undefined
              ? Array.isArray(body.expertise)
                ? body.expertise.map((s: unknown) => String(s).trim()).filter(Boolean)
                : String(body.expertise)
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
              : prev.expertise;
          db.members[idx] = {
            ...prev,
            fullName:
              body.fullName !== undefined ? String(body.fullName).trim() : prev.fullName,
            category: body.category ?? prev.category,
            title: body.title !== undefined ? String(body.title).trim() : prev.title,
            shortBio:
              body.shortBio !== undefined ? String(body.shortBio).trim() : prev.shortBio,
            fullBio:
              body.fullBio !== undefined ? String(body.fullBio).trim() : prev.fullBio,
            expertise: nextExpertise,
            domainId: body.domainId ?? prev.domainId,
            roleInAlliage:
              body.roleInAlliage !== undefined
                ? String(body.roleInAlliage).trim()
                : prev.roleInAlliage,
            city: body.city !== undefined ? String(body.city).trim() : prev.city,
            photoUrl:
              body.photoUrl !== undefined
                ? String(body.photoUrl).trim() || undefined
                : prev.photoUrl,
            verified:
              body.verified !== undefined ? Boolean(body.verified) : prev.verified,
          };
        }
      });
      if (!found) return res.status(404).json({ error: 'Membre introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/members/:id',
    requireAuth,
    requireModule('members'),
    (req, res) => {
      updateDatabase((db) => {
        db.members = db.members.filter((m) => m.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Actions CRUD
  app.post(
    '/api/admin/actions',
    requireAuth,
    requireModule('actions'),
    (req, res) => {
      const body = req.body ?? {};
      if (!body.title || !String(body.title).trim()) {
        return res.status(400).json({ error: 'Titre requis.' });
      }
      const id = `act-${crypto.randomUUID().slice(0, 6)}`;
      const action: ActionInitiative = {
        id,
        slug: id,
        title: String(body.title).trim(),
        domainId: body.domainId || 'citoyennete',
        date: String(body.date || '').trim(),
        location: String(body.location || '').trim(),
        summary: String(body.summary || '').trim(),
        description: String(body.description || body.summary || '').trim(),
        objectives: Array.isArray(body.objectives)
          ? body.objectives.map((o: unknown) => String(o).trim()).filter(Boolean)
          : [],
        participants: Array.isArray(body.participants)
          ? body.participants.map((p: unknown) => String(p).trim()).filter(Boolean)
          : [],
        outcomes: String(body.outcomes || '').trim(),
        imageUrl:
          String(body.imageUrl || '').trim() ||
          '/src/assets/images/action_culture_arts_1794663503394.jpg',
        imageAlt: String(body.imageAlt || body.title).trim(),
        relatedArticleSlugs: [],
        verified: true,
      };
      updateDatabase((db) => {
        action.slug = ensureUniqueSlug(
          String(body.title),
          db.actions.map((a) => a.slug),
          id
        );
        db.actions.unshift(action);
      });
      return res.status(201).json({ action });
    }
  );

  app.put(
    '/api/admin/actions/:id',
    requireAuth,
    requireModule('actions'),
    (req, res) => {
      const body = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const idx = db.actions.findIndex((a) => a.id === req.params.id);
        if (idx !== -1) {
          found = true;
          const prev = db.actions[idx];
          db.actions[idx] = {
            ...prev,
            title: body.title !== undefined ? String(body.title).trim() : prev.title,
            domainId: body.domainId ?? prev.domainId,
            date: body.date !== undefined ? String(body.date).trim() : prev.date,
            location:
              body.location !== undefined ? String(body.location).trim() : prev.location,
            summary:
              body.summary !== undefined ? String(body.summary).trim() : prev.summary,
            description:
              body.description !== undefined
                ? String(body.description).trim()
                : prev.description,
            outcomes:
              body.outcomes !== undefined ? String(body.outcomes).trim() : prev.outcomes,
            objectives: Array.isArray(body.objectives)
              ? body.objectives.map((o: unknown) => String(o).trim()).filter(Boolean)
              : prev.objectives,
            participants: Array.isArray(body.participants)
              ? body.participants.map((p: unknown) => String(p).trim()).filter(Boolean)
              : prev.participants,
            imageUrl:
              body.imageUrl !== undefined ? String(body.imageUrl).trim() : prev.imageUrl,
            imageAlt:
              body.imageAlt !== undefined ? String(body.imageAlt).trim() : prev.imageAlt,
          };
        }
      });
      if (!found) return res.status(404).json({ error: 'Action introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/actions/:id',
    requireAuth,
    requireModule('actions'),
    (req, res) => {
      updateDatabase((db) => {
        db.actions = db.actions.filter((a) => a.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Almanach Proposal moderation workflow
  app.put(
    '/api/admin/proposals/:id',
    requireAuth,
    requireModule('proposals'),
    (req: AuthedRequest, res) => {
      if (!canModerateProposals(req.sessionUser!.role)) {
        return res.status(403).json({
          error:
            'Seuls les administrateurs peuvent modifier le statut des propositions.',
        });
      }
      const { id } = req.params;
      const { status, adminNotes, objectives } = req.body ?? {};
      const allowed: ProposalStatus[] = [
        'Reçue',
        "En cours d'examen",
        'Retenue',
        'Publiée',
        'Non retenue',
      ];
      if (status && !allowed.includes(status)) {
        return res.status(400).json({ error: 'Statut invalide.' });
      }
      let updated: AlmanachProposal | null = null;
      updateDatabase((db) => {
        const prop = db.proposals.find((p) => p.id === id);
        if (prop) {
          if (status) {
            prop.status = status;
            if (status === 'Publiée' && !prop.publishedAt) {
              prop.publishedAt = new Date().toISOString();
            }
          }
          if (adminNotes !== undefined) prop.adminNotes = String(adminNotes);
          if (Array.isArray(objectives)) prop.objectives = objectives;
          updated = prop;
        }
      });
      if (!updated) {
        return res.status(404).json({ error: 'Proposition introuvable.' });
      }
      return res.json({ proposal: updated });
    }
  );

  app.delete(
    '/api/admin/proposals/:id',
    requireAuth,
    requireModule('proposals'),
    (req: AuthedRequest, res) => {
      if (!canModerateProposals(req.sessionUser!.role)) {
        return res.status(403).json({
          error: 'Seuls les administrateurs peuvent supprimer des propositions.',
        });
      }
      updateDatabase((db) => {
        db.proposals = db.proposals.filter((p) => p.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Events CRUD
  app.post(
    '/api/admin/events',
    requireAuth,
    requireModule('events'),
    (req, res) => {
      const body = req.body ?? {};
      if (!body.title || !String(body.title).trim() || !body.date) {
        return res.status(400).json({ error: 'Titre et date requis.' });
      }
      const id = `evt-${crypto.randomUUID().slice(0, 6)}`;
      const event: AlliageEvent = {
        id,
        slug: id,
        title: String(body.title).trim(),
        type: body.type || 'Conférence',
        date: String(body.date),
        displayDate: String(body.displayDate || body.date),
        location: String(body.location || '').trim(),
        description: String(body.description || '').trim(),
        imageUrl:
          String(body.imageUrl || '').trim() ||
          '/src/assets/images/action_palais_rabat_1794663504529.jpg',
        imageAlt: String(body.imageAlt || body.title).trim(),
        registrationUrl: body.registrationUrl
          ? String(body.registrationUrl).trim()
          : undefined,
        report: body.report ? String(body.report).trim() : undefined,
        isPast: Boolean(body.isPast),
        verified: true,
      };
      updateDatabase((db) => {
        event.slug = ensureUniqueSlug(
          String(body.title),
          db.events.map((e) => e.slug),
          id
        );
        db.events.unshift(event);
      });
      return res.status(201).json({ event });
    }
  );

  app.put(
    '/api/admin/events/:id',
    requireAuth,
    requireModule('events'),
    (req, res) => {
      const body = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const idx = db.events.findIndex((e) => e.id === req.params.id);
        if (idx !== -1) {
          found = true;
          const prev = db.events[idx];
          db.events[idx] = {
            ...prev,
            title: body.title !== undefined ? String(body.title).trim() : prev.title,
            type: body.type ?? prev.type,
            date: body.date !== undefined ? String(body.date) : prev.date,
            displayDate:
              body.displayDate !== undefined
                ? String(body.displayDate)
                : prev.displayDate,
            location:
              body.location !== undefined ? String(body.location).trim() : prev.location,
            description:
              body.description !== undefined
                ? String(body.description).trim()
                : prev.description,
            registrationUrl:
              body.registrationUrl !== undefined
                ? String(body.registrationUrl).trim() || undefined
                : prev.registrationUrl,
            report:
              body.report !== undefined
                ? String(body.report).trim() || undefined
                : prev.report,
            imageUrl:
              body.imageUrl !== undefined ? String(body.imageUrl).trim() : prev.imageUrl,
            imageAlt:
              body.imageAlt !== undefined ? String(body.imageAlt).trim() : prev.imageAlt,
            isPast: body.isPast !== undefined ? Boolean(body.isPast) : prev.isPast,
          };
        }
      });
      if (!found) return res.status(404).json({ error: 'Événement introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/events/:id',
    requireAuth,
    requireModule('events'),
    (req, res) => {
      updateDatabase((db) => {
        db.events = db.events.filter((e) => e.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Press Releases CRUD
  app.post(
    '/api/admin/press',
    requireAuth,
    requireModule('press'),
    (req, res) => {
      const body = req.body ?? {};
      if (!body.title || !body.content) {
        return res.status(400).json({ error: 'Titre et contenu requis.' });
      }
      const item = {
        id: `pr-${crypto.randomUUID().slice(0, 6)}`,
        title: String(body.title).trim(),
        date: String(
          body.date ||
            new Date().toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })
        ),
        category: body.category || 'Communiqué officiel',
        summary: String(body.summary || '').trim(),
        content: String(body.content).trim(),
      };
      updateDatabase((db) => {
        db.pressReleases.unshift(item);
      });
      return res.status(201).json({ pressRelease: item });
    }
  );

  app.put(
    '/api/admin/press/:id',
    requireAuth,
    requireModule('press'),
    (req, res) => {
      const body = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const pr = db.pressReleases.find((p) => p.id === req.params.id);
        if (pr) {
          found = true;
          if (body.title !== undefined) pr.title = String(body.title).trim();
          if (body.date !== undefined) pr.date = String(body.date).trim();
          if (body.category !== undefined) pr.category = body.category;
          if (body.summary !== undefined) pr.summary = String(body.summary).trim();
          if (body.content !== undefined) pr.content = String(body.content).trim();
        }
      });
      if (!found) return res.status(404).json({ error: 'Communiqué introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/press/:id',
    requireAuth,
    requireModule('press'),
    (req, res) => {
      updateDatabase((db) => {
        db.pressReleases = db.pressReleases.filter((p) => p.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Membership Applications & Contacts
  app.put(
    '/api/admin/applications/:id',
    requireAuth,
    requireModule('applications'),
    (req, res) => {
      const { status, adminNotes } = req.body ?? {};
      if (status !== undefined && !ALLOWED_APPLICATION_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Statut de candidature invalide.' });
      }
      let found = false;
      updateDatabase((db) => {
        const item = db.applications.find((a) => a.id === req.params.id);
        if (item) {
          found = true;
          if (status) item.status = status;
          if (adminNotes !== undefined) item.adminNotes = String(adminNotes);
        }
      });
      if (!found) {
        return res.status(404).json({ error: 'Candidature introuvable.' });
      }
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/applications/:id',
    requireAuth,
    requireModule('applications'),
    (req, res) => {
      updateDatabase((db) => {
        db.applications = db.applications.filter((a) => a.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  app.put(
    '/api/admin/contacts/:id',
    requireAuth,
    requireModule('applications'),
    (req, res) => {
      const { read } = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const msg = db.contacts.find((c) => c.id === req.params.id);
        if (msg) {
          found = true;
          if (typeof read === 'boolean') msg.read = read;
        }
      });
      if (!found) return res.status(404).json({ error: 'Message introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/contacts/:id',
    requireAuth,
    requireModule('applications'),
    (req, res) => {
      updateDatabase((db) => {
        db.contacts = db.contacts.filter((c) => c.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/subscribers/:id',
    requireAuth,
    requireModule('subscribers'),
    (req, res) => {
      updateDatabase((db) => {
        db.subscribers = db.subscribers.filter((s) => s.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Pages, Domains & Timeline
  app.put(
    '/api/admin/pages/:id',
    requireAuth,
    requireModule('pages'),
    (req, res) => {
      const body = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const page = db.pages.find((p) => p.id === req.params.id);
        if (page) {
          found = true;
          if (body.title !== undefined) page.title = String(body.title).trim();
          if (body.subtitle !== undefined)
            page.subtitle = String(body.subtitle).trim();
          if (Array.isArray(body.sections)) {
            page.sections = body.sections
              .filter(
                (s: unknown): s is { id?: unknown; heading?: unknown; body?: unknown } =>
                  Boolean(s && typeof s === 'object')
              )
              .map((s: { id?: unknown; heading?: unknown; body?: unknown }, idx: number) => ({
                id: String(s.id || `sec-${idx + 1}`).trim(),
                heading: String(s.heading || '').trim(),
                body: String(s.body || '').trim(),
              }));
          }
          if (body.seoTitle !== undefined)
            page.seoTitle = String(body.seoTitle).trim();
          if (body.seoDescription !== undefined)
            page.seoDescription = String(body.seoDescription).trim();
          page.updatedAt = new Date().toISOString();
        }
      });
      if (!found) return res.status(404).json({ error: 'Page introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.put(
    '/api/admin/domains/:id',
    requireAuth,
    requireModule('pages'),
    (req, res) => {
      const body = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const dom = db.domains.find((d) => d.id === req.params.id);
        if (dom) {
          found = true;
          if (body.name !== undefined && String(body.name).trim())
            dom.name = String(body.name).trim();
          if (body.description !== undefined)
            dom.description = String(body.description).trim();
          if (body.imageUrl !== undefined)
            dom.imageUrl = String(body.imageUrl).trim();
          if (body.imageAlt !== undefined)
            dom.imageAlt = String(body.imageAlt).trim();
        }
      });
      if (!found) return res.status(404).json({ error: 'Domaine introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/timeline',
    requireAuth,
    requireModule('pages'),
    (req, res) => {
      const { date, title, description } = req.body ?? {};
      if (!date || !title) {
        return res.status(400).json({ error: 'Date et titre requis.' });
      }
      const milestone = {
        id: `ms-${crypto.randomUUID().slice(0, 6)}`,
        date: String(date).trim(),
        title: String(title).trim(),
        description: String(description || '').trim(),
        verified: true,
        order: Date.now(),
      };
      updateDatabase((db) => {
        db.timeline.push(milestone);
      });
      return res.status(201).json({ milestone });
    }
  );

  app.put(
    '/api/admin/timeline/:id',
    requireAuth,
    requireModule('pages'),
    (req, res) => {
      const { date, title, description } = req.body ?? {};
      let found = false;
      updateDatabase((db) => {
        const ms = db.timeline.find((m) => m.id === req.params.id);
        if (ms) {
          found = true;
          if (date !== undefined) ms.date = String(date).trim();
          if (title !== undefined) ms.title = String(title).trim();
          if (description !== undefined)
            ms.description = String(description).trim();
        }
      });
      if (!found) return res.status(404).json({ error: 'Jalon introuvable.' });
      return res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/timeline/:id',
    requireAuth,
    requireModule('pages'),
    (req, res) => {
      updateDatabase((db) => {
        db.timeline = db.timeline.filter((m) => m.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: Media Library (safe URL / base64 image registration)
  app.post(
    '/api/admin/media',
    requireAuth,
    requireModule('media'),
    (req, res) => {
      const { title, alt, dataUrl, url } = req.body ?? {};
      if (!title || !String(title).trim()) {
        return res.status(400).json({ error: 'Titre requis.' });
      }
      let finalUrl = String(url || '').trim();

      if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
        const match = dataUrl.match(
          /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,(.+)$/
        );
        if (!match) {
          return res
            .status(400)
            .json({ error: 'Format image non supporté (PNG, JPEG, WebP, SVG).' });
        }
        const ext = match[1] === 'svg+xml' ? 'svg' : match[1] === 'jpeg' ? 'jpg' : match[1];
        let buf = Buffer.from(match[2], 'base64');
        if (buf.length > 3 * 1024 * 1024) {
          return res.status(400).json({ error: 'Fichier supérieur à 3 Mo.' });
        }
        if (ext === 'svg') {
          const cleanSvg = sanitizeSvgMarkup(buf.toString('utf-8'));
          buf = Buffer.from(cleanSvg, 'utf-8');
        }
        const uploadDir = path.resolve(process.cwd(), 'data/uploads');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        const baseName = sanitizeSlug(String(title)) || 'media';
        const fileName = `${baseName}-${Date.now()}.${ext}`;
        fs.writeFileSync(path.join(uploadDir, fileName), buf);
        finalUrl = `/uploads/${fileName}`;
      } else if (finalUrl && !isSafeMediaUrl(finalUrl)) {
        return res
          .status(400)
          .json({ error: 'URL de média invalide (utiliser https://, http:// ou /).' });
      }

      if (!finalUrl) {
        return res.status(400).json({ error: 'Image ou URL requise.' });
      }

      const asset = {
        id: `med-${crypto.randomUUID().slice(0, 6)}`,
        title: String(title).trim(),
        alt: String(alt || title).trim(),
        url: finalUrl,
        type: 'image' as const,
        uploadedAt: new Date().toISOString(),
      };
      updateDatabase((db) => {
        db.media.unshift(asset);
      });
      return res.status(201).json({ media: asset });
    }
  );

  app.delete(
    '/api/admin/media/:id',
    requireAuth,
    requireModule('media'),
    (req, res) => {
      updateDatabase((db) => {
        db.media = db.media.filter((m) => m.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Admin: SEO & Site Settings
  app.put(
    '/api/admin/seo',
    requireAuth,
    requireModule('seo'),
    (req, res) => {
      const body = req.body ?? {};
      let nextRedirects:
        | { id: string; fromPath: string; toPath: string; statusCode: 301 | 302 }[]
        | undefined;
      if (body.redirects !== undefined) {
        if (!Array.isArray(body.redirects)) {
          return res.status(400).json({ error: 'Liste de redirections invalide.' });
        }
        nextRedirects = [];
        for (const r of body.redirects) {
          if (!r || typeof r !== 'object' || !isValidRedirectRule(r)) {
            return res.status(400).json({
              error:
                'Règle de redirection invalide (source /..., destination /... ou https://..., sans boucle).',
            });
          }
          nextRedirects.push({
            id: String(r.id || `red-${crypto.randomUUID().slice(0, 6)}`).trim(),
            fromPath: String(r.fromPath).trim(),
            toPath: String(r.toPath).trim(),
            statusCode: r.statusCode === 302 ? 302 : 301,
          });
        }
      }

      updateDatabase((db) => {
        db.seoSettings = {
          ...db.seoSettings,
          siteName:
            body.siteName !== undefined
              ? String(body.siteName).trim()
              : db.seoSettings.siteName,
          defaultTitle:
            body.defaultTitle !== undefined
              ? String(body.defaultTitle).trim()
              : db.seoSettings.defaultTitle,
          defaultDescription:
            body.defaultDescription !== undefined
              ? String(body.defaultDescription).trim()
              : db.seoSettings.defaultDescription,
          canonicalBaseUrl:
            body.canonicalBaseUrl !== undefined
              ? String(body.canonicalBaseUrl).trim()
              : db.seoSettings.canonicalBaseUrl,
          redirects: nextRedirects ?? db.seoSettings.redirects,
        };
      });
      return res.json({ ok: true });
    }
  );

  app.put(
    '/api/admin/settings',
    requireAuth,
    requireModule('settings'),
    (req, res) => {
      const body = req.body ?? {};
      const nextSocial = body.socialLinks;
      if (nextSocial && typeof nextSocial === 'object') {
        for (const key of ['linkedin', 'instagram', 'facebook'] as const) {
          const val = nextSocial[key];
          if (typeof val === 'string' && val.trim()) {
            const trimmed = val.trim();
            if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
              return res.status(400).json({
                error: `Lien réseau social invalide (${key}) : utilisez https:// ou http://.`,
              });
            }
          }
        }
      }
      updateDatabase((db) => {
        db.siteSettings = {
          ...db.siteSettings,
          brandName:
            body.brandName !== undefined
              ? String(body.brandName).trim()
              : db.siteSettings.brandName,
          slogan:
            body.slogan !== undefined
              ? String(body.slogan).trim()
              : db.siteSettings.slogan,
          foundingPrinciple:
            body.foundingPrinciple !== undefined
              ? String(body.foundingPrinciple).trim()
              : db.siteSettings.foundingPrinciple,
          contactEmail:
            body.contactEmail !== undefined
              ? String(body.contactEmail).trim()
              : db.siteSettings.contactEmail,
          pressEmail:
            body.pressEmail !== undefined
              ? String(body.pressEmail).trim()
              : db.siteSettings.pressEmail,
          phone:
            body.phone !== undefined
              ? String(body.phone).trim()
              : db.siteSettings.phone,
          publicationDirector:
            body.publicationDirector !== undefined
              ? String(body.publicationDirector).trim()
              : db.siteSettings.publicationDirector,
          hostInfo:
            body.hostInfo !== undefined
              ? String(body.hostInfo).trim()
              : db.siteSettings.hostInfo,
          defaultLanguage: 'fr',
          arabicReady: false,
          socialLinks:
            nextSocial && typeof nextSocial === 'object'
              ? {
                  linkedin:
                    typeof nextSocial.linkedin === 'string'
                      ? nextSocial.linkedin.trim()
                      : db.siteSettings.socialLinks.linkedin,
                  instagram:
                    typeof nextSocial.instagram === 'string'
                      ? nextSocial.instagram.trim()
                      : db.siteSettings.socialLinks.instagram,
                  x: db.siteSettings.socialLinks.x,
                  facebook:
                    typeof nextSocial.facebook === 'string'
                      ? nextSocial.facebook.trim()
                      : db.siteSettings.socialLinks.facebook,
                }
              : db.siteSettings.socialLinks,
        };
      });
      return res.json({ ok: true });
    }
  );

  app.get(
    '/api/admin/export',
    requireAuth,
    requireModule('settings'),
    (_req, res) => {
      const db = loadDatabase();
      return res.json({
        exportedAt: new Date().toISOString(),
        siteSettings: db.siteSettings,
        seoSettings: db.seoSettings,
        domains: db.domains,
        pages: db.pages,
        timeline: db.timeline,
        categories: db.categories,
        authors: db.authors,
        articles: db.articles,
        members: db.members,
        actions: db.actions,
        proposals: db.proposals,
        events: db.events,
        pressReleases: db.pressReleases,
        applications: db.applications,
        contacts: db.contacts,
        subscribers: db.subscribers,
        media: db.media,
        users: db.users.map(sanitizeUser),
      });
    }
  );

  // Admin: User & Permissions management (Super Admin only)
  app.put(
    '/api/admin/users/:id',
    requireAuth,
    requireModule('users'),
    (req: AuthedRequest, res) => {
      const { role, active, assignedArticleIds } = req.body ?? {};
      if (role !== undefined && !ALLOWED_USER_ROLES.includes(role)) {
        return res.status(400).json({ error: 'Rôle administrateur invalide.' });
      }
      const db = loadDatabase();
      const target = db.users.find((u) => u.id === req.params.id);
      if (!target) {
        return res.status(404).json({ error: 'Utilisateur introuvable.' });
      }
      if (
        req.params.id === req.sessionUser!.userId &&
        (active === false || (role !== undefined && role !== target.role))
      ) {
        return res.status(400).json({
          error:
            'Impossible de suspendre ou rétrograder votre propre session active.',
        });
      }
      const nextRole = role !== undefined ? role : target.role;
      const nextActive = typeof active === 'boolean' ? active : target.active;
      const remainingActiveSuperAdmins = db.users.filter((u) => {
        if (u.id === target.id) {
          return nextActive && nextRole === 'Super administrateur';
        }
        return u.active && u.role === 'Super administrateur';
      }).length;
      if (remainingActiveSuperAdmins < 1) {
        return res.status(400).json({
          error: 'Au moins un Super administrateur actif doit être conservé.',
        });
      }

      updateDatabase((draft) => {
        const usr = draft.users.find((u) => u.id === req.params.id);
        if (usr) {
          if (role !== undefined) usr.role = role;
          if (typeof active === 'boolean') usr.active = active;
          if (Array.isArray(assignedArticleIds)) {
            usr.assignedArticleIds = assignedArticleIds.map((aid: unknown) =>
              String(aid)
            );
          }
        }
      });
      return res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/users',
    requireAuth,
    requireModule('users'),
    (req, res) => {
      const { name, email, role, password } = req.body ?? {};
      if (!name || !email || !role || !password) {
        return res
          .status(400)
          .json({ error: 'Nom, e-mail, rôle et mot de passe requis.' });
      }
      if (!ALLOWED_USER_ROLES.includes(role)) {
        return res.status(400).json({ error: 'Rôle administrateur invalide.' });
      }
      const normalizedEmail = String(email).trim().toLowerCase();
      if (!EMAIL_RE.test(normalizedEmail)) {
        return res.status(400).json({ error: 'Adresse e-mail invalide.' });
      }
      if (String(password).length < 8) {
        return res.status(400).json({
          error: 'Le mot de passe doit contenir au moins 8 caractères.',
        });
      }
      const currentDb = loadDatabase();
      if (
        currentDb.users.some((u) => u.email.toLowerCase() === normalizedEmail)
      ) {
        return res.status(409).json({
          error: 'Un compte administrateur existe déjà avec cette adresse e-mail.',
        });
      }
      const user = {
        id: `usr-${crypto.randomUUID().slice(0, 6)}`,
        name: String(name).trim(),
        email: normalizedEmail,
        role: role as UserRole,
        active: true,
        passwordHash: hashPassword(String(password)),
      };
      updateDatabase((db) => {
        db.users.push(user);
      });
      return res.status(201).json({ user: sanitizeUser(user) });
    }
  );

  app.delete(
    '/api/admin/users/:id',
    requireAuth,
    requireModule('users'),
    (req: AuthedRequest, res) => {
      if (req.params.id === req.sessionUser!.userId) {
        return res.status(400).json({
          error: 'Impossible de supprimer votre propre session active.',
        });
      }
      updateDatabase((db) => {
        db.users = db.users.filter((u) => u.id !== req.params.id);
      });
      return res.json({ ok: true });
    }
  );

  // Serve uploaded media safely
  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'data/uploads'), {
      setHeaders: (res, filePath) => {
        if (filePath.toLowerCase().endsWith('.svg')) {
          res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
        }
      },
    })
  );

  // Serve generated editorial images statically as well
  app.use(
    '/src/assets/images',
    express.static(path.resolve(process.cwd(), 'src/assets/images'))
  );

  // Ensure unknown /api/* endpoints return JSON 404 rather than HTML SPA fallback
  app.all('/api/*', (_req, res) => {
    return res.status(404).json({ error: 'Point d’accès API introuvable.' });
  });

  // Vite dev middleware or production static serving
  let viteServer: ViteDevServer | null = null;
  let initVite: (() => void) | null = null;
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    let vitePromise: Promise<ViteDevServer> | null = null;
    const ensureVite = (): Promise<ViteDevServer> => {
      if (vitePromise) return vitePromise;
      const disableHmr = process.env.DISABLE_HMR === 'true';
      vitePromise = import('vite')
        .then(({ createServer }) =>
          createServer({
            server: {
              middlewareMode: true,
              ...(disableHmr ? { hmr: false, ws: false } : {}),
            },
            appType: 'spa',
          })
        )
        .then((vite) => {
          viteServer = vite;
          return vite;
        });
      vitePromise.catch((err) => {
        console.error('Failed to initialize Vite middleware:', err);
      });
      return vitePromise;
    };
    initVite = () => {
      void ensureVite();
    };
    app.use(async (req, res, next) => {
      try {
        const vite = await ensureVite();
        return vite.middlewares(req, res, next);
      } catch (err) {
        return next(err);
      }
    });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALLIAGE platform running on http://localhost:${PORT}`);
    if (initVite) {
      setImmediate(initVite);
    }
  });

  httpServer.on('error', (err) => {
    console.error('HTTP server failed to start:', err);
    process.exit(1);
  });

  const shutdown = () => {
    httpServer.close(() => {
      if (viteServer) {
        void viteServer.close().finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start ALLIAGE server:', err);
  process.exit(1);
});
