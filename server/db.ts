import { createClient as createWebClient, type Client } from '@libsql/client/web';
import crypto from 'node:crypto';
import {
  HERO_IMAGE,
  HERO_IMAGES,
  JOURNAL_ENTRIES,
  MODEL_IMAGE,
  PORTFOLIO_CATEGORIES,
  PRACTICE_IMAGE,
  PROJECTS,
  type EnquiryItem,
  type JournalEntry,
  type PortfolioCategoryItem,
  type ProjectItem,
} from '../src/data/formtectureData.ts';
import {
  createDefaultSiteContent,
  createEmptySiteContent,
  type SiteContent,
} from '../src/data/siteContent.ts';

let clientInstance: Client | null = null;
let initPromise: Promise<void> | null = null;

export function isTursoCloudConfigured(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL?.trim());
}

export function isServerlessOrProd(): boolean {
  return (
    Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production'
  );
}

/**
 * In production/Vercel, persistence is ONLY active when TURSO_DATABASE_URL is configured.
 * Never writes local-studio.db onto read-only/ephemeral serverless filesystems.
 * Locally in `npm run dev`, falls back cleanly to `file:local-studio.db`.
 */
export function isPersistenceEnabled(): boolean {
  if (isTursoCloudConfigured()) return true;
  return !isServerlessOrProd();
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super('Database not configured');
    this.name = 'DatabaseNotConfiguredError';
  }
}

async function ensureDbClient(): Promise<Client> {
  if (!isPersistenceEnabled()) {
    throw new DatabaseNotConfiguredError();
  }
  if (clientInstance) return clientInstance;

  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (tursoUrl && !tursoUrl.startsWith('file:')) {
    clientInstance = createWebClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
    });
  } else {
    const { createClient } = await import('@libsql/client');
    clientInstance = createClient({
      url: tursoUrl || 'file:local-studio.db',
    });
  }

  return clientInstance;
}

export function getDb(): Client {
  if (!isPersistenceEnabled()) {
    throw new DatabaseNotConfiguredError();
  }
  if (clientInstance) return clientInstance;

  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (tursoUrl && !tursoUrl.startsWith('file:')) {
    clientInstance = createWebClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
    });
    return clientInstance;
  }

  throw new Error('Database client not initialized. Call initDatabase() first.');
}

async function createSchemaTables(db: Client): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS portfolio_categories (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      category_line TEXT NOT NULL,
      meta_line TEXT NOT NULL,
      image TEXT NOT NULL,
      image_orientation TEXT NOT NULL DEFAULT 'vertical',
      translations_json TEXT NOT NULL DEFAULT '{}',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_static_seed INTEGER NOT NULL DEFAULT 0
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      floor TEXT NOT NULL,
      title TEXT NOT NULL,
      location TEXT NOT NULL,
      year TEXT NOT NULL,
      typology TEXT NOT NULL,
      portfolio_category TEXT NOT NULL,
      category_line TEXT NOT NULL,
      medium TEXT NOT NULL,
      context TEXT NOT NULL,
      lead TEXT NOT NULL,
      image TEXT NOT NULL,
      image_orientation TEXT NOT NULL DEFAULT 'horizontal',
      gallery_json TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      translations_json TEXT NOT NULL DEFAULT '{}',
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_static_seed INTEGER NOT NULL DEFAULT 0
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      image TEXT NOT NULL,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      credit_label TEXT NOT NULL,
      credit_value TEXT NOT NULL,
      secondary_label TEXT NOT NULL,
      secondary_value TEXT NOT NULL,
      intro_paragraphs_json TEXT NOT NULL,
      large_heading TEXT NOT NULL,
      large_heading_text TEXT NOT NULL,
      sub_heading TEXT NOT NULL,
      sub_heading_text TEXT NOT NULL,
      details_json TEXT NOT NULL,
      translations_json TEXT NOT NULL DEFAULT '{}',
      featured INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_static_seed INTEGER NOT NULL DEFAULT 0
    )
  `);

  // Idempotent schema upgrades for existing SQLite / Turso tables
  await upgradeExistingTablesColumns(
    db,
    new Set(['portfolio_categories', 'projects', 'journal_entries']),
  );

  await db.execute(`
    CREATE TABLE IF NOT EXISTS _studio_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      organisation TEXT NOT NULL,
      location TEXT NOT NULL,
      subject TEXT NOT NULL,
      scope TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NEW',
      created_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS admin_credentials (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS login_attempts (
      ip_hash TEXT PRIMARY KEY,
      attempts INTEGER NOT NULL DEFAULT 0,
      reset_at INTEGER NOT NULL
    )
  `);
}

async function upgradeExistingTablesColumns(
  db: Client,
  existingNames: Set<string>,
): Promise<void> {
  for (const table of ['portfolio_categories', 'projects', 'journal_entries'] as const) {
    if (!existingNames.has(table)) continue;
    const info = await db.execute(`PRAGMA table_info(${table})`);
    const colNames = new Set(info.rows.map((r) => String(r.name)));
    if (!colNames.has('translations_json')) {
      await db.execute(
        `ALTER TABLE ${table} ADD COLUMN translations_json TEXT NOT NULL DEFAULT '{}'`,
      );
    }
    if (!colNames.has('is_static_seed')) {
      await db.execute(
        `ALTER TABLE ${table} ADD COLUMN is_static_seed INTEGER NOT NULL DEFAULT 0`,
      );
    }
    if (table === 'portfolio_categories' && !colNames.has('image_orientation')) {
      await db.execute(
        `ALTER TABLE portfolio_categories ADD COLUMN image_orientation TEXT NOT NULL DEFAULT 'vertical'`,
      );
    }
    if (table === 'projects' && !colNames.has('image_orientation')) {
      await db.execute(
        `ALTER TABLE projects ADD COLUMN image_orientation TEXT NOT NULL DEFAULT 'horizontal'`,
      );
    }
    if (table === 'journal_entries' && !colNames.has('gallery_json')) {
      await db.execute(
        `ALTER TABLE journal_entries ADD COLUMN gallery_json TEXT NOT NULL DEFAULT '[]'`,
      );
    }
  }
}

async function ensureStudioMetaTable(db: Client): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS _studio_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);
}

async function isDatabaseWipedFlag(db: Client): Promise<boolean> {
  await ensureStudioMetaTable(db);
  const res = await db.execute({
    sql: "SELECT value FROM _studio_meta WHERE key = 'db_wiped' LIMIT 1",
    args: [],
  });
  return String(res.rows[0]?.value ?? '') === '1';
}

async function setDatabaseWipedFlag(db: Client, wiped: boolean): Promise<void> {
  await ensureStudioMetaTable(db);
  await db.execute({
    sql: `INSERT INTO _studio_meta (key, value, updated_at)
          VALUES ('db_wiped', ?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [wiped ? '1' : '0', new Date().toISOString()],
  });
}

function createEmptyPortfolioPayload(): PublicPortfolioPayload {
  return {
    heroImage: '',
    heroImages: [],
    practiceImage: '',
    modelImage: '',
    categories: [],
    projects: [],
    journalEntries: [],
    siteContent: createEmptySiteContent(),
    staticCodePurged: true,
    dataMeta: {
      source: 'memory',
      dbConnected: false,
      tursoConfigured: isTursoCloudConfigured(),
      tablesPresent: 0,
      fetchedAt: new Date().toISOString(),
    },
  };
}

