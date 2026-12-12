import { createClient, type Client } from '@libsql/client';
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

export function getDb(): Client {
  if (!isPersistenceEnabled()) {
    throw new DatabaseNotConfiguredError();
  }
  if (clientInstance) return clientInstance;

  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (tursoUrl) {
    clientInstance = createClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
    });
  } else {
    clientInstance = createClient({
      url: 'file:local-studio.db',
    });
  }

  return clientInstance;
}

async function runSchemaAndSeed(): Promise<void> {
  const db = getDb();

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
      sort_order INTEGER NOT NULL DEFAULT 0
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
      gallery_json TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      translations_json TEXT NOT NULL DEFAULT '{}',
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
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
      sort_order INTEGER NOT NULL DEFAULT 0
    )
  `);

  // Idempotent schema upgrades for existing SQLite / Turso tables
  for (const table of ['portfolio_categories', 'projects', 'journal_entries'] as const) {
    const info = await db.execute(`PRAGMA table_info(${table})`);
    const colNames = new Set(info.rows.map((r) => String(r.name)));
    if (!colNames.has('translations_json')) {
      await db.execute(
        `ALTER TABLE ${table} ADD COLUMN translations_json TEXT NOT NULL DEFAULT '{}'`,
      );
    }
    if (table === 'portfolio_categories' && !colNames.has('image_orientation')) {
      await db.execute(
        `ALTER TABLE portfolio_categories ADD COLUMN image_orientation TEXT NOT NULL DEFAULT 'vertical'`,
      );
    }
    if (table === 'journal_entries' && !colNames.has('gallery_json')) {
      await db.execute(
        `ALTER TABLE journal_entries ADD COLUMN gallery_json TEXT NOT NULL DEFAULT '[]'`,
      );
    }
  }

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

  // Idempotent seed for Hero slideshow, Practice, and Studio image settings
  const nowIso = new Date().toISOString();
  const existingHeroSlidesRes = await db.execute({
    sql: "SELECT value FROM site_settings WHERE key = 'hero_images' LIMIT 1",
    args: [],
  });
  if (existingHeroSlidesRes.rows.length === 0) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['hero_images', JSON.stringify(HERO_IMAGES), nowIso],
    });
    // Upgrade legacy default hero_image to new slider_01 if it was never customized
    await db.execute({
      sql: `UPDATE site_settings
            SET value = ?, updated_at = ?
            WHERE key = 'hero_image'
              AND value = '/src/assets/images/color_hero_oak_stone_1795365610296.jpg'`,
      args: [HERO_IMAGES[0], nowIso],
    });
  }
  await db.execute({
    sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
    args: ['hero_image', HERO_IMAGE, nowIso],
  });
  await db.execute({
    sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
    args: ['practice_image', PRACTICE_IMAGE, nowIso],
  });
  await db.execute({
    sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
    args: ['model_image', MODEL_IMAGE, nowIso],
  });

  const seedFlagsRes = await db.execute(
    "SELECT key FROM site_settings WHERE key IN ('seeded_categories_v1', 'seeded_projects_v1', 'seeded_journal_v1')",
  );
  const seededKeys = new Set(seedFlagsRes.rows.map((r) => String(r.key)));

  // Idempotent seed for initial Portfolio Categories (only on first run)
  const catCount = await db.execute(
    'SELECT COUNT(*) AS count FROM portfolio_categories',
  );
  const hasCategories = Number(catCount.rows[0]?.count ?? 0) > 0;
  if (!hasCategories && !seededKeys.has('seeded_categories_v1')) {
    for (let i = 0; i < PORTFOLIO_CATEGORIES.length; i += 1) {
      const cat = PORTFOLIO_CATEGORIES[i];
      await db.execute({
        sql: `INSERT OR IGNORE INTO portfolio_categories (id, code, title, category_line, meta_line, image, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [
          cat.id,
          cat.code,
          cat.title,
          cat.categoryLine,
          cat.metaLine,
          cat.image,
          i,
        ],
      });
    }
  }
  await db.execute({
    sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
    args: ['seeded_categories_v1', '1', nowIso],
  });

  // Idempotent seed for initial Projects (only on first run)
  const projCount = await db.execute('SELECT COUNT(*) AS count FROM projects');
  const hasProjects = Number(projCount.rows[0]?.count ?? 0) > 0;
  if (!hasProjects && !seededKeys.has('seeded_projects_v1')) {
    for (let i = 0; i < PROJECTS.length; i += 1) {
      const p = PROJECTS[i];
      await db.execute({
        sql: `INSERT OR IGNORE INTO projects (
                id, floor, title, location, year, typology, portfolio_category,
                category_line, medium, context, lead, image, gallery_json, steps_json,
                featured, sort_order
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          p.id,
          p.floor,
          p.title,
          p.location,
          p.year,
          p.typology,
          p.portfolioCategory,
          p.categoryLine,
          p.medium,
          p.context,
          p.lead,
          p.image,
          JSON.stringify(p.gallery),
          JSON.stringify(p.steps),
          p.featured ? 1 : 0,
          i,
        ],
      });
    }
  }
  await db.execute({
    sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
    args: ['seeded_projects_v1', '1', nowIso],
  });

  // Idempotent seed for initial Journal Entries (only on first run)
  const journalCount = await db.execute(
    'SELECT COUNT(*) AS count FROM journal_entries',
  );
  const hasJournal = Number(journalCount.rows[0]?.count ?? 0) > 0;
  if (!hasJournal && !seededKeys.has('seeded_journal_v1')) {
    for (let i = 0; i < JOURNAL_ENTRIES.length; i += 1) {
      const j = JOURNAL_ENTRIES[i];
      await db.execute({
        sql: `INSERT OR IGNORE INTO journal_entries (
                id, date, category, title, subtitle, image,
                credit_label, credit_value, secondary_label, secondary_value,
                intro_paragraphs_json, large_heading, large_heading_text,
                sub_heading, sub_heading_text, details_json, featured, sort_order
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          j.id,
          j.date,
          j.category,
          j.title,
          j.subtitle,
          j.image,
          j.creditLabel,
          j.creditValue,
          j.secondaryLabel,
          j.secondaryValue,
          JSON.stringify(j.introParagraphs),
          j.largeHeading,
          j.largeHeadingText,
          j.subHeading,
          j.subHeadingText,
          JSON.stringify(j.details),
          j.featured ? 1 : 0,
          i,
        ],
      });
    }
  }
  await db.execute({
    sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
    args: ['seeded_journal_v1', '1', nowIso],
  });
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

