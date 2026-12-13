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
import { DE_PROJECTS, PT_PROJECTS } from '../src/i18n/projectTranslations.ts';
import { UI_TRANSLATIONS } from '../src/i18n/translations.ts';

function buildSeedCategoryTranslations(
  id: string,
): PortfolioCategoryItem['translations'] | undefined {
  const pt = UI_TRANSLATIONS.pt.portfolio.categories[id];
  const de = UI_TRANSLATIONS.de.portfolio.categories[id];
  if (!pt && !de) return undefined;
  return {
    ...(pt ? { pt } : {}),
    ...(de ? { de } : {}),
  };
}

function buildSeedProjectTranslations(
  id: string,
): ProjectItem['translations'] | undefined {
  const pt = PT_PROJECTS[id];
  const de = DE_PROJECTS[id];
  if (!pt && !de) return undefined;
  return {
    ...(pt ? { pt } : {}),
    ...(de ? { de } : {}),
  };
}

function buildSeedJournalTranslations(
  id: string,
): JournalEntry['translations'] | undefined {
  const pt = UI_TRANSLATIONS.pt.journal.entries[id];
  const de = UI_TRANSLATIONS.de.journal.entries[id];
  if (!pt && !de) return undefined;
  return {
    ...(pt ? { pt } : {}),
    ...(de ? { de } : {}),
  };
}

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