async function seedBaselineToDb(
  db: Client,
  options?: { markStatic?: boolean },
): Promise<{
  categories: number;
  projects: number;
  journal: number;
  siteSettings: number;
}> {
  const nowIso = new Date().toISOString();
  const staticNum = options?.markStatic ? 1 : 0;
  const staticFlag = options?.markStatic ? '1' : '0';

  const existingSettingsRes = await db.execute(
    `SELECT key, value FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image', 'model_image', 'site_content')`,
  );
  const settingsMap = new Map<string, string>();
  for (const r of existingSettingsRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      settingsMap.set(r.key, r.value);
    }
  }

  const statements: Array<{ sql: string; args: Array<string | number> }> = [];
  let restoredSiteSettings = 0;

  const pushSetting = (key: string, val: string, trackStatic = false) => {
    statements.push({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [key, val, nowIso],
    });
    if (trackStatic) {
      statements.push({
        sql: `INSERT INTO site_settings (key, value, updated_at)
              VALUES (?, ?, ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [`${key}_is_static`, staticFlag, nowIso],
      });
    }
  };

  let existingHeroSlides: string[] = [];
  try {
    const parsed = JSON.parse(settingsMap.get('hero_images') ?? '[]') as unknown;
    if (Array.isArray(parsed)) {
      existingHeroSlides = parsed.filter(
        (u): u is string => typeof u === 'string' && u.trim().length > 0,
      );
    }
  } catch {
    existingHeroSlides = [];
  }

  if (existingHeroSlides.length === 0) {
    pushSetting('hero_images', JSON.stringify(HERO_IMAGES), true);
    pushSetting('hero_image', HERO_IMAGE, true);
    restoredSiteSettings += 1;
  } else if (!(settingsMap.get('hero_image') ?? '').trim()) {
    pushSetting('hero_image', existingHeroSlides[0], true);
  }

  if (!(settingsMap.get('practice_image') ?? '').trim()) {
    pushSetting('practice_image', PRACTICE_IMAGE, true);
    restoredSiteSettings += 1;
  }

  if (!(settingsMap.get('model_image') ?? '').trim()) {
    pushSetting('model_image', MODEL_IMAGE, true);
    restoredSiteSettings += 1;
  }

  let hasValidSiteContent = false;
  const rawSiteContent = settingsMap.get('site_content');
  if (rawSiteContent) {
    try {
      const parsed = JSON.parse(rawSiteContent) as Partial<SiteContent>;
      hasValidSiteContent = Boolean(
        parsed &&
          (parsed.heroWordmark?.trim() ||
            (Array.isArray(parsed.practiceDisciplines) && parsed.practiceDisciplines.length > 0)),
      );
    } catch {
      hasValidSiteContent = false;
    }
  }
  if (!hasValidSiteContent) {
    pushSetting('site_content', JSON.stringify(createDefaultSiteContent()), true);
    restoredSiteSettings += 1;
  }

  const [catCountRes, projCountRes, journalCountRes] = await Promise.all([
    db.execute('SELECT COUNT(*) AS count FROM portfolio_categories'),
    db.execute('SELECT COUNT(*) AS count FROM projects'),
    db.execute('SELECT COUNT(*) AS count FROM journal_entries'),
  ]);

  let restoredCategories = 0;
  if (Number(catCountRes.rows[0]?.count ?? 0) === 0) {
    for (let i = 0; i < PORTFOLIO_CATEGORIES.length; i += 1) {
      const cat = PORTFOLIO_CATEGORIES[i];
      statements.push({
        sql: `INSERT OR IGNORE INTO portfolio_categories (
                id, code, title, category_line, meta_line, image, image_orientation, translations_json, sort_order, is_static_seed
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          cat.id,
          cat.code,
          cat.title,
          cat.categoryLine,
          cat.metaLine,
          cat.image,
          cat.imageOrientation === 'horizontal' ? 'horizontal' : 'vertical',
          JSON.stringify(cat.translations ?? {}),
          i,
          staticNum,
        ],
      });
    }
    restoredCategories = PORTFOLIO_CATEGORIES.length;
  }

  let restoredProjects = 0;
  if (Number(projCountRes.rows[0]?.count ?? 0) === 0) {
    for (let i = 0; i < PROJECTS.length; i += 1) {
      const proj = PROJECTS[i];
      statements.push({
        sql: `INSERT OR IGNORE INTO projects (
                id, floor, title, location, year, typology, portfolio_category,
                category_line, medium, context, lead, image, image_orientation, gallery_json, steps_json,
                translations_json, featured, sort_order, is_static_seed
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          proj.id,
          proj.floor,
          proj.title,
          proj.location,
          proj.year,
          proj.typology,
          proj.portfolioCategory,
          proj.categoryLine,
          proj.medium,
          proj.context,
          proj.lead,
          proj.image,
          proj.imageOrientation === 'vertical' ? 'vertical' : 'horizontal',
          JSON.stringify(proj.gallery),
          JSON.stringify(proj.steps),
          JSON.stringify(proj.translations ?? {}),
          proj.featured ? 1 : 0,
          i,
          staticNum,
        ],
      });
    }
    restoredProjects = PROJECTS.length;
  }

  let restoredJournal = 0;
  if (Number(journalCountRes.rows[0]?.count ?? 0) === 0) {
    for (let i = 0; i < JOURNAL_ENTRIES.length; i += 1) {
      const entry = JOURNAL_ENTRIES[i];
      statements.push({
        sql: `INSERT OR IGNORE INTO journal_entries (
                id, date, category, title, subtitle, image, gallery_json,
                credit_label, credit_value, secondary_label, secondary_value,
                intro_paragraphs_json, large_heading, large_heading_text,
                sub_heading, sub_heading_text, details_json, translations_json, featured, sort_order, is_static_seed
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          entry.id,
          entry.date,
          entry.category,
          entry.title,
          entry.subtitle,
          entry.image,
          JSON.stringify(entry.gallery ?? []),
          entry.creditLabel,
          entry.creditValue,
          entry.secondaryLabel,
          entry.secondaryValue,
          JSON.stringify(entry.introParagraphs),
          entry.largeHeading,
          entry.largeHeadingText,
          entry.subHeading,
          entry.subHeadingText,
          JSON.stringify(entry.details),
          JSON.stringify(entry.translations ?? {}),
          entry.featured ? 1 : 0,
          i,
          staticNum,
        ],
      });
    }
    restoredJournal = JOURNAL_ENTRIES.length;
  }

  if (statements.length > 0) {
    await db.batch(statements, 'write');
  }

  return {
    categories: restoredCategories,
    projects: restoredProjects,
    journal: restoredJournal,
    siteSettings: restoredSiteSettings,
  };
}

let autoSyncPromise: Promise<void> | null = null;

async function hasAnyLiveDatabaseContent(db: Client): Promise<boolean> {
  const [catCountRes, projCountRes, journalCountRes, settingsRes] = await Promise.all([
    db.execute('SELECT COUNT(*) AS count FROM portfolio_categories'),
    db.execute('SELECT COUNT(*) AS count FROM projects'),
    db.execute('SELECT COUNT(*) AS count FROM journal_entries'),
    db.execute(
      `SELECT key, value FROM site_settings WHERE key IN ('hero_images', 'hero_image', 'site_content')`,
    ),
  ]);

  const rowTotal =
    Number(catCountRes.rows[0]?.count ?? 0) +
    Number(projCountRes.rows[0]?.count ?? 0) +
    Number(journalCountRes.rows[0]?.count ?? 0);
  if (rowTotal > 0) return true;

  for (const r of settingsRes.rows) {
    const key = String(r.key ?? '');
    const val = String(r.value ?? '').trim();
    if (!val) continue;
    if (key === 'hero_image' && val.length > 0) return true;
    if (key === 'hero_images') {
      try {
        const parsed = JSON.parse(val) as unknown;
        if (Array.isArray(parsed) && parsed.some((u) => typeof u === 'string' && u.trim())) {
          return true;
        }
      } catch {
        // ignore invalid json
      }
    }
    if (key === 'site_content') {
      try {
        const parsed = JSON.parse(val) as Partial<SiteContent>;
        if (
          parsed?.heroWordmark?.trim() ||
          (Array.isArray(parsed?.practiceDisciplines) && parsed.practiceDisciplines.length > 0)
        ) {
          return true;
        }
      } catch {
        // ignore invalid json
      }
    }
  }
  return false;
}

async function runSchemaAndSeed(): Promise<void> {
  const db = await ensureDbClient();
  await createSchemaTables(db);
  await setDatabaseWipedFlag(db, false);

  const hasContent = await hasAnyLiveDatabaseContent(db);
  if (!hasContent) {
    await seedBaselineToDb(db, { markStatic: false });
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('static_code_purged', '1', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [new Date().toISOString()],
    });
  }
}

/**
 * Memoized once-per-instance database schema & seed initializer.
 * Resets memoized promise on transient error so subsequent requests can retry.
 */
