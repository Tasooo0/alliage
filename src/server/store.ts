import fs from 'node:fs';
import path from 'node:path';
import { createInitialSeed, type DatabaseState } from './seed';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'alliage-db.json');

type PersistedDatabase = DatabaseState & { _seedVersion?: number };

let memoryDb: PersistedDatabase | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): DatabaseState {
  if (memoryDb) return memoryDb;
  ensureDir();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedDatabase;
      let changed = false;
      const seed = createInitialSeed();

      // One-time non-destructive migration to include upcoming workshop evt-3 if DB predates v2
      if (!parsed._seedVersion || parsed._seedVersion < 2) {
        if (!parsed.events.some((e) => e.id === 'evt-3')) {
          const upcoming = seed.events.find((e) => e.id === 'evt-3');
          if (upcoming) {
            parsed.events.unshift(upcoming);
          }
        }
        parsed._seedVersion = 2;
        changed = true;
      }

      // v3 migration: apply official ALLIAGE photography, founder portraits, and @alliageofficial link
      if (parsed._seedVersion < 3) {
        if (
          !parsed.siteSettings.socialLinks.instagram ||
          parsed.siteSettings.socialLinks.instagram === 'https://www.instagram.com'
        ) {
          parsed.siteSettings.socialLinks.instagram =
            seed.siteSettings.socialLinks.instagram;
        }

        // Attach real studio portraits to seeded founders if no custom photoUrl set
        for (const seedMember of seed.members) {
          if (!seedMember.photoUrl) continue;
          const existing = parsed.members.find((m) => m.id === seedMember.id);
          if (existing && !existing.photoUrl) {
            existing.photoUrl = seedMember.photoUrl;
          }
        }

        // Upgrade seeded articles/actions/events/domains still pointing to generic artwork
        for (const seedArt of seed.articles) {
          const existing = parsed.articles.find((a) => a.id === seedArt.id);
          if (existing && existing.imageUrl.startsWith('/src/assets/images/')) {
            existing.imageUrl = seedArt.imageUrl;
            existing.imageAlt = seedArt.imageAlt;
            if (!existing.imageCaption && seedArt.imageCaption) {
              existing.imageCaption = seedArt.imageCaption;
            }
          }
        }
        for (const seedAct of seed.actions) {
          const existing = parsed.actions.find((a) => a.id === seedAct.id);
          if (existing && existing.imageUrl.startsWith('/src/assets/images/')) {
            existing.imageUrl = seedAct.imageUrl;
            existing.imageAlt = seedAct.imageAlt;
          }
        }
        for (const seedEvt of seed.events) {
          const existing = parsed.events.find((e) => e.id === seedEvt.id);
          if (existing && existing.imageUrl.startsWith('/src/assets/images/')) {
            existing.imageUrl = seedEvt.imageUrl;
            existing.imageAlt = seedEvt.imageAlt;
          }
        }
        for (const seedDom of seed.domains) {
          const existing = parsed.domains.find((d) => d.id === seedDom.id);
          if (existing && existing.imageUrl.startsWith('/src/assets/images/')) {
            existing.imageUrl = seedDom.imageUrl;
            existing.imageAlt = seedDom.imageAlt;
          }
        }

        // Prepend missing official ALLIAGE photos into media library
        const existingUrls = new Set(parsed.media.map((m) => m.url));
        const existingIds = new Set(parsed.media.map((m) => m.id));
        const newMedia = seed.media.filter(
          (m) => !existingIds.has(m.id) && !existingUrls.has(m.url)
        );
        if (newMedia.length > 0) {
          parsed.media = [...newMedia, ...parsed.media];
        }

        parsed._seedVersion = 3;
        changed = true;
      }

      // v4 migration: remove André Azoulay member profile entry from Le Réseau
      if (parsed._seedVersion < 4) {
        const beforeCount = parsed.members.length;
        parsed.members = parsed.members.filter(
          (m) => m.id !== 'mem-honor' && m.slug !== 'andre-azoulay'
        );
        if (parsed.members.length !== beforeCount) {
          changed = true;
        }
        parsed._seedVersion = 4;
        changed = true;
      }

      // v5 migration: remove Arabic language option and lock portal to French
      if (parsed._seedVersion < 5) {
        if (parsed.siteSettings) {
          parsed.siteSettings.defaultLanguage = 'fr';
          parsed.siteSettings.arabicReady = false;
        }
        parsed._seedVersion = 5;
        changed = true;
      }

      // v6 migration: remove internal CMS meta-copy leaks and standardize French typography
      if (parsed._seedVersion < 6) {
        const mem1 = parsed.members.find((m) => m.id === 'mem-1');
        if (mem1 && mem1.fullBio.includes('via l’administration éditoriale')) {
          const seedMem1 = seed.members.find((m) => m.id === 'mem-1');
          if (seedMem1) mem1.fullBio = seedMem1.fullBio;
        }
        const mem2 = parsed.members.find((m) => m.id === 'mem-2');
        if (mem2 && mem2.roleInAlliage === 'Fondateur · Directeur de publication') {
          mem2.roleInAlliage = 'Fondateur · Directeur de la publication';
        }
        const mem6 = parsed.members.find((m) => m.id === 'mem-6');
        if (mem6) {
          if (mem6.title === "Directeur adjoint d'établissement sportif") {
            mem6.title = 'Directeur adjoint d’établissement sportif';
          }
          if (mem6.fullBio.includes("d'établissement")) {
            mem6.fullBio = mem6.fullBio.replace(/d'établissement/g, 'd’établissement');
          }
        }
        const mem11 = parsed.members.find((m) => m.id === 'mem-11');
        if (mem11) {
          if (mem11.title === "Gestionnaire d'investissements financiers") {
            mem11.title = 'Gestionnaire d’investissements financiers';
          }
          if (mem11.fullBio.includes("d'investissements")) {
            mem11.fullBio = mem11.fullBio.replace(/d'investissements/g, 'd’investissements');
          }
        }
        const act3 = parsed.actions.find((a) => a.id === 'act-3');
        if (act3 && act3.outcomes && act3.outcomes.includes('Fiches projets éditables')) {
          const seedAct3 = seed.actions.find((a) => a.id === 'act-3');
          if (seedAct3?.outcomes) act3.outcomes = seedAct3.outcomes;
        }
        const art2 = parsed.articles.find((a) => a.id === 'art-2');
        if (art2 && art2.seoTitle === "L'Almanach ALLIAGE — Propositions citoyennes Maroc-France") {
          art2.seoTitle = 'L’Almanach ALLIAGE — Propositions citoyennes Maroc–France';
        }
        parsed._seedVersion = 6;
        changed = true;
      }

      // v7 migration: merge all seeded PageContent records so every public page is CMS-editable
      if (parsed._seedVersion < 7) {
        if (!Array.isArray(parsed.pages)) {
          parsed.pages = [];
        }
        const existingPageIds = new Set(parsed.pages.map((p) => p.id));
        const missingPages = seed.pages.filter((p) => !existingPageIds.has(p.id));
        if (missingPages.length > 0) {
          // Order pages cleanly following seed order while preserving customized records
          const customOrExisting = new Map(parsed.pages.map((p) => [p.id, p]));
          const ordered: typeof parsed.pages = [];
          for (const seedPage of seed.pages) {
            const match = customOrExisting.get(seedPage.id);
            if (match) {
              ordered.push(match);
              customOrExisting.delete(seedPage.id);
            } else {
              ordered.push(seedPage);
            }
          }
          for (const extra of customOrExisting.values()) {
            ordered.push(extra);
          }
          parsed.pages = ordered;
        }
        parsed._seedVersion = 7;
        changed = true;
      }

      if (changed) {
        saveDatabase(parsed);
      }
      memoryDb = parsed;
      return memoryDb;
    } catch {
      // Recover cleanly with verified seed if file is corrupted
    }
  }
  const initial: PersistedDatabase = { ...createInitialSeed(), _seedVersion: 7 };
  memoryDb = initial;
  saveDatabase(memoryDb);
  return memoryDb;
}

export function saveDatabase(state: DatabaseState): void {
  const persisted = state as PersistedDatabase;
  if (!persisted._seedVersion) persisted._seedVersion = 7;
  memoryDb = persisted;
  ensureDir();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(persisted, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function updateDatabase(
  mutator: (db: DatabaseState) => void
): DatabaseState {
  const db = loadDatabase();
  mutator(db);
  saveDatabase(db);
  return db;
}