export async function getPublicPortfolio(): Promise<{
  heroImage: string;
  heroImages: string[];
  practiceImage: string;
  modelImage: string;
  categories: PortfolioCategoryItem[];
  projects: ProjectItem[];
  journalEntries: JournalEntry[];
}> {
  if (!isPersistenceEnabled()) {
    return {
      heroImage: HERO_IMAGE,
      heroImages: HERO_IMAGES,
      practiceImage: PRACTICE_IMAGE,
      modelImage: MODEL_IMAGE,
      categories: PORTFOLIO_CATEGORIES,
      projects: PROJECTS,
      journalEntries: JOURNAL_ENTRIES,
    };
  }

  await initDatabase();
  const db = getDb();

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

  const [settingsRes, catRes, projRes, journalRes] = await Promise.all([
    db.execute(
      "SELECT key, value FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image', 'model_image')",
    ),
    db.execute(
      'SELECT id, code, title, category_line, meta_line, image, image_orientation, translations_json FROM portfolio_categories ORDER BY sort_order ASC, code ASC',
    ),
    db.execute('SELECT * FROM projects ORDER BY sort_order ASC, floor ASC'),
    db.execute('SELECT * FROM journal_entries ORDER BY sort_order ASC'),
  ]);

  const settingsMap = new Map<string, string>();
  for (const r of settingsRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string' && r.value) {
      settingsMap.set(r.key, r.value);
    }
  }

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
      // fallback below
    }
  }

  const singleHeroSetting = settingsMap.get('hero_image');
  if (heroImages.length === 0) {
    heroImages = singleHeroSetting ? [singleHeroSetting] : HERO_IMAGES;
  }

  const heroImage = heroImages[0] || singleHeroSetting || HERO_IMAGE;
  const practiceImage = settingsMap.get('practice_image') || PRACTICE_IMAGE;
  const modelImage = settingsMap.get('model_image') || MODEL_IMAGE;

  const categories: PortfolioCategoryItem[] = catRes.rows.map((r) => {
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

  const projects: ProjectItem[] = projRes.rows.map((r) => {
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
      gallery,
      steps,
      featured: Boolean(Number(r.featured)),
      ...(translations ? { translations } : {}),
    };
  });

  const journalEntries: JournalEntry[] = journalRes.rows.map((r) => {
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
  };
}

export async function updateSiteImageSetting(
  key: 'hero_image' | 'hero_images' | 'practice_image' | 'model_image',
  url: string,
): Promise<void> {
  await initDatabase();
  const db = getDb();
  await db.execute({
    sql: `INSERT INTO site_settings (key, value, updated_at)
          VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [key, url, new Date().toISOString()],
  });
}

export async function updateHeroImagesSetting(urls: string[]): Promise<void> {
  const cleaned = urls.map((u) => u.trim()).filter(Boolean);
  const effective = cleaned.length > 0 ? cleaned : HERO_IMAGES;
  await Promise.all([
    updateSiteImageSetting('hero_images', JSON.stringify(effective)),
    updateSiteImageSetting('hero_image', effective[0] || HERO_IMAGE),
  ]);
}

export async function updateHeroImageSetting(url: string): Promise<void> {
  await updateHeroImagesSetting([url]);
}

export async function syncAllToDatabase(payload: {
  heroImage: string;
  heroImages?: string[];
  practiceImage: string;
  modelImage: string;
  categories: PortfolioCategoryItem[];
  projects: ProjectItem[];
  journalEntries: JournalEntry[];
}): Promise<void> {
  await initDatabase();
  const resolvedHeroImages =
    payload.heroImages && payload.heroImages.length > 0
      ? payload.heroImages
      : [payload.heroImage];
  await Promise.all([
    updateHeroImagesSetting(resolvedHeroImages),
    updateSiteImageSetting('practice_image', payload.practiceImage),
    updateSiteImageSetting('model_image', payload.modelImage),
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

export async function saveCategory(
  category: PortfolioCategoryItem,
  sortOrder?: number,
): Promise<void> {
  await initDatabase();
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
    sql: `INSERT INTO portfolio_categories (id, code, title, category_line, meta_line, image, image_orientation, translations_json, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            code = excluded.code,
            title = excluded.title,
            category_line = excluded.category_line,
            meta_line = excluded.meta_line,
            image = excluded.image,
            image_orientation = excluded.image_orientation,
            translations_json = excluded.translations_json`,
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

export async function saveProject(project: ProjectItem): Promise<void> {
  await initDatabase();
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

  await db.execute({
    sql: `INSERT INTO projects (
            id, floor, title, location, year, typology, portfolio_category,
            category_line, medium, context, lead, image, gallery_json, steps_json,
            translations_json, featured, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
            gallery_json = excluded.gallery_json,
            steps_json = excluded.steps_json,
            translations_json = excluded.translations_json,
            featured = excluded.featured`,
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

export async function saveJournalEntry(entry: JournalEntry): Promise<void> {
  await initDatabase();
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
            sub_heading, sub_heading_text, details_json, translations_json, featured, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
            featured = excluded.featured`,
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
  await initDatabase();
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
  await initDatabase();
  const db = getDb();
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
  await initDatabase();
  const db = getDb();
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