export async function initDatabase(): Promise<void> {
  if (!isPersistenceEnabled()) return;
  if (!initPromise) {
    initPromise = runSchemaAndSeed().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

async function ensureTablesForWrite(): Promise<void> {
  await initDatabase();
  const db = getDb();
  if (await isDatabaseWipedFlag(db)) {
    await setDatabaseWipedFlag(db, false);
    await createSchemaTables(db);
    initPromise = Promise.resolve();
  }
}

export interface PortfolioDataMeta {
  source: 'turso' | 'sqlite' | 'memory';
  dbConnected: boolean;
  tursoConfigured: boolean;
  tablesPresent: number;
  fetchedAt: string;
}

export interface PublicPortfolioPayload {
  heroImage: string;
  heroImages: string[];
  practiceImage: string;
  modelImage: string;
  categories: PortfolioCategoryItem[];
  projects: ProjectItem[];
  journalEntries: JournalEntry[];
  siteContent: SiteContent;
  staticCodePurged: boolean;
  dataMeta?: PortfolioDataMeta;
}

function parsePortfolioRows(
  settingsRows: Array<Record<string, unknown>>,
  catRows: Array<Record<string, unknown>>,
  projRows: Array<Record<string, unknown>>,
  journalRows: Array<Record<string, unknown>>,
): PublicPortfolioPayload {
  const parseTranslations = <T>(raw: unknown): T | undefined => {
    if (typeof raw !== 'string' || !raw.trim() || raw.trim() === '{}') {
      return undefined;
    }
    try {
      const parsed = JSON.parse(raw) as T;
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    } catch {
      // ignore malformed translation json
    }
    return undefined;
  };

  const settingsMap = new Map<string, string>();
  for (const r of settingsRows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      settingsMap.set(r.key, r.value);
    }
  }

  const staticCodePurged = settingsMap.get('static_code_purged') !== '0';

  let heroImages: string[] = [];
  const rawHeroSlides = settingsMap.get('hero_images');
  if (rawHeroSlides) {
    try {
      const parsed = JSON.parse(rawHeroSlides) as unknown;
      if (Array.isArray(parsed)) {
        heroImages = parsed.filter(
          (u): u is string => typeof u === 'string' && u.trim().length > 0,
        );
      }
    } catch {
      heroImages = [];
    }
  }

  const singleHeroSetting = (settingsMap.get('hero_image') ?? '').trim();
  if (heroImages.length === 0 && singleHeroSetting) {
    heroImages = [singleHeroSetting];
  }

  const heroImage = heroImages[0] || singleHeroSetting || '';
  const practiceImage = settingsMap.get('practice_image') ?? '';
  const modelImage = settingsMap.get('model_image') ?? '';

  let siteContent: SiteContent = createEmptySiteContent();
  const rawSiteContent = settingsMap.get('site_content');
  if (rawSiteContent) {
    try {
      const parsed = JSON.parse(rawSiteContent) as Partial<SiteContent>;
      if (parsed && typeof parsed === 'object') {
        const base = createEmptySiteContent();
        siteContent = {
          heroWordmark:
            typeof parsed.heroWordmark === 'string'
              ? parsed.heroWordmark
              : base.heroWordmark,
          heroRole: parsed.heroRole ?? base.heroRole,
          heroOrigin: parsed.heroOrigin ?? base.heroOrigin,
          practiceSubtitle: parsed.practiceSubtitle ?? base.practiceSubtitle,
          practiceDisciplines: Array.isArray(parsed.practiceDisciplines)
            ? parsed.practiceDisciplines
            : base.practiceDisciplines,
          biographySubtitle: parsed.biographySubtitle ?? base.biographySubtitle,
          biographyStatement: parsed.biographyStatement ?? base.biographyStatement,
          biographyVideoId:
            typeof parsed.biographyVideoId === 'string'
              ? parsed.biographyVideoId
              : base.biographyVideoId,
          biographyVideoStart:
            typeof parsed.biographyVideoStart === 'number'
              ? parsed.biographyVideoStart
              : base.biographyVideoStart,
          biographyCaption: parsed.biographyCaption ?? base.biographyCaption,
          biographyStats: Array.isArray(parsed.biographyStats)
            ? parsed.biographyStats
            : base.biographyStats,
          contactEmail:
            typeof parsed.contactEmail === 'string'
              ? parsed.contactEmail
              : base.contactEmail,
          contactStudioName:
            typeof parsed.contactStudioName === 'string'
              ? parsed.contactStudioName
              : base.contactStudioName,
          contactStudioLocation:
            typeof parsed.contactStudioLocation === 'string'
              ? parsed.contactStudioLocation
              : base.contactStudioLocation,
        };
      }
    } catch {
      // keep empty DB base
    }
  }

  const categories: PortfolioCategoryItem[] = catRows.map((r) => {
    const translations = parseTranslations<PortfolioCategoryItem['translations']>(
      r.translations_json,
    );
    const imageOrientation =
      String(r.image_orientation) === 'horizontal' ? 'horizontal' : 'vertical';
    return {
      id: String(r.id),
      code: String(r.code),
      title: String(r.title),
      categoryLine: String(r.category_line),
      metaLine: String(r.meta_line),
      image: String(r.image),
      imageOrientation,
      ...(translations ? { translations } : {}),
    };
  });

  const projects: ProjectItem[] = projRows.map((r) => {
    let gallery: string[] = [];
    try {
      const parsed = JSON.parse(String(r.gallery_json)) as unknown;
      if (Array.isArray(parsed)) {
        gallery = parsed
          .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
          .map((u) => u.trim());
      }
    } catch {
      gallery = [];
    }

    let steps: ProjectItem['steps'] = [
      { label: 'Material', text: '' },
      { label: 'Form', text: '' },
      { label: 'Context', text: '' },
    ];
    try {
      const parsed = JSON.parse(String(r.steps_json)) as ProjectItem['steps'];
      if (Array.isArray(parsed) && parsed.length >= 3) {
        steps = [parsed[0], parsed[1], parsed[2]];
      }
    } catch {
      // fallback preserved
    }

    const translations = parseTranslations<ProjectItem['translations']>(
      r.translations_json,
    );
    const imageOrientation =
      String(r.image_orientation) === 'vertical' ? 'vertical' : 'horizontal';

    return {
      id: String(r.id),
      floor: String(r.floor),
      title: String(r.title),
      location: String(r.location),
      year: String(r.year),
      typology: String(r.typology) as ProjectItem['typology'],
      portfolioCategory: String(r.portfolio_category),
      categoryLine: String(r.category_line),
      medium: String(r.medium),
      context: String(r.context),
      lead: String(r.lead),
      image: String(r.image),
      imageOrientation,
      gallery,
      steps,
      featured: Boolean(Number(r.featured)),
      ...(translations ? { translations } : {}),
    };
  });

  const journalEntries: JournalEntry[] = journalRows.map((r) => {
    let introParagraphs: string[] = [];
    let details: string[] = [];
    let gallery: string[] = [];
    try {
      introParagraphs = JSON.parse(String(r.intro_paragraphs_json)) as string[];
    } catch {
      introParagraphs = [];
    }
    try {
      details = JSON.parse(String(r.details_json)) as string[];
    } catch {
      details = [];
    }
    try {
      if (typeof r.gallery_json === 'string' && r.gallery_json.trim()) {
        const parsed = JSON.parse(r.gallery_json) as unknown;
        if (Array.isArray(parsed)) {
          gallery = parsed
            .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
            .map((u) => u.trim());
        }
      }
    } catch {
      gallery = [];
    }

    const translations = parseTranslations<JournalEntry['translations']>(
      r.translations_json,
    );

    return {
      id: String(r.id),
      date: String(r.date),
      category: String(r.category) as JournalEntry['category'],
      title: String(r.title),
      subtitle: String(r.subtitle),
      image: String(r.image),
      ...(gallery.length > 0 ? { gallery } : {}),
      creditLabel: String(r.credit_label),
      creditValue: String(r.credit_value),
      secondaryLabel: String(r.secondary_label),
      secondaryValue: String(r.secondary_value),
      introParagraphs,
      largeHeading: String(r.large_heading),
      largeHeadingText: String(r.large_heading_text),
      subHeading: String(r.sub_heading),
      subHeadingText: String(r.sub_heading_text),
      details,
      featured: Boolean(Number(r.featured)),
      ...(translations ? { translations } : {}),
    };
  });

  return {
    heroImage,
    heroImages,
    practiceImage,
    modelImage,
    categories,
    projects,
    journalEntries,
    siteContent,
    staticCodePurged,
  };
}

export interface TableInspectionEntry {
  name: string;
  exists: boolean;
  rowCount: number;
}

export interface DatabaseInspectionReport {
  checkedAt: string;
  tables: TableInspectionEntry[];
  allContentTablesExist: boolean;
  hasContent: boolean;
  enquiriesCount: number;
  portfolio: PublicPortfolioPayload;
}

const CONTENT_TABLES = [
  'site_settings',
  'portfolio_categories',
  'projects',
  'journal_entries',
  'enquiries',
] as const;

/**
 * Inspects existing database tables and row counts WITHOUT creating or seeding missing tables.
 */
export async function inspectDatabaseTables(): Promise<DatabaseInspectionReport> {
  if (!isPersistenceEnabled()) {
    const emptyPortfolio: PublicPortfolioPayload = {
      heroImage: '',
      heroImages: [],
      practiceImage: '',
      modelImage: '',
      categories: [],
      projects: [],
      journalEntries: [],
      siteContent: createEmptySiteContent(),
      staticCodePurged: true,
    };
    return {
      checkedAt: new Date().toISOString(),
      tables: CONTENT_TABLES.map((name) => ({ name, exists: false, rowCount: 0 })),
      allContentTablesExist: false,
      hasContent: false,
      enquiriesCount: 0,
      portfolio: emptyPortfolio,
    };
  }

  const db = await ensureDbClient();
  const masterRes = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table'",
  );
  const existingNames = new Set(masterRes.rows.map((r) => String(r.name)));
  await upgradeExistingTablesColumns(db, existingNames);

  const settingsPromise = existingNames.has('site_settings')
    ? db.execute(
        `SELECT key, value FROM site_settings WHERE key IN (
          'hero_image',
          'hero_images',
          'practice_image',
          'model_image',
          'site_content',
          'static_code_purged'
        )`,
      )
    : Promise.resolve({ rows: [] as Array<Record<string, unknown>> });

  const settingsCountPromise = existingNames.has('site_settings')
    ? db.execute('SELECT COUNT(*) AS count FROM site_settings')
    : Promise.resolve({ rows: [{ count: 0 }] });

  const catPromise = existingNames.has('portfolio_categories')
    ? db.execute(
        'SELECT id, code, title, category_line, meta_line, image, image_orientation, translations_json FROM portfolio_categories ORDER BY sort_order ASC, code ASC',
      )
    : Promise.resolve({ rows: [] as Array<Record<string, unknown>> });

  const projPromise = existingNames.has('projects')
    ? db.execute('SELECT * FROM projects ORDER BY sort_order ASC, floor ASC')
    : Promise.resolve({ rows: [] as Array<Record<string, unknown>> });

  const journalPromise = existingNames.has('journal_entries')
    ? db.execute('SELECT * FROM journal_entries ORDER BY sort_order ASC')
    : Promise.resolve({ rows: [] as Array<Record<string, unknown>> });

  const enquiriesCountPromise = existingNames.has('enquiries')
    ? db.execute('SELECT COUNT(*) AS count FROM enquiries')
    : Promise.resolve({ rows: [{ count: 0 }] });

  const [
    settingsRes,
    settingsCountRes,
    catRes,
    projRes,
    journalRes,
    enquiriesCountRes,
  ] = await Promise.all([
    settingsPromise,
    settingsCountPromise,
    catPromise,
    projPromise,
    journalPromise,
    enquiriesCountPromise,
  ]);

  const tablesPresent = CONTENT_TABLES.filter((name) =>
    existingNames.has(name),
  ).length;

  const portfolio: PublicPortfolioPayload = {
    ...parsePortfolioRows(
      settingsRes.rows as Array<Record<string, unknown>>,
      catRes.rows as Array<Record<string, unknown>>,
      projRes.rows as Array<Record<string, unknown>>,
      journalRes.rows as Array<Record<string, unknown>>,
    ),
    dataMeta: {
      source: isTursoCloudConfigured() ? 'turso' : 'sqlite',
      dbConnected: true,
      tursoConfigured: isTursoCloudConfigured(),
      tablesPresent,
      fetchedAt: new Date().toISOString(),
    },
  };

  const enquiriesCount = Number(enquiriesCountRes.rows[0]?.count ?? 0);
  const tables: TableInspectionEntry[] = [
    {
      name: 'site_settings',
      exists: existingNames.has('site_settings'),
      rowCount: Number(settingsCountRes.rows[0]?.count ?? 0),
    },
    {
      name: 'portfolio_categories',
      exists: existingNames.has('portfolio_categories'),
      rowCount: portfolio.categories.length,
    },
    {
      name: 'projects',
      exists: existingNames.has('projects'),
      rowCount: portfolio.projects.length,
    },
    {
      name: 'journal_entries',
      exists: existingNames.has('journal_entries'),
      rowCount: portfolio.journalEntries.length,
    },
    {
      name: 'enquiries',
      exists: existingNames.has('enquiries'),
      rowCount: enquiriesCount,
    },
  ];

  const allContentTablesExist = tables.every((t) => t.exists);
  const hasContent =
    portfolio.heroImages.length > 0 &&
    Boolean(portfolio.practiceImage) &&
    Boolean(portfolio.siteContent.heroWordmark?.trim()) &&
    portfolio.categories.length > 0 &&
    portfolio.projects.length > 0 &&
    portfolio.journalEntries.length > 0;

  return {
    checkedAt: new Date().toISOString(),
    tables,
    allContentTablesExist,
    hasContent,
    enquiriesCount,
    portfolio,
  };
}