async function runSchemaAndSeed(): Promise<void> {
  const db = await ensureDbClient();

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
  for (const table of ['portfolio_categories', 'projects', 'journal_entries'] as const) {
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

  const seedFlagsRes = await db.execute(
    `SELECT key, value FROM site_settings WHERE key IN (
      'static_code_purged',
      'seeded_categories_v1',
      'seeded_projects_v1',
      'seeded_journal_v1',
      'upgraded_static_seed_v1',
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
  const settingsFlagMap = new Map<string, string>();
  for (const r of seedFlagsRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      settingsFlagMap.set(r.key, r.value);
    }
  }

  // Once static code has been purged by Admin, never re-seed static data again.
  if (settingsFlagMap.get('static_code_purged') === '1') {
    return;
  }

  // Production Deploy Protection:
  // If this database already has Cloudinary URLs, external HTTPS image URLs,
  // user-managed rows (is_static_seed = 0), or user-edited site_settings (*_is_static = '0'),
  // never run demo seeding or overwrite existing live data during a new deploy.
  const [liveCountRes, cloudinaryCheckRes] = await Promise.all([
    db.execute(`
      SELECT
        (SELECT COUNT(*) FROM portfolio_categories WHERE is_static_seed = 0) +
        (SELECT COUNT(*) FROM projects WHERE is_static_seed = 0) +
        (SELECT COUNT(*) FROM journal_entries WHERE is_static_seed = 0) AS live_rows,
        (SELECT COUNT(*) FROM portfolio_categories) +
        (SELECT COUNT(*) FROM projects) +
        (SELECT COUNT(*) FROM journal_entries) AS total_rows
    `),
    db.execute(`
      SELECT
        (SELECT COUNT(*) FROM portfolio_categories WHERE LOWER(image) LIKE 'https://res.cloudinary.com/%') +
        (SELECT COUNT(*) FROM projects WHERE LOWER(image) LIKE 'https://res.cloudinary.com/%' OR LOWER(gallery_json) LIKE '%https://res.cloudinary.com/%') +
        (SELECT COUNT(*) FROM journal_entries WHERE LOWER(image) LIKE 'https://res.cloudinary.com/%' OR LOWER(gallery_json) LIKE '%https://res.cloudinary.com/%') +
        (SELECT COUNT(*) FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image') AND LOWER(value) LIKE '%https://res.cloudinary.com/%') AS cloudinary_refs,
        (SELECT COUNT(*) FROM portfolio_categories WHERE LOWER(image) LIKE 'https://%' OR LOWER(image) LIKE 'http://%') +
        (SELECT COUNT(*) FROM projects WHERE LOWER(image) LIKE 'https://%' OR LOWER(image) LIKE 'http://%' OR LOWER(gallery_json) LIKE '%https://%' OR LOWER(gallery_json) LIKE '%http://%') +
        (SELECT COUNT(*) FROM journal_entries WHERE LOWER(image) LIKE 'https://%' OR LOWER(image) LIKE 'http://%' OR LOWER(gallery_json) LIKE '%https://%' OR LOWER(gallery_json) LIKE '%http://%') +
        (SELECT COUNT(*) FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image') AND (LOWER(value) LIKE '%https://%' OR LOWER(value) LIKE '%http://%')) AS remote_refs,
        (SELECT COUNT(*) FROM portfolio_categories WHERE image LIKE '/assets/%' OR image LIKE '/src/assets/%') +
        (SELECT COUNT(*) FROM projects WHERE image LIKE '/assets/%' OR image LIKE '/src/assets/%' OR gallery_json LIKE '%/assets/%' OR gallery_json LIKE '%/src/assets/%') +
        (SELECT COUNT(*) FROM journal_entries WHERE image LIKE '/assets/%' OR image LIKE '/src/assets/%' OR gallery_json LIKE '%/assets/%' OR gallery_json LIKE '%/src/assets/%') +
        (SELECT COUNT(*) FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image') AND (value LIKE '%/assets/%' OR value LIKE '%/src/assets/%')) AS local_asset_refs
    `),
  ]);

  const liveRows = Number(liveCountRes.rows[0]?.live_rows ?? 0);
  const totalRows = Number(liveCountRes.rows[0]?.total_rows ?? 0);
  const cloudinaryRefs = Number(cloudinaryCheckRes.rows[0]?.cloudinary_refs ?? 0);
  const remoteRefs = Number(cloudinaryCheckRes.rows[0]?.remote_refs ?? 0);
  const localAssetRefs = Number(cloudinaryCheckRes.rows[0]?.local_asset_refs ?? 0);
  const hasNonStaticSetting =
    settingsFlagMap.get('hero_images_is_static') === '0' ||
    settingsFlagMap.get('hero_image_is_static') === '0' ||
    settingsFlagMap.get('practice_image_is_static') === '0' ||
    settingsFlagMap.get('model_image_is_static') === '0' ||
    settingsFlagMap.get('site_content_is_static') === '0';

  if (cloudinaryRefs > 0 || remoteRefs > 0 || liveRows > 0 || hasNonStaticSetting) {
    const guardNowIso = new Date().toISOString();
    for (const guardKey of [
      'seeded_categories_v1',
      'seeded_projects_v1',
      'seeded_journal_v1',
      'upgraded_static_seed_v1',
    ]) {
      await db.execute({
        sql: `INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, '1', ?)`,
        args: [guardKey, guardNowIso],
      });
    }

    // If all active images in DB are already hosted remotely (Cloudinary / HTTPS, zero local demo asset paths left),
    // automatically lock the database into 100% DB-authoritative mode so deploys never fall back
    // to demonstrative static arrays or translations.
    if ((cloudinaryRefs > 0 || remoteRefs > 0) && localAssetRefs === 0 && totalRows >= 0) {
      if (!settingsFlagMap.has('site_content')) {
        await db.execute({
          sql: `INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES ('site_content', ?, ?)`,
          args: [JSON.stringify(createDefaultSiteContent()), guardNowIso],
        });
        await db.execute({
          sql: `INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES ('site_content_is_static', '0', ?)`,
          args: [guardNowIso],
        });
      }
      await Promise.all([
        db.execute('UPDATE portfolio_categories SET is_static_seed = 0 WHERE is_static_seed != 0'),
        db.execute('UPDATE projects SET is_static_seed = 0 WHERE is_static_seed != 0'),
        db.execute('UPDATE journal_entries SET is_static_seed = 0 WHERE is_static_seed != 0'),
        db.execute({
          sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('static_code_purged', '1', ?)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          args: [guardNowIso],
        }),
      ]);
      for (const flagKey of [
        'hero_image_is_static',
        'hero_images_is_static',
        'practice_image_is_static',
        'model_image_is_static',
        'site_content_is_static',
      ]) {
        if (settingsFlagMap.has(flagKey.replace(/_is_static$/, ''))) {
          await db.execute({
            sql: `INSERT INTO site_settings (key, value, updated_at) VALUES (?, '0', ?)
                  ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
            args: [flagKey, guardNowIso],
          });
        }
      }
    }
    return;
  }

  const nowIso = new Date().toISOString();

  // Backfill is_static_seed + PT/DE translations on existing untouched seed rows (one-time upgrade)
  if (!settingsFlagMap.has('upgraded_static_seed_v1')) {
    const [existingCats, existingProjs, existingJournals] = await Promise.all([
      db.execute('SELECT id, code, title, category_line, meta_line, image, translations_json FROM portfolio_categories'),
      db.execute('SELECT id, title, location, year, lead, image, translations_json FROM projects'),
      db.execute('SELECT id, date, category, title, subtitle, image, translations_json FROM journal_entries'),
    ]);

    const catById = new Map(PORTFOLIO_CATEGORIES.map((c) => [c.id, c]));
    for (const r of existingCats.rows) {
      const id = String(r.id);
      const base = catById.get(id);
      if (
        base &&
        String(r.code) === base.code &&
        String(r.title) === base.title &&
        String(r.category_line) === base.categoryLine &&
        String(r.meta_line) === base.metaLine &&
        String(r.image) === base.image
      ) {
        const seedTr = buildSeedCategoryTranslations(id);
        const currentTr = String(r.translations_json || '{}').trim();
        await db.execute({
          sql: `UPDATE portfolio_categories
                SET is_static_seed = 1,
                    translations_json = CASE WHEN ? = '{}' OR ? = '' THEN ? ELSE translations_json END
                WHERE id = ?`,
          args: [currentTr, currentTr, JSON.stringify(seedTr ?? {}), id],
        });
      }
    }

    const projById = new Map(PROJECTS.map((p) => [p.id, p]));
    for (const r of existingProjs.rows) {
      const id = String(r.id);
      const base = projById.get(id);
      if (
        base &&
        String(r.title) === base.title &&
        String(r.location) === base.location &&
        String(r.year) === base.year &&
        String(r.lead) === base.lead &&
        String(r.image) === base.image
      ) {
        const seedTr = buildSeedProjectTranslations(id);
        const currentTr = String(r.translations_json || '{}').trim();
        await db.execute({
          sql: `UPDATE projects
                SET is_static_seed = 1,
                    translations_json = CASE WHEN ? = '{}' OR ? = '' THEN ? ELSE translations_json END
                WHERE id = ?`,
          args: [currentTr, currentTr, JSON.stringify(seedTr ?? {}), id],
        });
      }
    }

    const journalById = new Map(JOURNAL_ENTRIES.map((j) => [j.id, j]));
    for (const r of existingJournals.rows) {
      const id = String(r.id);
      const base = journalById.get(id);
      if (
        base &&
        String(r.date) === base.date &&
        String(r.category) === base.category &&
        String(r.title) === base.title &&
        String(r.subtitle) === base.subtitle &&
        String(r.image) === base.image
      ) {
        const seedTr = buildSeedJournalTranslations(id);
        const currentTr = String(r.translations_json || '{}').trim();
        await db.execute({
          sql: `UPDATE journal_entries
                SET is_static_seed = 1,
                    translations_json = CASE WHEN ? = '{}' OR ? = '' THEN ? ELSE translations_json END
                WHERE id = ?`,
          args: [currentTr, currentTr, JSON.stringify(seedTr ?? {}), id],
        });
      }
    }

    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['upgraded_static_seed_v1', '1', nowIso],
    });
  }

  // Idempotent seed for Hero slideshow, Practice, Studio image, and Site Content settings
  if (!settingsFlagMap.has('hero_images')) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['hero_images', JSON.stringify(HERO_IMAGES), nowIso],
    });
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['hero_images_is_static', '1', nowIso],
    });
    await db.execute({
      sql: `UPDATE site_settings
            SET value = ?, updated_at = ?
            WHERE key = 'hero_image'
              AND value = '/src/assets/images/color_hero_oak_stone_1795365610296.jpg'`,
      args: [HERO_IMAGES[0], nowIso],
    });
  } else if (!settingsFlagMap.has('hero_images_is_static')) {
    const isDefault = settingsFlagMap.get('hero_images') === JSON.stringify(HERO_IMAGES);
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['hero_images_is_static', isDefault ? '1' : '0', nowIso],
    });
  }

  if (!settingsFlagMap.has('hero_image')) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['hero_image', HERO_IMAGE, nowIso],
    });
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['hero_image_is_static', '1', nowIso],
    });
  } else if (!settingsFlagMap.has('hero_image_is_static')) {
    const currentHero = settingsFlagMap.get('hero_image');
    const isDefault = currentHero === HERO_IMAGE || currentHero === HERO_IMAGES[0];
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['hero_image_is_static', isDefault ? '1' : '0', nowIso],
    });
  }

  if (!settingsFlagMap.has('practice_image')) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['practice_image', PRACTICE_IMAGE, nowIso],
    });
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['practice_image_is_static', '1', nowIso],
    });
  } else if (!settingsFlagMap.has('practice_image_is_static')) {
    const isDefault = settingsFlagMap.get('practice_image') === PRACTICE_IMAGE;
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['practice_image_is_static', isDefault ? '1' : '0', nowIso],
    });
  }

  if (!settingsFlagMap.has('model_image')) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['model_image', MODEL_IMAGE, nowIso],
    });
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['model_image_is_static', '1', nowIso],
    });
  } else if (!settingsFlagMap.has('model_image_is_static')) {
    const isDefault = settingsFlagMap.get('model_image') === MODEL_IMAGE;
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['model_image_is_static', isDefault ? '1' : '0', nowIso],
    });
  }

  if (!settingsFlagMap.has('site_content')) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['site_content', JSON.stringify(createDefaultSiteContent()), nowIso],
    });
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['site_content_is_static', '1', nowIso],
    });
  } else if (!settingsFlagMap.has('site_content_is_static')) {
    await db.execute({
      sql: 'INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
      args: ['site_content_is_static', '0', nowIso],
    });
  }

  // Idempotent seed for initial Portfolio Categories (only on first run)
  const catCount = await db.execute(
    'SELECT COUNT(*) AS count FROM portfolio_categories',
  );
  const hasCategories = Number(catCount.rows[0]?.count ?? 0) > 0;
  if (!hasCategories && !settingsFlagMap.has('seeded_categories_v1')) {
    for (let i = 0; i < PORTFOLIO_CATEGORIES.length; i += 1) {
      const cat = PORTFOLIO_CATEGORIES[i];
      const tr = buildSeedCategoryTranslations(cat.id);
      await db.execute({
        sql: `INSERT OR IGNORE INTO portfolio_categories (id, code, title, category_line, meta_line, image, image_orientation, translations_json, sort_order, is_static_seed)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        args: [
          cat.id,
          cat.code,
          cat.title,
          cat.categoryLine,
          cat.metaLine,
          cat.image,
          cat.imageOrientation ?? 'vertical',
          JSON.stringify(tr ?? {}),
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
  if (!hasProjects && !settingsFlagMap.has('seeded_projects_v1')) {
    for (let i = 0; i < PROJECTS.length; i += 1) {
      const p = PROJECTS[i];
      const tr = buildSeedProjectTranslations(p.id);
      await db.execute({
        sql: `INSERT OR IGNORE INTO projects (
                id, floor, title, location, year, typology, portfolio_category,
                category_line, medium, context, lead, image, image_orientation, gallery_json, steps_json,
                translations_json, featured, sort_order, is_static_seed
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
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
          p.imageOrientation === 'vertical' ? 'vertical' : 'horizontal',
          JSON.stringify(p.gallery),
          JSON.stringify(p.steps),
          JSON.stringify(tr ?? {}),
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
  if (!hasJournal && !settingsFlagMap.has('seeded_journal_v1')) {
    for (let i = 0; i < JOURNAL_ENTRIES.length; i += 1) {
      const j = JOURNAL_ENTRIES[i];
      const tr = buildSeedJournalTranslations(j.id);
      await db.execute({
        sql: `INSERT OR IGNORE INTO journal_entries (
                id, date, category, title, subtitle, image, gallery_json,
                credit_label, credit_value, secondary_label, secondary_value,
                intro_paragraphs_json, large_heading, large_heading_text,
                sub_heading, sub_heading_text, details_json, translations_json,
                featured, sort_order, is_static_seed
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        args: [
          j.id,
          j.date,
          j.category,
          j.title,
          j.subtitle,
          j.image,
          JSON.stringify(j.gallery ?? []),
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
          JSON.stringify(tr ?? {}),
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
}

export async function getPublicPortfolio(): Promise<PublicPortfolioPayload> {
  if (!isPersistenceEnabled()) {
    return {
      heroImage: HERO_IMAGE,
      heroImages: HERO_IMAGES,
      practiceImage: PRACTICE_IMAGE,
      modelImage: MODEL_IMAGE,
      categories: PORTFOLIO_CATEGORIES,
      projects: PROJECTS,
      journalEntries: JOURNAL_ENTRIES,
      siteContent: createDefaultSiteContent(),
      staticCodePurged: false,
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
      `SELECT key, value FROM site_settings WHERE key IN (
        'hero_image',
        'hero_images',
        'hero_image_is_static',
        'hero_images_is_static',
        'practice_image',
        'practice_image_is_static',
        'model_image',
        'site_content',
        'static_code_purged'
      )`,
    ),
    db.execute(
      'SELECT id, code, title, category_line, meta_line, image, image_orientation, translations_json FROM portfolio_categories ORDER BY sort_order ASC, code ASC',
    ),
    db.execute('SELECT * FROM projects ORDER BY sort_order ASC, floor ASC'),
    db.execute('SELECT * FROM journal_entries ORDER BY sort_order ASC'),
  ]);

  const settingsMap = new Map<string, string>();
  for (const r of settingsRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      settingsMap.set(r.key, r.value);
    }
  }

  const staticCodePurged = settingsMap.get('static_code_purged') === '1';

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

  const singleHeroSetting = settingsMap.get('hero_image') ?? '';
  const heroIsUserManaged =
    settingsMap.get('hero_images_is_static') === '0' ||
    settingsMap.get('hero_image_is_static') === '0';
  if (!staticCodePurged && !heroIsUserManaged && heroImages.length === 0) {
    heroImages = singleHeroSetting ? [singleHeroSetting] : HERO_IMAGES;
  }

  const heroImage =
    heroImages[0] ||
    singleHeroSetting ||
    (staticCodePurged || heroIsUserManaged ? '' : HERO_IMAGE);
  const practiceImage =
    settingsMap.get('practice_image') ?? (staticCodePurged ? '' : PRACTICE_IMAGE);
  const modelImage =
    settingsMap.get('model_image') ?? (staticCodePurged ? '' : MODEL_IMAGE);

  let siteContent: SiteContent = staticCodePurged
    ? createEmptySiteContent()
    : createDefaultSiteContent();
  const rawSiteContent = settingsMap.get('site_content');
  if (rawSiteContent) {
    try {
      const parsed = JSON.parse(rawSiteContent) as Partial<SiteContent>;
      if (parsed && typeof parsed === 'object') {
        const base = staticCodePurged
          ? createEmptySiteContent()
          : createDefaultSiteContent();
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
      // keep base
    }
  }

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
    siteContent,
    staticCodePurged,
  };
}

export async function updateSiteImageSetting(
  key: 'hero_image' | 'hero_images' | 'practice_image' | 'model_image',
  url: string,
  options?: { markStatic?: boolean },
): Promise<void> {
  await initDatabase();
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
  await initDatabase();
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
      siteSettingsStaticCount: 4,
      totalStaticRecords:
        PORTFOLIO_CATEGORIES.length + PROJECTS.length + JOURNAL_ENTRIES.length + 4,
    };
  }

  await initDatabase();
  const db = getDb();

  const [flagRes, catRes, projRes, journalRes] = await Promise.all([
    db.execute(
      `SELECT key, value FROM site_settings WHERE key IN (
        'static_code_purged',
        'hero_images_is_static',
        'practice_image_is_static',
        'site_content_is_static'
      )`,
    ),
    db.execute('SELECT COUNT(*) AS count FROM portfolio_categories WHERE is_static_seed = 1'),
    db.execute('SELECT COUNT(*) AS count FROM projects WHERE is_static_seed = 1'),
    db.execute('SELECT COUNT(*) AS count FROM journal_entries WHERE is_static_seed = 1'),
  ]);

  const flags = new Map<string, string>();
  for (const r of flagRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      flags.set(r.key, r.value);
    }
  }

  const categoriesStaticCount = Number(catRes.rows[0]?.count ?? 0);
  const projectsStaticCount = Number(projRes.rows[0]?.count ?? 0);
  const journalStaticCount = Number(journalRes.rows[0]?.count ?? 0);
  const siteSettingsStaticCount = [
    'hero_images_is_static',
    'practice_image_is_static',
    'site_content_is_static',
  ].filter((k) => flags.get(k) === '1').length;

  return {
    staticCodePurged: flags.get('static_code_purged') === '1',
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
 *   any missing PT/DE seed translations on empty translation fields are saved into DB,
 *   and is_static_seed is promoted to 0.
 * - If a table or setting is currently empty (e.g. fresh DB or previously wiped),
 *   the studio baseline records are written directly into DB as is_static_seed = 0.
 */
export async function synchronizeDatabaseContent(): Promise<DatabaseSyncResult> {
  await initDatabase();
  const db = getDb();
  const nowIso = new Date().toISOString();

  let syncedCategories = 0;
  let restoredCategories = 0;
  let syncedProjects = 0;
  let restoredProjects = 0;
  let syncedJournal = 0;
  let restoredJournal = 0;
  let syncedSiteSettings = 0;
  let restoredSiteSettings = 0;

  // 1. Portfolio Categories
  const existingCatsRes = await db.execute(
    'SELECT id, translations_json, is_static_seed FROM portfolio_categories ORDER BY sort_order ASC, code ASC',
  );
  if (existingCatsRes.rows.length === 0) {
    for (let i = 0; i < PORTFOLIO_CATEGORIES.length; i += 1) {
      const cat = PORTFOLIO_CATEGORIES[i];
      const tr = buildSeedCategoryTranslations(cat.id);
      await saveCategory(
        {
          ...cat,
          ...(tr ? { translations: tr } : {}),
        },
        i,
      );
      syncedCategories += 1;
      restoredCategories += 1;
    }
  } else {
    for (const row of existingCatsRes.rows) {
      const id = String(row.id);
      const currentTr = String(row.translations_json ?? '').trim();
      const needsTr = currentTr === '' || currentTr === '{}';
      const seedTr = needsTr ? buildSeedCategoryTranslations(id) : undefined;
      const wasStatic = Number(row.is_static_seed ?? 0) === 1;

      if (wasStatic || seedTr) {
        await db.execute({
          sql: `UPDATE portfolio_categories
                SET is_static_seed = 0,
                    translations_json = CASE WHEN ? = 1 THEN ? ELSE translations_json END
                WHERE id = ?`,
          args: [seedTr ? 1 : 0, JSON.stringify(seedTr ?? {}), id],
        });
        syncedCategories += 1;
      }
    }
  }

  // 2. Projects / Artworks
  const existingProjRes = await db.execute(
    'SELECT id, translations_json, is_static_seed FROM projects ORDER BY sort_order ASC, floor ASC',
  );
  if (existingProjRes.rows.length === 0) {
    for (const p of PROJECTS) {
      const tr = buildSeedProjectTranslations(p.id);
      await saveProject({
        ...p,
        ...(tr ? { translations: tr } : {}),
      });
      syncedProjects += 1;
      restoredProjects += 1;
    }
  } else {
    for (const row of existingProjRes.rows) {
      const id = String(row.id);
      const currentTr = String(row.translations_json ?? '').trim();
      const needsTr = currentTr === '' || currentTr === '{}';
      const seedTr = needsTr ? buildSeedProjectTranslations(id) : undefined;
      const wasStatic = Number(row.is_static_seed ?? 0) === 1;

      if (wasStatic || seedTr) {
        await db.execute({
          sql: `UPDATE projects
                SET is_static_seed = 0,
                    translations_json = CASE WHEN ? = 1 THEN ? ELSE translations_json END
                WHERE id = ?`,
          args: [seedTr ? 1 : 0, JSON.stringify(seedTr ?? {}), id],
        });
        syncedProjects += 1;
      }
    }
  }

  // 3. Journal / Exhibitions Entries
  const existingJournalRes = await db.execute(
    'SELECT id, translations_json, is_static_seed FROM journal_entries ORDER BY sort_order ASC',
  );
  if (existingJournalRes.rows.length === 0) {
    for (const j of JOURNAL_ENTRIES) {
      const tr = buildSeedJournalTranslations(j.id);
      await saveJournalEntry({
        ...j,
        ...(tr ? { translations: tr } : {}),
      });
      syncedJournal += 1;
      restoredJournal += 1;
    }
  } else {
    for (const row of existingJournalRes.rows) {
      const id = String(row.id);
      const currentTr = String(row.translations_json ?? '').trim();
      const needsTr = currentTr === '' || currentTr === '{}';
      const seedTr = needsTr ? buildSeedJournalTranslations(id) : undefined;
      const wasStatic = Number(row.is_static_seed ?? 0) === 1;

      if (wasStatic || seedTr) {
        await db.execute({
          sql: `UPDATE journal_entries
                SET is_static_seed = 0,
                    translations_json = CASE WHEN ? = 1 THEN ? ELSE translations_json END
                WHERE id = ?`,
          args: [seedTr ? 1 : 0, JSON.stringify(seedTr ?? {}), id],
        });
        syncedJournal += 1;
      }
    }
  }

  // 4. Site Settings (Hero Slideshow, Practice Image, Model Image, Site Content EN/PT/DE)
  const settingsRes = await db.execute(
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
  const settingsMap = new Map<string, string>();
  for (const r of settingsRes.rows) {
    if (typeof r.key === 'string' && typeof r.value === 'string') {
      settingsMap.set(r.key, r.value);
    }
  }

  let parsedHeroSlides: string[] = [];
  const rawHeroSlides = settingsMap.get('hero_images');
  if (rawHeroSlides) {
    try {
      const arr = JSON.parse(rawHeroSlides) as unknown;
      if (Array.isArray(arr)) {
        parsedHeroSlides = arr.filter(
          (u): u is string => typeof u === 'string' && u.trim().length > 0,
        );
      }
    } catch {
      parsedHeroSlides = [];
    }
  }
  const singleHero = (settingsMap.get('hero_image') ?? '').trim();
  const currentHeroSlides =
    parsedHeroSlides.length > 0
      ? parsedHeroSlides
      : singleHero
        ? [singleHero]
        : [];

  if (currentHeroSlides.length === 0) {
    await updateHeroImagesSetting(HERO_IMAGES, { markStatic: false });
    syncedSiteSettings += 1;
    restoredSiteSettings += 1;
  } else {
    const heroChanged =
      parsedHeroSlides.length === 0 ||
      settingsMap.get('hero_images_is_static') !== '0' ||
      settingsMap.get('hero_image_is_static') !== '0';
    await updateHeroImagesSetting(currentHeroSlides, { markStatic: false });
    if (heroChanged) syncedSiteSettings += 1;
  }

  const currentPracticeImage = (settingsMap.get('practice_image') ?? '').trim();
  if (!currentPracticeImage) {
    await updateSiteImageSetting('practice_image', PRACTICE_IMAGE, {
      markStatic: false,
    });
    syncedSiteSettings += 1;
    restoredSiteSettings += 1;
  } else {
    const changed = settingsMap.get('practice_image_is_static') !== '0';
    await updateSiteImageSetting('practice_image', currentPracticeImage, {
      markStatic: false,
    });
    if (changed) syncedSiteSettings += 1;
  }

  const currentModelImage = (settingsMap.get('model_image') ?? '').trim();
  if (!currentModelImage) {
    await updateSiteImageSetting('model_image', MODEL_IMAGE, {
      markStatic: false,
    });
    syncedSiteSettings += 1;
    restoredSiteSettings += 1;
  } else {
    const changed = settingsMap.get('model_image_is_static') !== '0';
    await updateSiteImageSetting('model_image', currentModelImage, {
      markStatic: false,
    });
    if (changed) syncedSiteSettings += 1;
  }

  let parsedSiteContent: Partial<SiteContent> | null = null;
  const rawSiteContent = settingsMap.get('site_content');
  if (rawSiteContent) {
    try {
      const parsed = JSON.parse(rawSiteContent) as Partial<SiteContent>;
      if (parsed && typeof parsed === 'object') {
        parsedSiteContent = parsed;
      }
    } catch {
      parsedSiteContent = null;
    }
  }

  const siteContentIsEmpty =
    !parsedSiteContent ||
    (!parsedSiteContent.heroRole?.en?.trim() &&
      !parsedSiteContent.biographyStatement?.en?.trim() &&
      (!Array.isArray(parsedSiteContent.practiceDisciplines) ||
        parsedSiteContent.practiceDisciplines.length === 0) &&
      (!Array.isArray(parsedSiteContent.biographyStats) ||
        parsedSiteContent.biographyStats.length === 0));

  if (siteContentIsEmpty) {
    await updateSiteContentSetting(createDefaultSiteContent(), {
      markStatic: false,
    });
    syncedSiteSettings += 1;
    restoredSiteSettings += 1;
  } else {
    const defaultContent = createDefaultSiteContent();
    const mergedContent: SiteContent = {
      heroWordmark:
        typeof parsedSiteContent?.heroWordmark === 'string' &&
        parsedSiteContent.heroWordmark.trim()
          ? parsedSiteContent.heroWordmark
          : defaultContent.heroWordmark,
      heroRole: parsedSiteContent?.heroRole ?? defaultContent.heroRole,
      heroOrigin: parsedSiteContent?.heroOrigin ?? defaultContent.heroOrigin,
      practiceSubtitle:
        parsedSiteContent?.practiceSubtitle ?? defaultContent.practiceSubtitle,
      practiceDisciplines: Array.isArray(parsedSiteContent?.practiceDisciplines)
        ? parsedSiteContent.practiceDisciplines
        : defaultContent.practiceDisciplines,
      biographySubtitle:
        parsedSiteContent?.biographySubtitle ?? defaultContent.biographySubtitle,
      biographyStatement:
        parsedSiteContent?.biographyStatement ??
        defaultContent.biographyStatement,
      biographyVideoId:
        typeof parsedSiteContent?.biographyVideoId === 'string'
          ? parsedSiteContent.biographyVideoId
          : defaultContent.biographyVideoId,
      biographyVideoStart:
        typeof parsedSiteContent?.biographyVideoStart === 'number'
          ? parsedSiteContent.biographyVideoStart
          : defaultContent.biographyVideoStart,
      biographyCaption:
        parsedSiteContent?.biographyCaption ?? defaultContent.biographyCaption,
      biographyStats: Array.isArray(parsedSiteContent?.biographyStats)
        ? parsedSiteContent.biographyStats
        : defaultContent.biographyStats,
      contactEmail:
        typeof parsedSiteContent?.contactEmail === 'string'
          ? parsedSiteContent.contactEmail
          : defaultContent.contactEmail,
      contactStudioName:
        typeof parsedSiteContent?.contactStudioName === 'string'
          ? parsedSiteContent.contactStudioName
          : defaultContent.contactStudioName,
      contactStudioLocation:
        typeof parsedSiteContent?.contactStudioLocation === 'string'
          ? parsedSiteContent.contactStudioLocation
          : defaultContent.contactStudioLocation,
    };
    const changed = settingsMap.get('site_content_is_static') !== '0';
    await updateSiteContentSetting(mergedContent, { markStatic: false });
    if (changed) syncedSiteSettings += 1;
  }

  // Mark database as 100% DB-authoritative (no static code fallback)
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

  const [catTotalRes, projTotalRes, journalTotalRes] = await Promise.all([
    db.execute('SELECT COUNT(*) AS count FROM portfolio_categories'),
    db.execute('SELECT COUNT(*) AS count FROM projects'),
    db.execute('SELECT COUNT(*) AS count FROM journal_entries'),
  ]);

  return {
    staticCodePurged: true,
    synced: {
      categories: syncedCategories,
      projects: syncedProjects,
      journal: syncedJournal,
      siteSettings: syncedSiteSettings,
    },
    restoredFromEmpty: {
      categories: restoredCategories,
      projects: restoredProjects,
      journal: restoredJournal,
      siteSettings: restoredSiteSettings,
    },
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