/**
 * Drops all portfolio content tables and clears database records cleanly.
 * Persists the wipe flag in _studio_meta so all serverless instances stay consistent.
 */
export async function wipeDatabaseAndDropTables(options?: {
  dropAuthCredentials?: boolean;
}): Promise<DatabaseInspectionReport> {
  const db = await ensureDbClient();
  initPromise = null;

  const tablesToDrop = [
    'portfolio_categories',
    'projects',
    'journal_entries',
    'enquiries',
    'site_settings',
    'login_attempts',
    ...(options?.dropAuthCredentials ? ['admin_credentials'] : []),
  ];

  for (const table of tablesToDrop) {
    await db.execute(`DROP TABLE IF EXISTS ${table}`);
  }

  await setDatabaseWipedFlag(db, true);

  return inspectDatabaseTables();
}

async function readPortfolioFromDb(db: Client): Promise<{
  parsed: PublicPortfolioPayload;
  settingsRows: Array<Record<string, unknown>>;
  tablesPresent: number;
}> {
  const masterRes = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table'",
  );
  const existingNames = new Set(masterRes.rows.map((r) => String(r.name)));
  await upgradeExistingTablesColumns(db, existingNames);

  const tablesPresent = CONTENT_TABLES.filter((name) =>
    existingNames.has(name),
  ).length;

  const [settingsRes, catRes, projRes, journalRes] = await Promise.all([
    existingNames.has('site_settings')
      ? db.execute(
          `SELECT key, value FROM site_settings WHERE key IN (
            'hero_image',
            'hero_images',
            'practice_image',
            'model_image',
            'site_content',
            'static_code_purged'
          )`,
        )
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
    existingNames.has('portfolio_categories')
      ? db.execute(
          'SELECT id, code, title, category_line, meta_line, image, image_orientation, translations_json FROM portfolio_categories ORDER BY sort_order ASC, code ASC',
        )
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
    existingNames.has('projects')
      ? db.execute('SELECT * FROM projects ORDER BY sort_order ASC, floor ASC')
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
    existingNames.has('journal_entries')
      ? db.execute('SELECT * FROM journal_entries ORDER BY sort_order ASC')
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
  ]);

  const settingsRows = settingsRes.rows as Array<Record<string, unknown>>;
  const parsed = parsePortfolioRows(
    settingsRows,
    catRes.rows as Array<Record<string, unknown>>,
    projRes.rows as Array<Record<string, unknown>>,
    journalRes.rows as Array<Record<string, unknown>>,
  );

  return { parsed, settingsRows, tablesPresent };
}

export async function getPublicPortfolio(): Promise<PublicPortfolioPayload> {
  if (!isPersistenceEnabled()) {
    return createEmptyPortfolioPayload();
  }

  await initDatabase();
  const db = getDb();

  let { parsed, settingsRows, tablesPresent } = await readPortfolioFromDb(db);

  let hasLiveDbContent =
    parsed.categories.length > 0 ||
    parsed.projects.length > 0 ||
    parsed.journalEntries.length > 0 ||
    parsed.heroImages.length > 0 ||
    Boolean(parsed.siteContent.heroWordmark?.trim());

  // Automatically populate & sync empty DB tables (e.g., fresh or cleared Turso DB)
  if (!hasLiveDbContent) {
    if (!autoSyncPromise) {
      autoSyncPromise = synchronizeDatabaseContent()
        .then(() => undefined)
        .finally(() => {
          autoSyncPromise = null;
        });
    }
    await autoSyncPromise;
    ({ parsed, settingsRows, tablesPresent } = await readPortfolioFromDb(db));
    hasLiveDbContent =
      parsed.categories.length > 0 ||
      parsed.projects.length > 0 ||
      parsed.journalEntries.length > 0 ||
      parsed.heroImages.length > 0 ||
      Boolean(parsed.siteContent.heroWordmark?.trim());
  }

  // Self-heal wipe flag & automatically promote DB records so public frontend requires zero manual sync
  if (hasLiveDbContent) {
    if (await isDatabaseWipedFlag(db)) {
      await setDatabaseWipedFlag(db, false);
    }
    const hasPurgedFlag = settingsRows.some(
      (r) => r.key === 'static_code_purged' && r.value === '1',
    );
    if (!hasPurgedFlag) {
      await promoteSurvivingDatabaseRecords();
    }
    parsed.staticCodePurged = true;
  }

  return {
    ...parsed,
    dataMeta: {
      source: isTursoCloudConfigured() ? 'turso' : 'sqlite',
      dbConnected: true,
      tursoConfigured: isTursoCloudConfigured(),
      tablesPresent,
      fetchedAt: new Date().toISOString(),
    },
  };
}

export async function updateSiteImageSetting(
  key: 'hero_image' | 'hero_images' | 'practice_image' | 'model_image',
  url: string,
  options?: { markStatic?: boolean },
): Promise<void> {
  await ensureTablesForWrite();
  const db = getDb();
  const nowIso = new Date().toISOString();
  const staticVal = options?.markStatic ? '1' : '0';
  await Promise.all([
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [key, url, nowIso],
    }),
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [`${key}_is_static`, staticVal, nowIso],
    }),
  ]);
}

export async function updateHeroImagesSetting(
  urls: string[],
  options?: { markStatic?: boolean },
): Promise<void> {
  const cleaned = urls.map((u) => u.trim()).filter(Boolean);
  await Promise.all([
    updateSiteImageSetting('hero_images', JSON.stringify(cleaned), options),
    updateSiteImageSetting('hero_image', cleaned[0] || '', options),
  ]);
}

export async function updateHeroImageSetting(url: string): Promise<void> {
  await updateHeroImagesSetting([url]);
}

export async function updateSiteContentSetting(
  content: SiteContent,
  options?: { markStatic?: boolean },
): Promise<void> {
  await ensureTablesForWrite();
  const db = getDb();
  const nowIso = new Date().toISOString();
  const staticVal = options?.markStatic ? '1' : '0';
  await Promise.all([
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES ('site_content', ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [JSON.stringify(content), nowIso],
    }),
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES ('site_content_is_static', ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [staticVal, nowIso],
    }),
  ]);
}

export interface StaticSeedSummary {
  staticCodePurged: boolean;
  categoriesStaticCount: number;
  projectsStaticCount: number;
  journalStaticCount: number;
  siteSettingsStaticCount: number;
  totalStaticRecords: number;
}

export async function getStaticSeedSummary(): Promise<StaticSeedSummary> {
  if (!isPersistenceEnabled()) {
    return {
      staticCodePurged: false,
      categoriesStaticCount: PORTFOLIO_CATEGORIES.length,
      projectsStaticCount: PROJECTS.length,
      journalStaticCount: JOURNAL_ENTRIES.length,
      siteSettingsStaticCount: 5,
      totalStaticRecords:
        PORTFOLIO_CATEGORIES.length + PROJECTS.length + JOURNAL_ENTRIES.length + 5,
    };
  }
  await initDatabase();
  const db = getDb();
  const masterRes = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table'",
  );
  const existingNames = new Set(masterRes.rows.map((r) => String(r.name)));
  await upgradeExistingTablesColumns(db, existingNames);

  const [catRes, projRes, journalRes, settingsRes] = await Promise.all([
    existingNames.has('portfolio_categories')
      ? db.execute('SELECT COUNT(*) AS count FROM portfolio_categories WHERE is_static_seed = 1')
      : Promise.resolve({ rows: [{ count: 0 }] }),
    existingNames.has('projects')
      ? db.execute('SELECT COUNT(*) AS count FROM projects WHERE is_static_seed = 1')
      : Promise.resolve({ rows: [{ count: 0 }] }),
    existingNames.has('journal_entries')
      ? db.execute('SELECT COUNT(*) AS count FROM journal_entries WHERE is_static_seed = 1')
      : Promise.resolve({ rows: [{ count: 0 }] }),
    existingNames.has('site_settings')
      ? db.execute(
          `SELECT key, value FROM site_settings WHERE key IN (
            'static_code_purged',
            'hero_image_is_static',
            'hero_images_is_static',
            'practice_image_is_static',
            'model_image_is_static',
            'site_content_is_static'
          )`,
        )
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
  ]);
  const map = new Map<string, string>();
  for (const r of settingsRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      map.set(r.key, r.value);
    }
  }
  const categoriesStaticCount = Number(catRes.rows[0]?.count ?? 0);
  const projectsStaticCount = Number(projRes.rows[0]?.count ?? 0);
  const journalStaticCount = Number(journalRes.rows[0]?.count ?? 0);
  const siteSettingsStaticCount = [
    'hero_image_is_static',
    'hero_images_is_static',
    'practice_image_is_static',
    'model_image_is_static',
    'site_content_is_static',
  ].filter((k) => map.get(k) === '1').length;

  return {
    staticCodePurged: map.get('static_code_purged') === '1',
    categoriesStaticCount,
    projectsStaticCount,
    journalStaticCount,
    siteSettingsStaticCount,
    totalStaticRecords:
      categoriesStaticCount +
      projectsStaticCount +
      journalStaticCount +
      siteSettingsStaticCount,
  };
}

export interface DatabaseSyncResult {
  staticCodePurged: true;
  synced: {
    categories: number;
    projects: number;
    journal: number;
    siteSettings: number;
  };
  restoredFromEmpty: {
    categories: number;
    projects: number;
    journal: number;
    siteSettings: number;
  };
  totals: {
    categories: number;
    projects: number;
    journal: number;
  };
}

/**
 * Sends, persists, and promotes all studio content (categories, artworks, journal,
 * site imagery, site copy, and EN/PT/DE translations) directly into the database
 * as DB-owned records (is_static_seed = 0, *_is_static = '0'), and sets
 * static_code_purged = '1' so no static code fallbacks are needed at runtime.
 *
 * - If a table already contains records, existing DB edits & deletions are preserved,
 *   and is_static_seed is promoted to 0.
 * - If a table or setting is currently empty (e.g. fresh DB or previously wiped),
 *   the studio baseline records are written directly into DB as is_static_seed = 0.
 */
export async function synchronizeDatabaseContent(): Promise<DatabaseSyncResult> {
  initPromise = null;
  const db = await ensureDbClient();
  await setDatabaseWipedFlag(db, false);
  await createSchemaTables(db);

  const nowIso = new Date().toISOString();
  const restoredFromEmpty = await seedBaselineToDb(db, { markStatic: false });

  // Backfill empty translations_json / gallery_json on any existing rows matching baseline records
  const baselineCatsById = new Map(PORTFOLIO_CATEGORIES.map((c) => [c.id, c]));
  const baselineProjsById = new Map(PROJECTS.map((p) => [p.id, p]));
  const baselineJournalById = new Map(JOURNAL_ENTRIES.map((j) => [j.id, j]));

  const [existingCatRows, existingProjRows, existingJournalRows] = await Promise.all([
    db.execute('SELECT id, translations_json FROM portfolio_categories'),
    db.execute('SELECT id, translations_json, gallery_json FROM projects'),
    db.execute('SELECT id, translations_json, gallery_json FROM journal_entries'),
  ]);

  for (const row of existingCatRows.rows) {
    const id = String(row.id);
    const tRaw = String(row.translations_json ?? '').trim();
    const base = baselineCatsById.get(id);
    if (base?.translations && (!tRaw || tRaw === '{}')) {
      await db.execute({
        sql: 'UPDATE portfolio_categories SET translations_json = ? WHERE id = ?',
        args: [JSON.stringify(base.translations), id],
      });
    }
  }

  for (const row of existingProjRows.rows) {
    const id = String(row.id);
    const tRaw = String(row.translations_json ?? '').trim();
    const gRaw = String(row.gallery_json ?? '').trim();
    const base = baselineProjsById.get(id);
    if (!base) continue;
    if (base.translations && (!tRaw || tRaw === '{}')) {
      await db.execute({
        sql: 'UPDATE projects SET translations_json = ? WHERE id = ?',
        args: [JSON.stringify(base.translations), id],
      });
    }
    if (base.gallery.length > 0 && (!gRaw || gRaw === '[]')) {
      await db.execute({
        sql: 'UPDATE projects SET gallery_json = ? WHERE id = ?',
        args: [JSON.stringify(base.gallery), id],
      });
    }
  }

  for (const row of existingJournalRows.rows) {
    const id = String(row.id);
    const tRaw = String(row.translations_json ?? '').trim();
    const gRaw = String(row.gallery_json ?? '').trim();
    const base = baselineJournalById.get(id);
    if (!base) continue;
    if (base.translations && (!tRaw || tRaw === '{}')) {
      await db.execute({
        sql: 'UPDATE journal_entries SET translations_json = ? WHERE id = ?',
        args: [JSON.stringify(base.translations), id],
      });
    }
    if (base.gallery && base.gallery.length > 0 && (!gRaw || gRaw === '[]')) {
      await db.execute({
        sql: 'UPDATE journal_entries SET gallery_json = ? WHERE id = ?',
        args: [JSON.stringify(base.gallery), id],
      });
    }
  }

  const [catPromote, projPromote, journalPromote] = await Promise.all([
    db.execute('UPDATE portfolio_categories SET is_static_seed = 0 WHERE is_static_seed != 0'),
    db.execute('UPDATE projects SET is_static_seed = 0 WHERE is_static_seed != 0'),
    db.execute('UPDATE journal_entries SET is_static_seed = 0 WHERE is_static_seed != 0'),
  ]);

  let siteSettingsSynced = 0;
  for (const key of [
    'hero_image_is_static',
    'hero_images_is_static',
    'practice_image_is_static',
    'model_image_is_static',
    'site_content_is_static',
  ]) {
    const res = await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES (?, '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [key, nowIso],
    });
    if (res.rowsAffected > 0) siteSettingsSynced += 1;
  }

  await db.execute({
    sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('static_code_purged', '1', ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [nowIso],
  });

  const [catTotalRes, projTotalRes, journalTotalRes] = await Promise.all([
    db.execute('SELECT COUNT(*) AS count FROM portfolio_categories'),
    db.execute('SELECT COUNT(*) AS count FROM projects'),
    db.execute('SELECT COUNT(*) AS count FROM journal_entries'),
  ]);

  return {
    staticCodePurged: true,
    synced: {
      categories: catPromote.rowsAffected,
      projects: projPromote.rowsAffected,
      journal: journalPromote.rowsAffected,
      siteSettings: siteSettingsSynced,
    },
    restoredFromEmpty,
    totals: {
      categories: Number(catTotalRes.rows[0]?.count ?? 0),
      projects: Number(projTotalRes.rows[0]?.count ?? 0),
      journal: Number(journalTotalRes.rows[0]?.count ?? 0),
    },
  };
}

export async function purgeStaticCodeAndSync(options?: {
  preserveSiteContentIfLiveData?: boolean;
}): Promise<{
  staticCodePurged: true;
  purged: {
    categories: number;
    projects: number;
    journal: number;
    siteSettings: number;
  };
  remaining: {
    categories: number;
    projects: number;
    journal: number;
  };
}> {
  await initDatabase();
  const db = getDb();
  const masterRes = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table'",
  );
  const existingNames = new Set(masterRes.rows.map((r) => String(r.name)));
  if (
    !existingNames.has('site_settings') ||
    !existingNames.has('portfolio_categories') ||
    !existingNames.has('projects') ||
    !existingNames.has('journal_entries')
  ) {
    await createSchemaTables(db);
  } else {
    await upgradeExistingTablesColumns(db, existingNames);
  }
  const nowIso = new Date().toISOString();

  // Only delete untouched static seed rows that still point exclusively to built-in local assets
  // and have NOT been migrated to Cloudinary or custom remote URLs.
  const [delCats, delProjs, delJournal] = await Promise.all([
    db.execute(
      `DELETE FROM portfolio_categories
       WHERE is_static_seed = 1
         AND LOWER(image) NOT LIKE 'https://%'
         AND LOWER(image) NOT LIKE 'http://%'`,
    ),
    db.execute(
      `DELETE FROM projects
       WHERE is_static_seed = 1
         AND LOWER(image) NOT LIKE 'https://%'
         AND LOWER(image) NOT LIKE 'http://%'
         AND LOWER(gallery_json) NOT LIKE '%https://%'
         AND LOWER(gallery_json) NOT LIKE '%http://%'`,
    ),
    db.execute(
      `DELETE FROM journal_entries
       WHERE is_static_seed = 1
         AND LOWER(image) NOT LIKE 'https://%'
         AND LOWER(image) NOT LIKE 'http://%'
         AND LOWER(gallery_json) NOT LIKE '%https://%'
         AND LOWER(gallery_json) NOT LIKE '%http://%'`,
    ),
  ]);

  // Promote any remaining rows containing remote/Cloudinary URLs so they are marked DB-owned
  await Promise.all([
    db.execute('UPDATE portfolio_categories SET is_static_seed = 0 WHERE is_static_seed = 1'),
    db.execute('UPDATE projects SET is_static_seed = 0 WHERE is_static_seed = 1'),
    db.execute('UPDATE journal_entries SET is_static_seed = 0 WHERE is_static_seed = 1'),
  ]);

  // If any user-owned project points to a purged category, reassign it if any DB category remains
  const remainingCatsRes = await db.execute(
    'SELECT id FROM portfolio_categories ORDER BY sort_order ASC, code ASC',
  );
  if (remainingCatsRes.rows.length > 0) {
    const validIds = new Set(remainingCatsRes.rows.map((r) => String(r.id)));
    const firstValidId = String(remainingCatsRes.rows[0].id);
    const remainingProjs = await db.execute('SELECT id, portfolio_category FROM projects');
    for (const row of remainingProjs.rows) {
      if (!validIds.has(String(row.portfolio_category))) {
        await db.execute({
          sql: 'UPDATE projects SET portfolio_category = ? WHERE id = ?',
          args: [firstValidId, String(row.id)],
        });
      }
    }
  }

  // Clear ONLY untouched local-asset static site_settings values; NEVER wipe Cloudinary or HTTPS URLs
  const flagRes = await db.execute(
    `SELECT key, value FROM site_settings WHERE key IN (
      'hero_image',
      'hero_images',
      'practice_image',
      'model_image',
      'site_content',
      'hero_image_is_static',
      'hero_images_is_static',
      'practice_image_is_static',
      'model_image_is_static',
      'site_content_is_static'
    )`,
  );
  const flags = new Map<string, string>();
  for (const r of flagRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      flags.set(r.key, r.value);
    }
  }

  const hasRemoteUrl = (raw: string | undefined): boolean =>
    Boolean(raw && /https?:\/\//i.test(raw));

  let purgedSettings = 0;

  if (flags.get('hero_images_is_static') === '1') {
    const currentHeroVal = flags.get('hero_images') || flags.get('hero_image');
    if (!hasRemoteUrl(currentHeroVal)) {
      await db.execute({
        sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('hero_images', '[]', ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [nowIso],
      });
      await db.execute({
        sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('hero_image', '', ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [nowIso],
      });
      purgedSettings += 1;
    }
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('hero_images_is_static', '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [nowIso],
    });
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('hero_image_is_static', '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [nowIso],
    });
  }

  if (flags.get('practice_image_is_static') === '1') {
    if (!hasRemoteUrl(flags.get('practice_image'))) {
      await db.execute({
        sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('practice_image', '', ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [nowIso],
      });
      purgedSettings += 1;
    }
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('practice_image_is_static', '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [nowIso],
    });
  }

  if (flags.get('model_image_is_static') === '1') {
    if (!hasRemoteUrl(flags.get('model_image'))) {
      await db.execute({
        sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('model_image', '', ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [nowIso],
      });
      purgedSettings += 1;
    }
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('model_image_is_static', '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [nowIso],
    });
  }

  const [remProjRes, remJournalRes] = await Promise.all([
    db.execute('SELECT COUNT(*) AS count FROM projects'),
    db.execute('SELECT COUNT(*) AS count FROM journal_entries'),
  ]);
  const remainingProjects = Number(remProjRes.rows[0]?.count ?? 0);
  const remainingJournal = Number(remJournalRes.rows[0]?.count ?? 0);
  const hasSurvivingLiveContent =
    remainingCatsRes.rows.length > 0 ||
    remainingProjects > 0 ||
    remainingJournal > 0 ||
    hasRemoteUrl(flags.get('hero_images')) ||
    hasRemoteUrl(flags.get('hero_image')) ||
    hasRemoteUrl(flags.get('practice_image'));

  if (flags.get('site_content_is_static') === '1') {
    if (!(options?.preserveSiteContentIfLiveData && hasSurvivingLiveContent)) {
      await db.execute({
        sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('site_content', ?, ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [JSON.stringify(createEmptySiteContent()), nowIso],
      });
      purgedSettings += 1;
    }
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('site_content_is_static', '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [nowIso],
    });
  }

  // Permanently mark static code as purged so runSchemaAndSeed never re-seeds
  for (const key of [
    'static_code_purged',
    'seeded_categories_v1',
    'seeded_projects_v1',
    'seeded_journal_v1',
    'upgraded_static_seed_v1',
  ]) {
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES (?, '1', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [key, nowIso],
    });
  }

  return {
    staticCodePurged: true,
    purged: {
      categories: delCats.rowsAffected,
      projects: delProjs.rowsAffected,
      journal: delJournal.rowsAffected,
      siteSettings: purgedSettings,
    },
    remaining: {
      categories: remainingCatsRes.rows.length,
      projects: remainingProjects,
      journal: remainingJournal,
    },
  };
}

/**
 * Promotes all surviving records currently in the database to DB-owned status
 * without re-inserting deleted demonstrative records into empty tables.
 */
export async function promoteSurvivingDatabaseRecords(): Promise<void> {
  await initDatabase();
  const db = getDb();
  const nowIso = new Date().toISOString();

  await Promise.all([
    db.execute('UPDATE portfolio_categories SET is_static_seed = 0 WHERE is_static_seed != 0'),
    db.execute('UPDATE projects SET is_static_seed = 0 WHERE is_static_seed != 0'),
    db.execute('UPDATE journal_entries SET is_static_seed = 0 WHERE is_static_seed != 0'),
  ]);

  for (const key of [
    'hero_image_is_static',
    'hero_images_is_static',
    'practice_image_is_static',
    'model_image_is_static',
    'site_content_is_static',
  ]) {
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES (?, '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [key, nowIso],
    });
  }

  for (const key of [
    'static_code_purged',
    'seeded_categories_v1',
    'seeded_projects_v1',
    'seeded_journal_v1',
    'upgraded_static_seed_v1',
  ]) {
    await db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES (?, '1', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [key, nowIso],
    });
  }
}

export async function syncAllToDatabase(payload: {
  heroImage: string;
  heroImages?: string[];
  practiceImage: string;
  modelImage: string;
  categories: PortfolioCategoryItem[];
  projects: ProjectItem[];
  journalEntries: JournalEntry[];
  siteContent?: SiteContent;
}): Promise<void> {
  await initDatabase();
  const db = getDb();
  const nowIso = new Date().toISOString();

  const existingSettingsRes = await db.execute(
    `SELECT key, value FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image', 'model_image')`,
  );
  const existingSettings = new Map<string, string>();
  for (const r of existingSettingsRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      existingSettings.set(r.key, r.value);
    }
  }

  const incomingHeroImages =
    payload.heroImages && payload.heroImages.length > 0
      ? payload.heroImages.map((u) => u.trim()).filter(Boolean)
      : payload.heroImage.trim()
        ? [payload.heroImage.trim()]
        : [];

  let existingHeroSlides: string[] = [];
  try {
    const parsed = JSON.parse(existingSettings.get('hero_images') ?? '[]') as unknown;
    if (Array.isArray(parsed)) {
      existingHeroSlides = parsed.filter(
        (u): u is string => typeof u === 'string' && u.trim().length > 0,
      );
    }
  } catch {
    existingHeroSlides = [];
  }
  const existingSingleHero = (existingSettings.get('hero_image') ?? '').trim();
  const resolvedHeroImages =
    incomingHeroImages.length > 0
      ? incomingHeroImages
      : existingHeroSlides.length > 0
        ? existingHeroSlides
        : existingSingleHero
          ? [existingSingleHero]
          : [];

  const resolvedPracticeImage =
    payload.practiceImage.trim() || (existingSettings.get('practice_image') ?? '').trim();
  const resolvedModelImage =
    payload.modelImage.trim() || (existingSettings.get('model_image') ?? '').trim();

  await Promise.all([
    ...(resolvedHeroImages.length > 0
      ? [updateHeroImagesSetting(resolvedHeroImages)]
      : []),
    ...(resolvedPracticeImage
      ? [updateSiteImageSetting('practice_image', resolvedPracticeImage)]
      : []),
    ...(resolvedModelImage
      ? [updateSiteImageSetting('model_image', resolvedModelImage)]
      : []),
    ...(payload.siteContent ? [updateSiteContentSetting(payload.siteContent)] : []),
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('static_code_purged', '1', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [nowIso],
    }),
  ]);

  for (let i = 0; i < payload.categories.length; i += 1) {
    await saveCategory(payload.categories[i], i);
  }
  for (const project of payload.projects) {
    await saveProject(project);
  }
  for (const entry of payload.journalEntries) {
    await saveJournalEntry(entry);
  }
}

export interface ReplaceAssetUrlsResult {
  updatedSettings: number;
  updatedCategories: number;
  updatedProjects: number;
  updatedJournal: number;
}

/**
 * Atomically swaps local/external image URLs for verified Cloudinary URLs
 * across site_settings, categories, projects, and journal entries in one db.batch().
 */
export async function replaceAssetUrlsInDatabase(
  urlMap: Record<string, string>,
): Promise<ReplaceAssetUrlsResult> {
  const entries = Object.entries(urlMap).filter(
    ([src, dst]) => Boolean(src.trim()) && Boolean(dst.trim()) && src.trim() !== dst.trim(),
  );
  if (entries.length === 0) {
    return {
      updatedSettings: 0,
      updatedCategories: 0,
      updatedProjects: 0,
      updatedJournal: 0,
    };
  }

  const lookup = new Map<string, string>(
    entries.map(([src, dst]) => [src.trim(), dst.trim()]),
  );
  const mapUrl = (raw: string): string => {
    const trimmed = raw.trim();
    return lookup.get(trimmed) ?? raw;
  };

  const db = await ensureDbClient();
  const masterRes = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table'",
  );
  const existingNames = new Set(masterRes.rows.map((r) => String(r.name)));
  const nowIso = new Date().toISOString();

  const [settingsRes, catsRes, projsRes, journalsRes] = await Promise.all([
    existingNames.has('site_settings')
      ? db.execute(
          `SELECT key, value FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image', 'model_image')`,
        )
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
    existingNames.has('portfolio_categories')
      ? db.execute('SELECT id, image FROM portfolio_categories')
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
    existingNames.has('projects')
      ? db.execute('SELECT id, image, gallery_json FROM projects')
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
    existingNames.has('journal_entries')
      ? db.execute('SELECT id, image, gallery_json FROM journal_entries')
      : Promise.resolve({ rows: [] as Array<Record<string, unknown>> }),
  ]);

  const settings = new Map<string, string>();
  for (const r of settingsRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      settings.set(r.key, r.value);
    }
  }

  const statements: Array<{ sql: string; args: Array<string | number> }> = [];
  let updatedSettings = 0;
  let updatedCategories = 0;
  let updatedProjects = 0;
  let updatedJournal = 0;

  const upsertSettingStmt = (key: string, value: string) => ({
    sql: `INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [key, value, nowIso] as Array<string | number>,
  });

  // 1. Hero slides + primary hero image
  let heroSlides: string[] = [];
  const rawHeroSlides = settings.get('hero_images') ?? '';
  if (rawHeroSlides) {
    try {
      const parsed = JSON.parse(rawHeroSlides) as unknown;
      if (Array.isArray(parsed)) {
        heroSlides = parsed.filter(
          (u): u is string => typeof u === 'string' && u.trim().length > 0,
        );
      }
    } catch {
      heroSlides = [];
    }
  }
  const singleHero = (settings.get('hero_image') ?? '').trim();
  if (heroSlides.length === 0 && singleHero) {
    heroSlides = [singleHero];
  }
  const mappedHeroSlides = heroSlides.map(mapUrl);
  const mappedSingleHero = mappedHeroSlides[0] ?? (singleHero ? mapUrl(singleHero) : '');
  const heroSlidesChanged =
    mappedHeroSlides.some((u, i) => u !== heroSlides[i]) ||
    mappedSingleHero !== singleHero;

  if (heroSlidesChanged && (mappedHeroSlides.length > 0 || mappedSingleHero)) {
    statements.push(
      upsertSettingStmt('hero_images', JSON.stringify(mappedHeroSlides)),
      upsertSettingStmt('hero_image', mappedSingleHero),
      upsertSettingStmt('hero_images_is_static', '0'),
      upsertSettingStmt('hero_image_is_static', '0'),
    );
    updatedSettings += 1;
  }

  // 2. Practice & studio model image
  const practiceImg = (settings.get('practice_image') ?? '').trim();
  const mappedPractice = practiceImg ? mapUrl(practiceImg) : '';
  if (practiceImg && mappedPractice !== practiceImg) {
    statements.push(
      upsertSettingStmt('practice_image', mappedPractice),
      upsertSettingStmt('practice_image_is_static', '0'),
    );
    updatedSettings += 1;
  }

  const modelImg = (settings.get('model_image') ?? '').trim();
  const mappedModel = modelImg ? mapUrl(modelImg) : '';
  if (modelImg && mappedModel !== modelImg) {
    statements.push(
      upsertSettingStmt('model_image', mappedModel),
      upsertSettingStmt('model_image_is_static', '0'),
    );
    updatedSettings += 1;
  }

  // 3. Portfolio categories
  for (const row of catsRes.rows) {
    const id = String(row.id);
    const img = String(row.image ?? '');
    const nextImg = mapUrl(img);
    if (nextImg !== img) {
      statements.push({
        sql: 'UPDATE portfolio_categories SET image = ?, is_static_seed = 0 WHERE id = ?',
        args: [nextImg, id],
      });
      updatedCategories += 1;
    }
  }

  // 4. Projects (cover + gallery)
  for (const row of projsRes.rows) {
    const id = String(row.id);
    const img = String(row.image ?? '');
    const nextImg = mapUrl(img);
    let gallery: string[] = [];
    try {
      const parsed = JSON.parse(String(row.gallery_json ?? '[]')) as unknown;
      if (Array.isArray(parsed)) {
        gallery = parsed.filter(
          (u): u is string => typeof u === 'string' && u.trim().length > 0,
        );
      }
    } catch {
      gallery = [];
    }
    const nextGallery = gallery.map(mapUrl);
    const galleryChanged = nextGallery.some((u, i) => u !== gallery[i]);

    if (nextImg !== img || galleryChanged) {
      statements.push({
        sql: 'UPDATE projects SET image = ?, gallery_json = ?, is_static_seed = 0 WHERE id = ?',
        args: [nextImg, JSON.stringify(nextGallery), id],
      });
      updatedProjects += 1;
    }
  }

  // 5. Journal entries (cover + gallery)
  for (const row of journalsRes.rows) {
    const id = String(row.id);
    const img = String(row.image ?? '');
    const nextImg = mapUrl(img);
    let gallery: string[] = [];
    try {
      const parsed = JSON.parse(String(row.gallery_json ?? '[]')) as unknown;
      if (Array.isArray(parsed)) {
        gallery = parsed.filter(
          (u): u is string => typeof u === 'string' && u.trim().length > 0,
        );
      }
    } catch {
      gallery = [];
    }
    const nextGallery = gallery.map(mapUrl);
    const galleryChanged = nextGallery.some((u, i) => u !== gallery[i]);

    if (nextImg !== img || galleryChanged) {
      statements.push({
        sql: 'UPDATE journal_entries SET image = ?, gallery_json = ?, is_static_seed = 0 WHERE id = ?',
        args: [nextImg, JSON.stringify(nextGallery), id],
      });
      updatedJournal += 1;
    }
  }

  if (statements.length > 0) {
    await db.batch(statements, 'write');
  }

  return {
    updatedSettings,
    updatedCategories,
    updatedProjects,
    updatedJournal,
  };
}

export async function saveCategory(
  category: PortfolioCategoryItem,
  sortOrder?: number,
): Promise<void> {
  await ensureTablesForWrite();
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT sort_order FROM portfolio_categories WHERE id = ?',
    args: [category.id],
  });

  let order = sortOrder ?? 0;
  if (existing.rows.length > 0) {
    order = Number(existing.rows[0].sort_order ?? 0);
  } else if (sortOrder === undefined) {
    const maxRes = await db.execute(
      'SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM portfolio_categories',
    );
    order = Number(maxRes.rows[0]?.max_order ?? -1) + 1;
  }

  const orientation =
    category.imageOrientation === 'horizontal' ? 'horizontal' : 'vertical';

  await db.execute({
    sql: `INSERT INTO portfolio_categories (id, code, title, category_line, meta_line, image, image_orientation, translations_json, sort_order, is_static_seed)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
          ON CONFLICT(id) DO UPDATE SET
            code = excluded.code,
            title = excluded.title,
            category_line = excluded.category_line,
            meta_line = excluded.meta_line,
            image = excluded.image,
            image_orientation = excluded.image_orientation,
            translations_json = excluded.translations_json,
            is_static_seed = 0`,
    args: [
      category.id,
      category.code,
      category.title,
      category.categoryLine,
      category.metaLine,
      category.image,
      orientation,
      JSON.stringify(category.translations ?? {}),
      order,
    ],
  });
}

export async function categoryExists(id: string): Promise<boolean> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'SELECT 1 FROM portfolio_categories WHERE id = ? LIMIT 1',
    args: [id],
  });
  return res.rows.length > 0;
}

export async function getCategoryImageUrls(id: string): Promise<string[]> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'SELECT image FROM portfolio_categories WHERE id = ? LIMIT 1',
    args: [id],
  });
  if (res.rows.length === 0) return [];
  const img = String(res.rows[0].image ?? '').trim();
  return img ? [img] : [];
}

export async function getSiteImageUrls(): Promise<string[]> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute(
    `SELECT key, value FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image', 'model_image')`,
  );
  const urls = new Set<string>();
  for (const r of res.rows) {
    const key = String(r.key ?? '');
    const value = String(r.value ?? '').trim();
    if (!value) continue;
    if (key === 'hero_images') {
      try {
        const parsed = JSON.parse(value) as unknown;
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === 'string' && item.trim()) {
              urls.add(item.trim());
            }
          }
        }
      } catch {
        // ignore invalid json
      }
    } else {
      urls.add(value);
    }
  }
  return Array.from(urls);
}

export async function removeCategory(id: string): Promise<{
  deleted: boolean;
  reassignedCount: number;
  reassignedTo: string | null;
  reason?: 'LAST_CATEGORY';
}> {
  await initDatabase();
  const db = getDb();

  const existing = await db.execute({
    sql: 'SELECT id FROM portfolio_categories WHERE id = ? LIMIT 1',
    args: [id],
  });
  if (existing.rows.length === 0) {
    return { deleted: false, reassignedCount: 0, reassignedTo: null };
  }

  const totalRes = await db.execute(
    'SELECT COUNT(*) AS count FROM portfolio_categories',
  );
  if (Number(totalRes.rows[0]?.count ?? 0) <= 1) {
    return {
      deleted: false,
      reassignedCount: 0,
      reassignedTo: null,
      reason: 'LAST_CATEGORY',
    };
  }

  const nextRes = await db.execute({
    sql: 'SELECT id FROM portfolio_categories WHERE id != ? ORDER BY sort_order ASC, code ASC LIMIT 1',
    args: [id],
  });
  const fallbackCategoryId =
    nextRes.rows.length > 0 ? String(nextRes.rows[0].id) : null;

  let reassignedCount = 0;
  if (fallbackCategoryId) {
    const updateRes = await db.execute({
      sql: 'UPDATE projects SET portfolio_category = ? WHERE portfolio_category = ?',
      args: [fallbackCategoryId, id],
    });
    reassignedCount = updateRes.rowsAffected;
  }

  const res = await db.execute({
    sql: 'DELETE FROM portfolio_categories WHERE id = ?',
    args: [id],
  });
  return {
    deleted: res.rowsAffected > 0,
    reassignedCount,
    reassignedTo: reassignedCount > 0 ? fallbackCategoryId : null,
  };
}

export async function projectExists(id: string): Promise<boolean> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'SELECT 1 FROM projects WHERE id = ? LIMIT 1',
    args: [id],
  });
  return res.rows.length > 0;
}

export async function getProjectImageUrls(id: string): Promise<string[]> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'SELECT image, gallery_json FROM projects WHERE id = ? LIMIT 1',
    args: [id],
  });
  if (res.rows.length === 0) return [];
  const urls = new Set<string>();
  const cover = String(res.rows[0].image ?? '').trim();
  if (cover) urls.add(cover);
  try {
    const parsed = JSON.parse(String(res.rows[0].gallery_json ?? '[]')) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string' && item.trim()) {
          urls.add(item.trim());
        }
      }
    }
  } catch {
    // ignore malformed json
  }
  return Array.from(urls);
}

export async function saveProject(project: ProjectItem): Promise<void> {
  await ensureTablesForWrite();
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT sort_order FROM projects WHERE id = ?',
    args: [project.id],
  });

  let order = 0;
  if (existing.rows.length > 0) {
    order = Number(existing.rows[0].sort_order ?? 0);
  } else {
    const maxRes = await db.execute(
      'SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM projects',
    );
    order = Number(maxRes.rows[0]?.max_order ?? -1) + 1;
  }

  const orientation =
    project.imageOrientation === 'vertical' ? 'vertical' : 'horizontal';

  await db.execute({
    sql: `INSERT INTO projects (
            id, floor, title, location, year, typology, portfolio_category,
            category_line, medium, context, lead, image, image_orientation, gallery_json, steps_json,
            translations_json, featured, sort_order, is_static_seed
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
          ON CONFLICT(id) DO UPDATE SET
            floor = excluded.floor,
            title = excluded.title,
            location = excluded.location,
            year = excluded.year,
            typology = excluded.typology,
            portfolio_category = excluded.portfolio_category,
            category_line = excluded.category_line,
            medium = excluded.medium,
            context = excluded.context,
            lead = excluded.lead,
            image = excluded.image,
            image_orientation = excluded.image_orientation,
            gallery_json = excluded.gallery_json,
            steps_json = excluded.steps_json,
            translations_json = excluded.translations_json,
            featured = excluded.featured,
            is_static_seed = 0`,
    args: [
      project.id,
      project.floor,
      project.title,
      project.location,
      project.year,
      project.typology,
      project.portfolioCategory,
      project.categoryLine,
      project.medium,
      project.context,
      project.lead,
      project.image,
      orientation,
      JSON.stringify(project.gallery),
      JSON.stringify(project.steps),
      JSON.stringify(project.translations ?? {}),
      project.featured ? 1 : 0,
      order,
    ],
  });
}

export async function removeProject(id: string): Promise<boolean> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'DELETE FROM projects WHERE id = ?',
    args: [id],
  });
  return res.rowsAffected > 0;
}

export async function journalEntryExists(id: string): Promise<boolean> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'SELECT 1 FROM journal_entries WHERE id = ? LIMIT 1',
    args: [id],
  });
  return res.rows.length > 0;
}

export async function getJournalImageUrls(id: string): Promise<string[]> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'SELECT image, gallery_json FROM journal_entries WHERE id = ? LIMIT 1',
    args: [id],
  });
  if (res.rows.length === 0) return [];
  const urls = new Set<string>();
  const cover = String(res.rows[0].image ?? '').trim();
  if (cover) urls.add(cover);
  try {
    const parsed = JSON.parse(String(res.rows[0].gallery_json ?? '[]')) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (typeof item === 'string' && item.trim()) {
          urls.add(item.trim());
        }
      }
    }
  } catch {
    // ignore malformed json
  }
  return Array.from(urls);
}

export async function saveJournalEntry(entry: JournalEntry): Promise<void> {
  await ensureTablesForWrite();
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT sort_order FROM journal_entries WHERE id = ?',
    args: [entry.id],
  });

  let order = 0;
  if (existing.rows.length > 0) {
    order = Number(existing.rows[0].sort_order ?? 0);
  } else {
    const maxRes = await db.execute(
      'SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM journal_entries',
    );
    order = Number(maxRes.rows[0]?.max_order ?? -1) + 1;
  }

  await db.execute({
    sql: `INSERT INTO journal_entries (
            id, date, category, title, subtitle, image, gallery_json,
            credit_label, credit_value, secondary_label, secondary_value,
            intro_paragraphs_json, large_heading, large_heading_text,
            sub_heading, sub_heading_text, details_json, translations_json, featured, sort_order, is_static_seed
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
          ON CONFLICT(id) DO UPDATE SET
            date = excluded.date,
            category = excluded.category,
            title = excluded.title,
            subtitle = excluded.subtitle,
            image = excluded.image,
            gallery_json = excluded.gallery_json,
            credit_label = excluded.credit_label,
            credit_value = excluded.credit_value,
            secondary_label = excluded.secondary_label,
            secondary_value = excluded.secondary_value,
            intro_paragraphs_json = excluded.intro_paragraphs_json,
            large_heading = excluded.large_heading,
            large_heading_text = excluded.large_heading_text,
            sub_heading = excluded.sub_heading,
            sub_heading_text = excluded.sub_heading_text,
            details_json = excluded.details_json,
            translations_json = excluded.translations_json,
            featured = excluded.featured,
            is_static_seed = 0`,
    args: [
      entry.id,
      entry.date,
      entry.category,
      entry.title,
      entry.subtitle,
      entry.image,
      JSON.stringify(entry.gallery ?? []),
      entry.creditLabel,
      entry.creditValue,
      entry.secondaryLabel,
      entry.secondaryValue,
      JSON.stringify(entry.introParagraphs),
      entry.largeHeading,
      entry.largeHeadingText,
      entry.subHeading,
      entry.subHeadingText,
      JSON.stringify(entry.details),
      JSON.stringify(entry.translations ?? {}),
      entry.featured ? 1 : 0,
      order,
    ],
  });
}

export async function removeJournalEntry(id: string): Promise<boolean> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'DELETE FROM journal_entries WHERE id = ?',
    args: [id],
  });
  return res.rowsAffected > 0;
}

export async function insertEnquiry(data: {
  name: string;
  email: string;
  organisation: string;
  location: string;
  subject: string;
  scope: string;
  message: string;
}): Promise<EnquiryItem> {
  await ensureTablesForWrite();
  const db = getDb();
  const record: EnquiryItem = {
    id: crypto.randomUUID(),
    name: data.name,
    email: data.email,
    organisation: data.organisation,
    location: data.location,
    subject: data.subject,
    scope: data.scope,
    message: data.message,
    status: 'NEW',
    createdAt: new Date().toISOString(),
  };

  await db.execute({
    sql: `INSERT INTO enquiries (id, name, email, organisation, location, subject, scope, message, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      record.id,
      record.name,
      record.email,
      record.organisation,
      record.location,
      record.subject,
      record.scope,
      record.message,
      record.status,
      record.createdAt,
    ],
  });

  return record;
}

export async function listEnquiries(): Promise<EnquiryItem[]> {
  if (!isPersistenceEnabled()) return [];
  const db = await ensureDbClient();
  const tableCheck = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='enquiries'",
  );
  if (tableCheck.rows.length === 0) {
    return [];
  }
  const res = await db.execute(
    'SELECT * FROM enquiries ORDER BY created_at DESC',
  );
  return res.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    organisation: String(r.organisation),
    location: String(r.location),
    subject: String(r.subject),
    scope: String(r.scope),
    message: String(r.message),
    status: String(r.status) as EnquiryItem['status'],
    createdAt: String(r.created_at),
  }));
}

export async function updateEnquiryStatus(
  id: string,
  status: EnquiryItem['status'],
): Promise<boolean> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'UPDATE enquiries SET status = ? WHERE id = ?',
    args: [status, id],
  });
  return res.rowsAffected > 0;
}

export async function removeEnquiry(id: string): Promise<boolean> {
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'DELETE FROM enquiries WHERE id = ?',
    args: [id],
  });
  return res.rowsAffected > 0;
}

export async function getAdminCredentialHash(): Promise<string | null> {
  if (!isPersistenceEnabled()) return null;
  const db = await ensureDbClient();
  const tableCheck = await db.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='admin_credentials'",
  );
  if (tableCheck.rows.length === 0) {
    return null;
  }
  const res = await db.execute(
    'SELECT password_hash FROM admin_credentials WHERE id = 1',
  );
  if (res.rows.length === 0) return null;
  return String(res.rows[0].password_hash);
}

export async function claimInitialAdminHash(hash: string): Promise<boolean> {
  await initDatabase();
  const db = getDb();
  try {
    await db.execute({
      sql: 'INSERT INTO admin_credentials (id, password_hash, created_at) VALUES (1, ?, ?)',
      args: [hash, new Date().toISOString()],
    });
    return true;
  } catch {
    return false;
  }
}

export async function getDbLoginAttempt(
  ipHash: string,
): Promise<{ attempts: number; resetAt: number } | null> {
  if (!isPersistenceEnabled()) return null;
  await initDatabase();
  const db = getDb();
  const res = await db.execute({
    sql: 'SELECT attempts, reset_at FROM login_attempts WHERE ip_hash = ?',
    args: [ipHash],
  });
  if (res.rows.length === 0) return null;
  return {
    attempts: Number(res.rows[0].attempts ?? 0),
    resetAt: Number(res.rows[0].reset_at ?? 0),
  };
}

export async function saveDbLoginAttempt(
  ipHash: string,
  attempts: number,
  resetAt: number,
): Promise<void> {
  if (!isPersistenceEnabled()) return;
  await initDatabase();
  const db = getDb();
  await db.execute({
    sql: `INSERT INTO login_attempts (ip_hash, attempts, reset_at)
          VALUES (?, ?, ?)
          ON CONFLICT(ip_hash) DO UPDATE SET attempts = excluded.attempts, reset_at = excluded.reset_at`,
    args: [ipHash, attempts, resetAt],
  });
}

export async function clearDbLoginAttempt(ipHash: string): Promise<void> {
  if (!isPersistenceEnabled()) return;
  await initDatabase();
  const db = getDb();
  await db.execute({
    sql: 'DELETE FROM login_attempts WHERE ip_hash = ?',
    args: [ipHash],
  });
}
