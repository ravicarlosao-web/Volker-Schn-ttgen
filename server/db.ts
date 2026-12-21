import { createClient as createWebClient, type Client } from '@libsql/client/web';
import crypto from 'node:crypto';
import {
  sortProjectsByIndex,
  type EnquiryItem,
  type JournalEntry,
  type PortfolioCategoryItem,
  type ProjectItem,
} from '../src/data/formtectureData.ts';
import {
  createEmptySiteContent,
  type LocalizedTags,
  type LocalizedText,
  type SiteContent,
  type SiteDisciplineItem,
  type SiteStatItem,
} from '../src/data/siteContent.ts';
import {
  cleanEnvValue,
  getTursoCredentials,
  getTursoDiagnosticsMeta,
  normalizeAssetUrl,
  type TursoDiagnosticsMeta,
} from './env.ts';

let clientInstance: Client | null = null;
let initPromise: Promise<void> | null = null;

export function isTursoCloudConfigured(): boolean {
  return getTursoCredentials().configured;
}

export function isServerlessOrProd(): boolean {
  return (
    Boolean(cleanEnvValue(process.env.VERCEL)) ||
    cleanEnvValue(process.env.NODE_ENV) === 'production'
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
  constructor(message?: string) {
    super(
      message ||
        getTursoDiagnosticsMeta().rejectionReason ||
        'Turso database is not configured (missing TURSO_DATABASE_URL).',
    );
    this.name = 'DatabaseNotConfiguredError';
  }
}

async function ensureDbClient(): Promise<Client> {
  if (!isPersistenceEnabled()) {
    throw new DatabaseNotConfiguredError();
  }
  if (clientInstance) return clientInstance;

  const { url: tursoUrl, authToken: tursoToken, configured } =
    getTursoCredentials();

  if (configured && tursoUrl) {
    clientInstance = createWebClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
    });
  } else {
    if (isServerlessOrProd()) {
      throw new DatabaseNotConfiguredError();
    }
    const { createClient } = await import('@libsql/client');
    const lowerUrl = tursoUrl.toLowerCase();
    const localUrl =
      lowerUrl.startsWith('file:') || lowerUrl === ':memory:'
        ? tursoUrl
        : 'file:local-studio.db';
    clientInstance = createClient({
      url: localUrl,
    });
  }

  return clientInstance;
}

export function getDb(): Client {
  if (!isPersistenceEnabled()) {
    throw new DatabaseNotConfiguredError();
  }
  if (clientInstance) return clientInstance;

  const { url: tursoUrl, authToken: tursoToken, configured } =
    getTursoCredentials();

  if (configured && tursoUrl) {
    clientInstance = createWebClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
    });
    return clientInstance;
  }

  throw new Error('Database client not initialized. Call initDatabase() first.');
}

export function sanitizeDbErrorMessage(err: unknown): string {
  if (err instanceof DatabaseNotConfiguredError) {
    return err.message;
  }
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').trim()
      : '';
  let msg = err instanceof Error ? err.message : String(err ?? 'Unknown database error');
  msg = msg
    .replace(/(libsql|https?):\/\/[^\s'"`]+/gi, '[redacted-url]')
    .replace(/Bearer\s+[^\s'"`]+/gi, 'Bearer [redacted]')
    .replace(/\s+/g, ' ')
    .trim();
  if (msg.length > 160) {
    msg = `${msg.slice(0, 157)}...`;
  }
  if (code && !msg.includes(code)) {
    return `${code}: ${msg}`;
  }
  return msg || 'Database connection failed.';
}

function isMissingTableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /no such table|does not exist/i.test(msg);
}

function isMissingColumnError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /no such column|has no column named/i.test(msg);
}

function quoteIdent(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

function extractCatalogTableName(row: Record<string, unknown>): string {
  const indexed = row as unknown as Record<number, unknown>;
  const raw = row.name ?? row.NAME ?? indexed[0];
  return typeof raw === 'string' ? raw.trim() : '';
}

async function listUserTables(db: Client): Promise<Map<string, string>> {
  const tableMap = new Map<string, string>();
  const catalogQueries = [
    "SELECT name FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY name ASC",
    "SELECT name FROM sqlite_schema WHERE type IN ('table', 'view') ORDER BY name ASC",
  ];
  for (const sql of catalogQueries) {
    try {
      const res = await db.execute(sql);
      for (const r of res.rows) {
        const name = extractCatalogTableName(r as Record<string, unknown>);
        if (!name || name.startsWith('sqlite_')) continue;
        const lower = name.toLowerCase();
        if (!tableMap.has(lower)) {
          tableMap.set(lower, name);
        }
      }
      if (tableMap.size > 0) break;
    } catch {
      // Try fallback sqlite catalog view
    }
  }
  return tableMap;
}

async function queryTableSafe(
  db: Client,
  tableMap: Map<string, string>,
  canonicalName: string,
  primarySqlBuilder: (quotedTableName: string) => string,
  fallbackSqlBuilder?: (quotedTableName: string) => string,
): Promise<{ exists: boolean; rows: Array<Record<string, unknown>> }> {
  const actualName = tableMap.get(canonicalName.toLowerCase()) ?? canonicalName;
  const quoted = quoteIdent(actualName);
  try {
    const res = await db.execute(primarySqlBuilder(quoted));
    return { exists: true, rows: res.rows as Array<Record<string, unknown>> };
  } catch (err) {
    if (isMissingTableError(err)) {
      return { exists: false, rows: [] };
    }
    if (fallbackSqlBuilder && isMissingColumnError(err)) {
      try {
        const fallbackRes = await db.execute(fallbackSqlBuilder(quoted));
        return {
          exists: true,
          rows: fallbackRes.rows as Array<Record<string, unknown>>,
        };
      } catch (fallbackErr) {
        if (isMissingTableError(fallbackErr)) {
          return { exists: false, rows: [] };
        }
        throw fallbackErr;
      }
    }
    throw err;
  }
}

export async function pingDatabase(): Promise<boolean> {
  if (!isPersistenceEnabled()) return false;
  try {
    const db = await ensureDbClient();
    await db.execute('SELECT 1');
    return true;
  } catch (err) {
    console.error('[db] Database health ping failed:', err);
    return false;
  }
}

export interface DatabaseHealthDiagnostics {
  dbStatus: 'ok' | 'error';
  dbError: string | null;
  tursoMeta: TursoDiagnosticsMeta;
  tablesPresent: number;
  schemaTables: string[];
  counts: {
    siteSettings: number;
    heroImages: number;
    categories: number;
    projects: number;
    journalEntries: number;
  };
}

export async function getDatabaseHealthDiagnostics(): Promise<DatabaseHealthDiagnostics> {
  const tursoMeta = getTursoDiagnosticsMeta();
  if (!isPersistenceEnabled()) {
    return {
      dbStatus: 'error',
      dbError:
        tursoMeta.rejectionReason ||
        'Turso database is not configured (missing TURSO_DATABASE_URL).',
      tursoMeta,
      tablesPresent: 0,
      schemaTables: [],
      counts: {
        siteSettings: 0,
        heroImages: 0,
        categories: 0,
        projects: 0,
        journalEntries: 0,
      },
    };
  }

  try {
    const db = await ensureDbClient();
    await db.execute('SELECT 1');
    const { parsed, tablesPresent, schemaTables, counts } =
      await readPortfolioFromDb(db);
    return {
      dbStatus: 'ok',
      dbError: null,
      tursoMeta,
      tablesPresent,
      schemaTables,
      counts: {
        ...counts,
        heroImages: parsed.heroImages.length,
      },
    };
  } catch (err) {
    console.error('[db] Database health diagnostics failed:', err);
    return {
      dbStatus: 'error',
      dbError: sanitizeDbErrorMessage(err),
      tursoMeta,
      tablesPresent: 0,
      schemaTables: [],
      counts: {
        siteSettings: 0,
        heroImages: 0,
        categories: 0,
        projects: 0,
        journalEntries: 0,
      },
    };
  }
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
      detail_image TEXT NOT NULL DEFAULT '',
      detail_image_orientation TEXT NOT NULL DEFAULT '',
      gallery_json TEXT NOT NULL,
      closing_images_json TEXT NOT NULL DEFAULT '[]',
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
    if (table === 'projects' && !colNames.has('detail_image')) {
      await db.execute(
        `ALTER TABLE projects ADD COLUMN detail_image TEXT NOT NULL DEFAULT ''`,
      );
    }
    if (table === 'projects' && !colNames.has('detail_image_orientation')) {
      await db.execute(
        `ALTER TABLE projects ADD COLUMN detail_image_orientation TEXT NOT NULL DEFAULT ''`,
      );
    }
    if (table === 'projects' && !colNames.has('closing_images_json')) {
      await db.execute(
        `ALTER TABLE projects ADD COLUMN closing_images_json TEXT NOT NULL DEFAULT '[]'`,
      );
    }
    if (table === 'journal_entries' && !colNames.has('gallery_json')) {
      await db.execute(
        `ALTER TABLE journal_entries ADD COLUMN gallery_json TEXT NOT NULL DEFAULT '[]'`,
      );
    }
    if (!colNames.has('sort_order')) {
      await db.execute(
        `ALTER TABLE ${table} ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0`,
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
      tursoMeta: getTursoDiagnosticsMeta(),
      tablesPresent: 0,
      schemaTables: [],
      counts: {
        siteSettings: 0,
        heroImages: 0,
        categories: 0,
        projects: 0,
        journalEntries: 0,
      },
      fetchedAt: new Date().toISOString(),
    },
  };
}

const BIOGRAPHY_MIGRATION_KEY = 'biography_migrated_to_db_v1';

const ONE_TIME_BIOGRAPHY_MIGRATION_DATA = {
  biographySubtitle: {
    en: 'German sculptor and new media artist based in Sintra, Portugal since 1993.',
    pt: 'Escultor e artista de novos média alemão, radicado em Sintra, Portugal desde 1993.',
    de: 'Deutscher Bildhauer und Medienkünstler, seit 1993 in Sintra, Portugal ansässig.',
  },
  biographyStatement: {
    en: 'Born in Attendorn, Germany in 1961, Volker Schnüttgen studied sculpture and printmaking at the University of the Arts Bremen (1982) before settling in Sintra, Portugal in 1993 alongside the stone-cutting workshops of Pêro Pinheiro. Bridging hand-carved Lioz limestone, wood, and weathering steel with multimedia and digital processes, he completed his Master’s in Multimedia Art and taught sculpture at the Faculty of Fine Arts of the University of Porto (FBAUP, 2010–2016). His public works and installations span Portugal, Germany, and Sweden, represented by zet gallery.',
    pt: 'Nascido em Attendorn, Alemanha, em 1961, Volker Schnüttgen estudou escultura e gravura na Universidade das Artes de Bremen (1982), fixando-se em Sintra, Portugal, em 1993 em contacto direto com as oficinas de cantaria de Pêro Pinheiro. Cruzando pedra calcária lioz, madeira e aço corten com processos multimédia e digitais, concluiu o mestrado em Arte Multimédia e lecionou escultura na Faculdade de Belas Artes da Universidade do Porto (FBAUP, 2010–2016). A sua obra pública e instalações estendem-se por Portugal, Alemanha e Suécia, com representação da zet gallery.',
    de: 'Geboren 1961 in Attendorn, Deutschland, studierte Volker Schnüttgen Bildhauerei und Druckgrafik an der Hochschule für Künste Bremen (1982), bevor er sich 1993 in Sintra, Portugal, im Umfeld der Steinmetzwerkstätten von Pêro Pinheiro niederließ. Zwischen behauenem Lioz-Kalkstein, Holz und Cortenstahl sowie multimedialen und digitalen Verfahren schloss er seinen Master in Multimedia-Kunst ab und lehrte Bildhauerei an der Kunstfakultät der Universität Porto (FBAUP, 2010–2016). Seine Skulpturen im öffentlichen Raum entstehen in Portugal, Deutschland und Schweden; vertreten wird er durch die zet gallery.',
  },
  biographyVideoId: 'aLr3nrqZ9jE',
  biographyVideoStart: 1667,
  biographyCaption: {
    en: 'STUDIO DOCUMENTARY — "DA PEDRA: TECHNICAL-POETIC EXPERIENCES OF A SCULPTOR" · ZET GALLERY / U.PORTO',
    pt: 'DOCUMENTÁRIO — "DA PEDRA: EXPERIÊNCIAS TÉCNICO-POÉTICAS DE UM ESCULTOR" · ZET GALLERY / U.PORTO',
    de: 'DOKUMENTARFILM — "DA PEDRA: TECHNISCH-POETISCHE ERFAHRUNGEN EINES BILDHAUERS" · ZET GALLERY / U.PORTO',
  },
  biographyStats: [
    {
      value: '1961',
      label: {
        en: 'BORN IN ATTENDORN, GERMANY',
        pt: 'NASCIMENTO EM ATTENDORN, ALEMANHA',
        de: 'GEBOREN IN ATTENDORN, DEUTSCHLAND',
      },
    },
    {
      value: '1993',
      label: {
        en: 'STUDIO SETTLED IN SINTRA, PORTUGAL',
        pt: 'ATELIER FIXADO EM SINTRA, PORTUGAL',
        de: 'ATELIER IN SINTRA, PORTUGAL ETABLIERT',
      },
    },
    {
      value: '2010–16',
      label: {
        en: 'SCULPTURE LECTURER, FBAUP PORTO',
        pt: 'DOCENTE DE ESCULTURA, FBAUP PORTO',
        de: 'DOZENT FÜR BILDHAUEREI, FBAUP PORTO',
      },
    },
    {
      value: '1986',
      label: {
        en: 'EXHIBITIONS & PUBLIC WORKS SINCE',
        pt: 'EXPOSIÇÕES E OBRA PÚBLICA DESDE',
        de: 'AUSSTELLUNGEN & ÖFFENTLICHE WERKE SEIT',
      },
    },
  ],
};

function hasAnyLocText(field: LocalizedText | undefined): boolean {
  if (!field) return false;
  return Boolean(field.en?.trim() || field.pt?.trim() || field.de?.trim());
}

async function migrateBiographyToDatabaseIfNeeded(db: Client): Promise<void> {
  if (await isDatabaseWipedFlag(db)) return;

  const markerRes = await db.execute({
    sql: 'SELECT value FROM site_settings WHERE key = ? LIMIT 1',
    args: [BIOGRAPHY_MIGRATION_KEY],
  });
  if (markerRes.rows.length > 0 && asStr(markerRes.rows[0].value) === '1') {
    return;
  }

  const existingRes = await db.execute({
    sql: 'SELECT value FROM site_settings WHERE key = ? LIMIT 1',
    args: ['site_content'],
  });
  let base: SiteContent = createEmptySiteContent();
  if (existingRes.rows.length > 0) {
    try {
      const parsed = JSON.parse(asStr(existingRes.rows[0].value)) as Record<
        string,
        unknown
      >;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        base = {
          heroWordmark: asStr(parsed.heroWordmark),
          heroRole: parseLocalizedTextField(parsed.heroRole),
          heroOrigin: parseLocalizedTextField(parsed.heroOrigin),
          practiceSubtitle: parseLocalizedTextField(parsed.practiceSubtitle),
          practiceDisciplines: Array.isArray(parsed.practiceDisciplines)
            ? (parsed.practiceDisciplines as SiteDisciplineItem[])
            : [],
          biographySubtitle: parseLocalizedTextField(parsed.biographySubtitle),
          biographyStatement: parseLocalizedTextField(parsed.biographyStatement),
          biographyVideoId: asStr(parsed.biographyVideoId),
          biographyVideoStart:
            typeof parsed.biographyVideoStart === 'number' &&
            Number.isFinite(parsed.biographyVideoStart)
              ? parsed.biographyVideoStart
              : 0,
          biographyCaption: parseLocalizedTextField(parsed.biographyCaption),
          biographyStats: Array.isArray(parsed.biographyStats)
            ? (parsed.biographyStats as SiteStatItem[])
            : [],
          contactEmail: asStr(parsed.contactEmail),
          contactStudioName: asStr(parsed.contactStudioName),
          contactStudioLocation: asStr(parsed.contactStudioLocation),
        };
      }
    } catch {
      // keep empty base on malformed JSON
    }
  }

  const merged: SiteContent = {
    ...base,
    biographySubtitle: hasAnyLocText(base.biographySubtitle)
      ? base.biographySubtitle
      : ONE_TIME_BIOGRAPHY_MIGRATION_DATA.biographySubtitle,
    biographyStatement: hasAnyLocText(base.biographyStatement)
      ? base.biographyStatement
      : ONE_TIME_BIOGRAPHY_MIGRATION_DATA.biographyStatement,
    biographyVideoId:
      base.biographyVideoId.trim() || ONE_TIME_BIOGRAPHY_MIGRATION_DATA.biographyVideoId,
    biographyVideoStart:
      base.biographyVideoId.trim() &&
      base.biographyVideoId.trim() !== ONE_TIME_BIOGRAPHY_MIGRATION_DATA.biographyVideoId
        ? Math.max(0, Math.round(base.biographyVideoStart || 0))
        : base.biographyVideoStart > 0
          ? Math.round(base.biographyVideoStart)
          : ONE_TIME_BIOGRAPHY_MIGRATION_DATA.biographyVideoStart,
    biographyCaption: hasAnyLocText(base.biographyCaption)
      ? base.biographyCaption
      : ONE_TIME_BIOGRAPHY_MIGRATION_DATA.biographyCaption,
    biographyStats:
      Array.isArray(base.biographyStats) && base.biographyStats.length > 0
        ? base.biographyStats
        : ONE_TIME_BIOGRAPHY_MIGRATION_DATA.biographyStats,
  };

  const nowIso = new Date().toISOString();
  await Promise.all([
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES ('site_content', ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [JSON.stringify(merged), nowIso],
    }),
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES ('site_content_is_static', '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [nowIso],
    }),
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES (?, '1', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [BIOGRAPHY_MIGRATION_KEY, nowIso],
    }),
  ]);
}

/**
 * Memoized schema-only initializer plus one-time Biography DB migration.
 */
export async function initDatabase(): Promise<void> {
  if (!isPersistenceEnabled()) return;
  if (!initPromise) {
    initPromise = (async () => {
      const db = await ensureDbClient();
      await createSchemaTables(db);
      await upgradeExistingTablesColumns(
        db,
        new Set(['portfolio_categories', 'projects', 'journal_entries']),
      );
      await migrateBiographyToDatabaseIfNeeded(db);
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

async function ensureTablesForWrite(): Promise<void> {
  const db = await ensureDbClient();
  await createSchemaTables(db);
  await upgradeExistingTablesColumns(
    db,
    new Set(['portfolio_categories', 'projects', 'journal_entries']),
  );
  if (await isDatabaseWipedFlag(db)) {
    await setDatabaseWipedFlag(db, false);
  }
  initPromise = Promise.resolve();
}

export interface PortfolioDataMeta {
  source: 'turso' | 'sqlite' | 'memory';
  dbConnected: boolean;
  tursoConfigured: boolean;
  tursoMeta?: TursoDiagnosticsMeta;
  tablesPresent: number;
  schemaTables?: string[];
  counts?: {
    siteSettings: number;
    heroImages: number;
    categories: number;
    projects: number;
    journalEntries: number;
  };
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

function asStr(val: unknown): string {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === 'null' || trimmed === 'undefined') return '';
    return val;
  }
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return '';
}

function parseStringArray(raw: unknown, normalizeUrls = false): string[] {
  const toCleanList = (arr: unknown[]): string[] =>
    arr
      .map((item) => (normalizeUrls ? normalizeAssetUrl(item) : asStr(item).trim()))
      .filter((s) => Boolean(s) && s !== 'null' && s !== 'undefined');

  if (Array.isArray(raw)) {
    return toCleanList(raw);
  }
  const str = asStr(raw).trim();
  if (!str || str === 'null' || str === 'undefined') return [];
  try {
    const parsed = JSON.parse(str) as unknown;
    if (Array.isArray(parsed)) {
      return toCleanList(parsed);
    }
    if (normalizeUrls && typeof parsed === 'string') {
      const normalized = normalizeAssetUrl(parsed);
      return normalized ? [normalized] : [];
    }
  } catch {
    if (normalizeUrls) {
      const normalized = normalizeAssetUrl(str);
      if (normalized && (normalized.startsWith('http') || normalized.startsWith('/'))) {
        return [normalized];
      }
    }
  }
  return [];
}

function parseLocalizedTextField(raw: unknown): LocalizedText {
  if (typeof raw === 'string') {
    const cleaned = asStr(raw);
    return { en: cleaned, pt: cleaned, de: cleaned };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { en: '', pt: '', de: '' };
  }
  const rec = raw as Record<string, unknown>;
  return {
    en: asStr(rec.en),
    pt: asStr(rec.pt),
    de: asStr(rec.de),
  };
}

function parseLocalizedTagsField(raw: unknown): LocalizedTags {
  if (Array.isArray(raw)) {
    const list = parseStringArray(raw, false);
    return { en: list, pt: list, de: list };
  }
  if (!raw || typeof raw !== 'object') {
    return { en: [], pt: [], de: [] };
  }
  const rec = raw as Record<string, unknown>;
  return {
    en: parseStringArray(rec.en, false),
    pt: parseStringArray(rec.pt, false),
    de: parseStringArray(rec.de, false),
  };
}

function parseFeaturedFlag(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return trimmed === '1' || trimmed === 'true' || trimmed === 'yes';
  }
  return false;
}

function parsePortfolioRows(
  settingsRows: Array<Record<string, unknown>>,
  catRows: Array<Record<string, unknown>>,
  projRows: Array<Record<string, unknown>>,
  journalRows: Array<Record<string, unknown>>,
): PublicPortfolioPayload {
  const parseTranslations = <T>(raw: unknown): T | undefined => {
    const str = asStr(raw).trim();
    if (!str || str === '{}' || str === 'null') {
      return undefined;
    }
    try {
      const parsed = JSON.parse(str) as T;
      if (
        parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        Object.keys(parsed).length > 0
      ) {
        return parsed;
      }
    } catch {
      // ignore malformed translation json
    }
    return undefined;
  };

  const settingsMap = new Map<string, string>();
  for (const r of settingsRows) {
    const indexed = r as unknown as Record<number, unknown>;
    const key = asStr(r.key ?? indexed[0]).trim();
    const value = asStr(r.value ?? indexed[1]);
    if (key) {
      settingsMap.set(key, value);
    }
  }

  let heroImages = parseStringArray(
    settingsMap.get('hero_images') ?? settingsMap.get('hero_slides'),
    true,
  );
  const singleHeroSetting = normalizeAssetUrl(settingsMap.get('hero_image') ?? '');
  if (heroImages.length === 0 && singleHeroSetting) {
    heroImages = [singleHeroSetting];
  }

  const heroImage = heroImages[0] || singleHeroSetting || '';
  const practiceImage = normalizeAssetUrl(settingsMap.get('practice_image') ?? '');
  const modelImage = normalizeAssetUrl(settingsMap.get('model_image') ?? '');

  let siteContent: SiteContent = createEmptySiteContent();
  const rawSiteContent = settingsMap.get('site_content');
  if (rawSiteContent) {
    try {
      const parsed = JSON.parse(rawSiteContent) as Record<string, unknown> | null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const practiceDisciplines: SiteDisciplineItem[] = Array.isArray(
          parsed.practiceDisciplines,
        )
          ? parsed.practiceDisciplines
              .filter((d): d is Record<string, unknown> => Boolean(d && typeof d === 'object' && !Array.isArray(d)))
              .map((d, idx) => ({
                id: asStr(d.id) || `discipline-${idx + 1}`,
                code: asStr(d.code),
                title: parseLocalizedTextField(d.title),
                description: parseLocalizedTextField(d.description),
                tags: parseLocalizedTagsField(d.tags),
              }))
          : [];

        const biographyStats: SiteStatItem[] = Array.isArray(parsed.biographyStats)
          ? parsed.biographyStats
              .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object' && !Array.isArray(s)))
              .map((s) => {
                const unit = asStr(s.unit);
                return {
                  value: asStr(s.value),
                  ...(unit ? { unit } : {}),
                  label: parseLocalizedTextField(s.label),
                };
              })
          : [];

        siteContent = {
          heroWordmark: asStr(parsed.heroWordmark),
          heroRole: parseLocalizedTextField(parsed.heroRole),
          heroOrigin: parseLocalizedTextField(parsed.heroOrigin),
          practiceSubtitle: parseLocalizedTextField(parsed.practiceSubtitle),
          practiceDisciplines,
          biographySubtitle: parseLocalizedTextField(parsed.biographySubtitle),
          biographyStatement: parseLocalizedTextField(parsed.biographyStatement),
          biographyVideoId: asStr(parsed.biographyVideoId),
          biographyVideoStart:
            typeof parsed.biographyVideoStart === 'number' &&
            Number.isFinite(parsed.biographyVideoStart)
              ? parsed.biographyVideoStart
              : 0,
          biographyCaption: parseLocalizedTextField(parsed.biographyCaption),
          biographyStats,
          contactEmail: asStr(parsed.contactEmail),
          contactStudioName: asStr(parsed.contactStudioName),
          contactStudioLocation: asStr(parsed.contactStudioLocation),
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
      asStr(r.image_orientation) === 'horizontal' ? 'horizontal' : 'vertical';
    return {
      id: asStr(r.id),
      code: asStr(r.code),
      title: asStr(r.title),
      categoryLine: asStr(r.category_line),
      metaLine: asStr(r.meta_line),
      image: normalizeAssetUrl(r.image),
      imageOrientation,
      ...(translations ? { translations } : {}),
    };
  });

  const ALLOWED_PROJECT_TYPOLOGIES = new Set<ProjectItem['typology']>([
    'SCULPTURE',
    'INSTALLATION',
    'SITE & PUBLIC',
    'SERIES',
  ]);

  const rawProjects: ProjectItem[] = projRows.map((r) => {
    const gallery = parseStringArray(r.gallery_json, true);

    let steps: ProjectItem['steps'] = [
      { label: 'Material', text: '' },
      { label: 'Form', text: '' },
      { label: 'Context', text: '' },
    ];
    try {
      const parsed = JSON.parse(asStr(r.steps_json)) as unknown;
      if (Array.isArray(parsed) && parsed.length >= 3) {
        const s0 = parsed[0] as Record<string, unknown> | null;
        const s1 = parsed[1] as Record<string, unknown> | null;
        const s2 = parsed[2] as Record<string, unknown> | null;
        steps = [
          { label: asStr(s0?.label) || 'Material', text: asStr(s0?.text) },
          { label: asStr(s1?.label) || 'Form', text: asStr(s1?.text) },
          { label: asStr(s2?.label) || 'Context', text: asStr(s2?.text) },
        ];
      }
    } catch {
      // fallback preserved
    }

    const translations = parseTranslations<ProjectItem['translations']>(
      r.translations_json,
    );
    const imageOrientation =
      asStr(r.image_orientation) === 'vertical' ? 'vertical' : 'horizontal';
    const detailImage = normalizeAssetUrl(r.detail_image);
    const rawDetailOrientation = asStr(r.detail_image_orientation);
    const detailImageOrientation: ProjectItem['detailImageOrientation'] =
      rawDetailOrientation === 'vertical'
        ? 'vertical'
        : rawDetailOrientation === 'horizontal'
          ? 'horizontal'
          : undefined;
    const rawTypology = asStr(r.typology) as ProjectItem['typology'];
    const typology: ProjectItem['typology'] = ALLOWED_PROJECT_TYPOLOGIES.has(
      rawTypology,
    )
      ? rawTypology
      : 'SCULPTURE';

    const closingImages = parseStringArray(r.closing_images_json, true).slice(0, 2);

    return {
      id: asStr(r.id),
      floor: asStr(r.floor),
      title: asStr(r.title),
      location: asStr(r.location),
      year: asStr(r.year),
      typology,
      portfolioCategory: asStr(r.portfolio_category),
      categoryLine: asStr(r.category_line),
      medium: asStr(r.medium),
      context: asStr(r.context),
      lead: asStr(r.lead),
      image: normalizeAssetUrl(r.image),
      imageOrientation,
      ...(detailImage ? { detailImage } : {}),
      ...(detailImageOrientation ? { detailImageOrientation } : {}),
      gallery,
      ...(closingImages.length > 0 ? { closingImages } : {}),
      steps,
      featured: parseFeaturedFlag(r.featured),
      ...(translations ? { translations } : {}),
    };
  });
  const projects: ProjectItem[] = sortProjectsByIndex(
    rawProjects,
    categories.map((c) => c.id),
  );

  const journalEntries: JournalEntry[] = journalRows.map((r) => {
    const introParagraphs = parseStringArray(r.intro_paragraphs_json, false);
    const details = parseStringArray(r.details_json, false);
    const gallery = parseStringArray(r.gallery_json, true);

    const translations = parseTranslations<JournalEntry['translations']>(
      r.translations_json,
    );
    const rawCategory = asStr(r.category);
    const category: JournalEntry['category'] =
      rawCategory === 'PUBLICATION' ? 'PUBLICATION' : 'EXHIBITION';

    return {
      id: asStr(r.id),
      date: asStr(r.date),
      category,
      title: asStr(r.title),
      subtitle: asStr(r.subtitle),
      image: normalizeAssetUrl(r.image),
      ...(gallery.length > 0 ? { gallery } : {}),
      creditLabel: asStr(r.credit_label),
      creditValue: asStr(r.credit_value),
      secondaryLabel: asStr(r.secondary_label),
      secondaryValue: asStr(r.secondary_value),
      introParagraphs,
      largeHeading: asStr(r.large_heading),
      largeHeadingText: asStr(r.large_heading_text),
      subHeading: asStr(r.sub_heading),
      subHeadingText: asStr(r.sub_heading_text),
      details,
      featured: parseFeaturedFlag(r.featured),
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
    staticCodePurged: true,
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
 * Strictly read-only inspection of database tables and content WITHOUT creating,
 * altering, writing, or seeding any tables.
 */
export async function inspectDatabaseTables(): Promise<DatabaseInspectionReport> {
  if (!isPersistenceEnabled()) {
    const emptyPortfolio = createEmptyPortfolioPayload();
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
  const tableMap = await listUserTables(db);

  const [settingsResult, catResult, projResult, journalResult, enquiriesResult] =
    await Promise.all([
      queryTableSafe(db, tableMap, 'site_settings', (t) => `SELECT * FROM ${t}`),
      queryTableSafe(
        db,
        tableMap,
        'portfolio_categories',
        (t) => `SELECT * FROM ${t} ORDER BY sort_order ASC, code ASC`,
        (t) => `SELECT * FROM ${t}`,
      ),
      queryTableSafe(
        db,
        tableMap,
        'projects',
        (t) => `SELECT * FROM ${t} ORDER BY sort_order ASC, floor ASC`,
        (t) => `SELECT * FROM ${t}`,
      ),
      queryTableSafe(
        db,
        tableMap,
        'journal_entries',
        (t) => `SELECT * FROM ${t} ORDER BY sort_order ASC`,
        (t) => `SELECT * FROM ${t}`,
      ),
      queryTableSafe(
        db,
        tableMap,
        'enquiries',
        (t) => `SELECT COUNT(*) AS count FROM ${t}`,
      ),
    ]);

  const detectedSet = new Set<string>(tableMap.keys());
  if (settingsResult.exists) detectedSet.add('site_settings');
  if (catResult.exists) detectedSet.add('portfolio_categories');
  if (projResult.exists) detectedSet.add('projects');
  if (journalResult.exists) detectedSet.add('journal_entries');
  if (enquiriesResult.exists) detectedSet.add('enquiries');

  const tablesPresent = CONTENT_TABLES.filter((name) =>
    detectedSet.has(name),
  ).length;
  const schemaTables = Array.from(
    new Set([...tableMap.values(), ...detectedSet]),
  ).sort();

  const parsed = parsePortfolioRows(
    settingsResult.rows,
    catResult.rows,
    projResult.rows,
    journalResult.rows,
  );

  const portfolio: PublicPortfolioPayload = {
    ...parsed,
    dataMeta: {
      source: isTursoCloudConfigured() ? 'turso' : 'sqlite',
      dbConnected: true,
      tursoConfigured: isTursoCloudConfigured(),
      tursoMeta: getTursoDiagnosticsMeta(),
      tablesPresent,
      schemaTables,
      counts: {
        siteSettings: settingsResult.rows.length,
        heroImages: parsed.heroImages.length,
        categories: parsed.categories.length,
        projects: parsed.projects.length,
        journalEntries: parsed.journalEntries.length,
      },
      fetchedAt: new Date().toISOString(),
    },
  };

  const enquiriesCount = enquiriesResult.exists
    ? Number(enquiriesResult.rows[0]?.count ?? 0)
    : 0;
  const tables: TableInspectionEntry[] = [
    {
      name: 'site_settings',
      exists: settingsResult.exists,
      rowCount: settingsResult.rows.length,
    },
    {
      name: 'portfolio_categories',
      exists: catResult.exists,
      rowCount: portfolio.categories.length,
    },
    {
      name: 'projects',
      exists: projResult.exists,
      rowCount: portfolio.projects.length,
    },
    {
      name: 'journal_entries',
      exists: journalResult.exists,
      rowCount: portfolio.journalEntries.length,
    },
    {
      name: 'enquiries',
      exists: enquiriesResult.exists,
      rowCount: enquiriesCount,
    },
  ];

  const allContentTablesExist = tables.every((t) => t.exists);
  const hasContent =
    portfolio.heroImages.length > 0 ||
    Boolean(portfolio.practiceImage) ||
    Boolean(portfolio.siteContent.heroWordmark?.trim()) ||
    portfolio.categories.length > 0 ||
    portfolio.projects.length > 0 ||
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
  tablesPresent: number;
  schemaTables: string[];
  counts: {
    siteSettings: number;
    heroImages: number;
    categories: number;
    projects: number;
    journalEntries: number;
  };
}> {
  const tableMap = await listUserTables(db);

  const [settingsResult, catResult, projResult, journalResult] =
    await Promise.all([
      queryTableSafe(db, tableMap, 'site_settings', (t) => `SELECT * FROM ${t}`),
      queryTableSafe(
        db,
        tableMap,
        'portfolio_categories',
        (t) => `SELECT * FROM ${t} ORDER BY sort_order ASC, code ASC`,
        (t) => `SELECT * FROM ${t}`,
      ),
      queryTableSafe(
        db,
        tableMap,
        'projects',
        (t) => `SELECT * FROM ${t} ORDER BY sort_order ASC, floor ASC`,
        (t) => `SELECT * FROM ${t}`,
      ),
      queryTableSafe(
        db,
        tableMap,
        'journal_entries',
        (t) => `SELECT * FROM ${t} ORDER BY sort_order ASC`,
        (t) => `SELECT * FROM ${t}`,
      ),
    ]);

  const detectedSet = new Set<string>(tableMap.keys());
  if (settingsResult.exists) detectedSet.add('site_settings');
  if (catResult.exists) detectedSet.add('portfolio_categories');
  if (projResult.exists) detectedSet.add('projects');
  if (journalResult.exists) detectedSet.add('journal_entries');

  const tablesPresent = CONTENT_TABLES.filter((name) =>
    detectedSet.has(name),
  ).length;
  const schemaTables = Array.from(
    new Set([...tableMap.values(), ...detectedSet]),
  ).sort();

  const parsed = parsePortfolioRows(
    settingsResult.rows,
    catResult.rows,
    projResult.rows,
    journalResult.rows,
  );

  const counts = {
    siteSettings: settingsResult.rows.length,
    heroImages: parsed.heroImages.length,
    categories: parsed.categories.length,
    projects: parsed.projects.length,
    journalEntries: parsed.journalEntries.length,
  };

  if (tablesPresent === 0) {
    console.warn(
      '[db] Connected to database, but 0 portfolio tables exist yet.',
      {
        source: isTursoCloudConfigured() ? 'turso' : 'sqlite',
        schemaTables,
      },
    );
  }

  return { parsed, tablesPresent, schemaTables, counts };
}

/**
 * Strictly read-only public portfolio loader.
 * Never performs DDL, PRAGMAs, writes, or demonstrative seeding on read requests.
 */
export async function getPublicPortfolio(): Promise<PublicPortfolioPayload> {
  if (!isPersistenceEnabled()) {
    throw new DatabaseNotConfiguredError();
  }

  const db = await ensureDbClient();
  const { parsed, tablesPresent, schemaTables, counts } =
    await readPortfolioFromDb(db);

  return {
    ...parsed,
    staticCodePurged: true,
    dataMeta: {
      source: isTursoCloudConfigured() ? 'turso' : 'sqlite',
      dbConnected: true,
      tursoConfigured: isTursoCloudConfigured(),
      tursoMeta: getTursoDiagnosticsMeta(),
      tablesPresent,
      schemaTables,
      counts,
      fetchedAt: new Date().toISOString(),
    },
  };
}

export async function updateSiteImageSetting(
  key: 'hero_image' | 'hero_images' | 'practice_image' | 'model_image',
  url: string,
): Promise<void> {
  await ensureTablesForWrite();
  const db = getDb();
  const nowIso = new Date().toISOString();
  await Promise.all([
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [key, url, nowIso],
    }),
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES (?, '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [`${key}_is_static`, nowIso],
    }),
  ]);
}

export async function updateHeroImagesSetting(urls: string[]): Promise<void> {
  const cleaned = urls.map((u) => normalizeAssetUrl(u)).filter(Boolean);
  await Promise.all([
    updateSiteImageSetting('hero_images', JSON.stringify(cleaned)),
    updateSiteImageSetting('hero_image', cleaned[0] || ''),
  ]);
}

export async function updateHeroImageSetting(url: string): Promise<void> {
  await updateHeroImagesSetting([url]);
}

export async function updateSiteContentSetting(content: SiteContent): Promise<void> {
  await ensureTablesForWrite();
  const db = getDb();
  const nowIso = new Date().toISOString();
  await Promise.all([
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES ('site_content', ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [JSON.stringify(content), nowIso],
    }),
    db.execute({
      sql: `INSERT INTO site_settings (key, value, updated_at)
            VALUES ('site_content_is_static', '0', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      args: [nowIso],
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
      staticCodePurged: true,
      categoriesStaticCount: 0,
      projectsStaticCount: 0,
      journalStaticCount: 0,
      siteSettingsStaticCount: 0,
      totalStaticRecords: 0,
    };
  }
  const db = await ensureDbClient();
  const tableMap = await listUserTables(db);

  const safeCountStatic = async (tableName: string): Promise<number> => {
    const res = await queryTableSafe(
      db,
      tableMap,
      tableName,
      (t) => `SELECT COUNT(*) AS count FROM ${t} WHERE is_static_seed = 1`,
      (t) => `SELECT 0 AS count FROM ${t} LIMIT 1`,
    ).catch(() => ({ exists: false, rows: [] as Array<Record<string, unknown>> }));
    return res.exists ? Number(res.rows[0]?.count ?? 0) : 0;
  };

  const [
    categoriesStaticCount,
    projectsStaticCount,
    journalStaticCount,
    settingsResult,
  ] = await Promise.all([
    safeCountStatic('portfolio_categories'),
    safeCountStatic('projects'),
    safeCountStatic('journal_entries'),
    queryTableSafe(
      db,
      tableMap,
      'site_settings',
      (t) =>
        `SELECT key, value FROM ${t} WHERE key IN (
          'hero_image_is_static',
          'hero_images_is_static',
          'practice_image_is_static',
          'model_image_is_static',
          'site_content_is_static'
        )`,
    ).catch(() => ({ exists: false, rows: [] as Array<Record<string, unknown>> })),
  ]);
  const settingsRes = { rows: settingsResult.rows };

  const map = new Map<string, string>();
  for (const r of settingsRes.rows) {
    const key = asStr(r.key);
    const val = asStr(r.value);
    if (key) map.set(key, val);
  }
  const siteSettingsStaticCount = [
    'hero_image_is_static',
    'hero_images_is_static',
    'practice_image_is_static',
    'model_image_is_static',
    'site_content_is_static',
  ].filter((k) => map.get(k) === '1').length;

  return {
    staticCodePurged: true,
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
 * Ensures schema tables exist and promotes all surviving DB records to DB-owned status
 * (is_static_seed = 0) without ever inserting demonstrative records.
 */
export async function synchronizeDatabaseContent(): Promise<DatabaseSyncResult> {
  await ensureTablesForWrite();
  const db = getDb();
  const nowIso = new Date().toISOString();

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
    restoredFromEmpty: {
      categories: 0,
      projects: 0,
      journal: 0,
      siteSettings: 0,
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
  await ensureTablesForWrite();
  const db = getDb();
  const nowIso = new Date().toISOString();

  // Delete legacy seed rows that still point exclusively to old local assets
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

  await Promise.all([
    db.execute('UPDATE portfolio_categories SET is_static_seed = 0 WHERE is_static_seed = 1'),
    db.execute('UPDATE projects SET is_static_seed = 0 WHERE is_static_seed = 1'),
    db.execute('UPDATE journal_entries SET is_static_seed = 0 WHERE is_static_seed = 1'),
  ]);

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
    const key = asStr(r.key);
    const val = asStr(r.value);
    if (key) flags.set(key, val);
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

  await db.execute({
    sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('static_code_purged', '1', ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [nowIso],
  });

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

export async function promoteSurvivingDatabaseRecords(): Promise<void> {
  await ensureTablesForWrite();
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

  await db.execute({
    sql: `INSERT INTO site_settings (key, value, updated_at) VALUES ('static_code_purged', '1', ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [nowIso],
  });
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
  await ensureTablesForWrite();
  const db = getDb();
  const nowIso = new Date().toISOString();

  const existingSettingsRes = await db.execute(
    `SELECT key, value FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image', 'model_image')`,
  );
  const existingSettings = new Map<string, string>();
  for (const r of existingSettingsRes.rows) {
    const key = asStr(r.key);
    const val = asStr(r.value);
    if (key) existingSettings.set(key, val);
  }

  const incomingHeroImages =
    payload.heroImages && payload.heroImages.length > 0
      ? payload.heroImages.map((u) => normalizeAssetUrl(u)).filter(Boolean)
      : normalizeAssetUrl(payload.heroImage)
        ? [normalizeAssetUrl(payload.heroImage)]
        : [];

  const existingHeroSlides = parseStringArray(existingSettings.get('hero_images'), true);
  const existingSingleHero = normalizeAssetUrl(existingSettings.get('hero_image') ?? '');
  const resolvedHeroImages =
    incomingHeroImages.length > 0
      ? incomingHeroImages
      : existingHeroSlides.length > 0
        ? existingHeroSlides
        : existingSingleHero
          ? [existingSingleHero]
          : [];

  const resolvedPracticeImage =
    normalizeAssetUrl(payload.practiceImage) ||
    normalizeAssetUrl(existingSettings.get('practice_image') ?? '');
  const resolvedModelImage =
    normalizeAssetUrl(payload.modelImage) ||
    normalizeAssetUrl(existingSettings.get('model_image') ?? '');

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
    entries.map(([src, dst]) => [src.trim(), normalizeAssetUrl(dst.trim())]),
  );
  const mapUrl = (raw: string): string => {
    const trimmed = raw.trim();
    return lookup.get(trimmed) ?? lookup.get(normalizeAssetUrl(trimmed)) ?? raw;
  };

  const db = await ensureDbClient();
  const tableMap = await listUserTables(db);
  const nowIso = new Date().toISOString();

  const [settingsRes, catsRes, projsRes, journalsRes] = await Promise.all([
    queryTableSafe(
      db,
      tableMap,
      'site_settings',
      (t) =>
        `SELECT key, value FROM ${t} WHERE key IN ('hero_image', 'hero_images', 'practice_image', 'model_image')`,
    ),
    queryTableSafe(db, tableMap, 'portfolio_categories', (t) => `SELECT id, image FROM ${t}`),
    queryTableSafe(db, tableMap, 'projects', (t) => `SELECT * FROM ${t}`),
    queryTableSafe(db, tableMap, 'journal_entries', (t) => `SELECT id, image, gallery_json FROM ${t}`),
  ]);

  const settings = new Map<string, string>();
  for (const r of settingsRes.rows) {
    const key = asStr(r.key);
    const val = asStr(r.value);
    if (key) settings.set(key, val);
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

  let heroSlides = parseStringArray(settings.get('hero_images'), false);
  const singleHero = asStr(settings.get('hero_image')).trim();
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

  const practiceImg = asStr(settings.get('practice_image')).trim();
  const mappedPractice = practiceImg ? mapUrl(practiceImg) : '';
  if (practiceImg && mappedPractice !== practiceImg) {
    statements.push(
      upsertSettingStmt('practice_image', mappedPractice),
      upsertSettingStmt('practice_image_is_static', '0'),
    );
    updatedSettings += 1;
  }

  const modelImg = asStr(settings.get('model_image')).trim();
  const mappedModel = modelImg ? mapUrl(modelImg) : '';
  if (modelImg && mappedModel !== modelImg) {
    statements.push(
      upsertSettingStmt('model_image', mappedModel),
      upsertSettingStmt('model_image_is_static', '0'),
    );
    updatedSettings += 1;
  }

  for (const row of catsRes.rows) {
    const id = asStr(row.id);
    const img = asStr(row.image);
    const nextImg = mapUrl(img);
    if (nextImg !== img) {
      statements.push({
        sql: 'UPDATE portfolio_categories SET image = ?, is_static_seed = 0 WHERE id = ?',
        args: [nextImg, id],
      });
      updatedCategories += 1;
    }
  }

  for (const row of projsRes.rows) {
    const id = asStr(row.id);
    const img = asStr(row.image);
    const nextImg = mapUrl(img);
    const hasDetailCol = Object.prototype.hasOwnProperty.call(row, 'detail_image');
    const detailImg = hasDetailCol ? asStr(row.detail_image) : '';
    const nextDetailImg = detailImg ? mapUrl(detailImg) : '';
    const gallery = parseStringArray(row.gallery_json, false);
    const nextGallery = gallery.map(mapUrl);
    const galleryChanged = nextGallery.some((u, i) => u !== gallery[i]);
    const hasClosingCol = Object.prototype.hasOwnProperty.call(
      row,
      'closing_images_json',
    );
    const closing = hasClosingCol
      ? parseStringArray(row.closing_images_json, false)
      : [];
    const nextClosing = closing.map(mapUrl);
    const closingChanged = nextClosing.some((u, i) => u !== closing[i]);

    if (
      nextImg !== img ||
      nextDetailImg !== detailImg ||
      galleryChanged ||
      closingChanged
    ) {
      if (hasDetailCol && hasClosingCol) {
        statements.push({
          sql: 'UPDATE projects SET image = ?, detail_image = ?, gallery_json = ?, closing_images_json = ?, is_static_seed = 0 WHERE id = ?',
          args: [
            nextImg,
            nextDetailImg,
            JSON.stringify(nextGallery),
            JSON.stringify(nextClosing),
            id,
          ],
        });
      } else if (hasDetailCol) {
        statements.push({
          sql: 'UPDATE projects SET image = ?, detail_image = ?, gallery_json = ?, is_static_seed = 0 WHERE id = ?',
          args: [nextImg, nextDetailImg, JSON.stringify(nextGallery), id],
        });
      } else {
        statements.push({
          sql: 'UPDATE projects SET image = ?, gallery_json = ?, is_static_seed = 0 WHERE id = ?',
          args: [nextImg, JSON.stringify(nextGallery), id],
        });
      }
      updatedProjects += 1;
    }
  }

  for (const row of journalsRes.rows) {
    const id = asStr(row.id);
    const img = asStr(row.image);
    const nextImg = mapUrl(img);
    const gallery = parseStringArray(row.gallery_json, false);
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
      normalizeAssetUrl(category.image),
      orientation,
      JSON.stringify(category.translations ?? {}),
      order,
    ],
  });
}

export async function categoryExists(id: string): Promise<boolean> {
  const db = await ensureDbClient();
  try {
    const res = await db.execute({
      sql: 'SELECT 1 FROM portfolio_categories WHERE id = ? LIMIT 1',
      args: [id],
    });
    return res.rows.length > 0;
  } catch (err) {
    if (isMissingTableError(err)) return false;
    throw err;
  }
}

export async function getCategoryImageUrls(id: string): Promise<string[]> {
  const db = await ensureDbClient();
  try {
    const res = await db.execute({
      sql: 'SELECT image FROM portfolio_categories WHERE id = ? LIMIT 1',
      args: [id],
    });
    if (res.rows.length === 0) return [];
    const img = normalizeAssetUrl(res.rows[0].image);
    return img ? [img] : [];
  } catch (err) {
    if (isMissingTableError(err)) return [];
    throw err;
  }
}

export async function getSiteImageUrls(): Promise<string[]> {
  const db = await ensureDbClient();
  try {
    const res = await db.execute(
      `SELECT key, value FROM site_settings WHERE key IN ('hero_image', 'hero_images', 'practice_image', 'model_image')`,
    );
    const urls = new Set<string>();
    for (const r of res.rows) {
      const key = asStr(r.key);
      const value = asStr(r.value).trim();
      if (!value) continue;
      if (key === 'hero_images') {
        for (const u of parseStringArray(value, true)) {
          urls.add(u);
        }
      } else {
        const normalized = normalizeAssetUrl(value);
        if (normalized) urls.add(normalized);
      }
    }
    return Array.from(urls);
  } catch (err) {
    if (isMissingTableError(err)) return [];
    throw err;
  }
}

export async function removeCategory(id: string): Promise<{
  deleted: boolean;
  reassignedCount: number;
  reassignedTo: string | null;
  reason?: 'LAST_CATEGORY';
}> {
  await ensureTablesForWrite();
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
    nextRes.rows.length > 0 ? asStr(nextRes.rows[0].id) : null;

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
  const db = await ensureDbClient();
  try {
    const res = await db.execute({
      sql: 'SELECT 1 FROM projects WHERE id = ? LIMIT 1',
      args: [id],
    });
    return res.rows.length > 0;
  } catch (err) {
    if (isMissingTableError(err)) return false;
    throw err;
  }
}

export async function getProjectImageUrls(id: string): Promise<string[]> {
  const db = await ensureDbClient();
  try {
    const res = await db.execute({
      sql: 'SELECT * FROM projects WHERE id = ? LIMIT 1',
      args: [id],
    });
    if (res.rows.length === 0) return [];
    const urls = new Set<string>();
    const cover = normalizeAssetUrl(res.rows[0].image);
    if (cover) urls.add(cover);
    const detail = normalizeAssetUrl(res.rows[0].detail_image);
    if (detail) urls.add(detail);
    for (const item of parseStringArray(res.rows[0].gallery_json, true)) {
      urls.add(item);
    }
    for (const item of parseStringArray(res.rows[0].closing_images_json, true)) {
      urls.add(item);
    }
    return Array.from(urls);
  } catch (err) {
    if (isMissingTableError(err)) return [];
    throw err;
  }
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
  const normalizedDetailImage = normalizeAssetUrl(project.detailImage ?? '');
  const detailOrientation = normalizedDetailImage
    ? project.detailImageOrientation === 'vertical'
      ? 'vertical'
      : 'horizontal'
    : '';
  const normalizedGallery = (project.gallery ?? [])
    .map((u) => normalizeAssetUrl(u))
    .filter(Boolean);
  const normalizedClosingImages = (project.closingImages ?? [])
    .map((u) => normalizeAssetUrl(u))
    .filter(Boolean)
    .slice(0, 2);

  await db.execute({
    sql: `INSERT INTO projects (
            id, floor, title, location, year, typology, portfolio_category,
            category_line, medium, context, lead, image, image_orientation,
            detail_image, detail_image_orientation, gallery_json, closing_images_json,
            steps_json, translations_json, featured, sort_order, is_static_seed
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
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
            detail_image = excluded.detail_image,
            detail_image_orientation = excluded.detail_image_orientation,
            gallery_json = excluded.gallery_json,
            closing_images_json = excluded.closing_images_json,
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
      normalizeAssetUrl(project.image),
      orientation,
      normalizedDetailImage,
      detailOrientation,
      JSON.stringify(normalizedGallery),
      JSON.stringify(normalizedClosingImages),
      JSON.stringify(project.steps),
      JSON.stringify(project.translations ?? {}),
      project.featured ? 1 : 0,
      order,
    ],
  });
}

export async function removeProject(id: string): Promise<boolean> {
  await ensureTablesForWrite();
  const db = getDb();
  const res = await db.execute({
    sql: 'DELETE FROM projects WHERE id = ?',
    args: [id],
  });
  return res.rowsAffected > 0;
}

export async function journalEntryExists(id: string): Promise<boolean> {
  const db = await ensureDbClient();
  try {
    const res = await db.execute({
      sql: 'SELECT 1 FROM journal_entries WHERE id = ? LIMIT 1',
      args: [id],
    });
    return res.rows.length > 0;
  } catch (err) {
    if (isMissingTableError(err)) return false;
    throw err;
  }
}

export async function getJournalImageUrls(id: string): Promise<string[]> {
  const db = await ensureDbClient();
  try {
    const res = await db.execute({
      sql: 'SELECT image, gallery_json FROM journal_entries WHERE id = ? LIMIT 1',
      args: [id],
    });
    if (res.rows.length === 0) return [];
    const urls = new Set<string>();
    const cover = normalizeAssetUrl(res.rows[0].image);
    if (cover) urls.add(cover);
    for (const item of parseStringArray(res.rows[0].gallery_json, true)) {
      urls.add(item);
    }
    return Array.from(urls);
  } catch (err) {
    if (isMissingTableError(err)) return [];
    throw err;
  }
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

  const normalizedGallery = (entry.gallery ?? [])
    .map((u) => normalizeAssetUrl(u))
    .filter(Boolean);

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
      normalizeAssetUrl(entry.image),
      JSON.stringify(normalizedGallery),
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
  await ensureTablesForWrite();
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
  try {
    const res = await db.execute(
      'SELECT * FROM enquiries ORDER BY created_at DESC',
    );
    return res.rows.map((r) => ({
      id: asStr(r.id),
      name: asStr(r.name),
      email: asStr(r.email),
      organisation: asStr(r.organisation),
      location: asStr(r.location),
      subject: asStr(r.subject),
      scope: asStr(r.scope),
      message: asStr(r.message),
      status: (asStr(r.status) || 'NEW') as EnquiryItem['status'],
      createdAt: asStr(r.created_at),
    }));
  } catch (err) {
    if (isMissingTableError(err)) return [];
    throw err;
  }
}

export async function updateEnquiryStatus(
  id: string,
  status: EnquiryItem['status'],
): Promise<boolean> {
  await ensureTablesForWrite();
  const db = getDb();
  const res = await db.execute({
    sql: 'UPDATE enquiries SET status = ? WHERE id = ?',
    args: [status, id],
  });
  return res.rowsAffected > 0;
}

export async function removeEnquiry(id: string): Promise<boolean> {
  await ensureTablesForWrite();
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
  try {
    const res = await db.execute(
      'SELECT password_hash FROM admin_credentials WHERE id = 1',
    );
    if (res.rows.length === 0) return null;
    const hash = asStr(res.rows[0].password_hash);
    return hash || null;
  } catch (err) {
    if (isMissingTableError(err)) return null;
    throw err;
  }
}

export async function claimInitialAdminHash(hash: string): Promise<boolean> {
  await ensureTablesForWrite();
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
  const db = await ensureDbClient();
  try {
    const res = await db.execute({
      sql: 'SELECT attempts, reset_at FROM login_attempts WHERE ip_hash = ?',
      args: [ipHash],
    });
    if (res.rows.length === 0) return null;
    return {
      attempts: Number(res.rows[0].attempts ?? 0),
      resetAt: Number(res.rows[0].reset_at ?? 0),
    };
  } catch (err) {
    if (isMissingTableError(err)) return null;
    throw err;
  }
}

export async function saveDbLoginAttempt(
  ipHash: string,
  attempts: number,
  resetAt: number,
): Promise<void> {
  if (!isPersistenceEnabled()) return;
  await ensureTablesForWrite();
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
  const db = await ensureDbClient();
  try {
    await db.execute({
      sql: 'DELETE FROM login_attempts WHERE ip_hash = ?',
      args: [ipHash],
    });
  } catch (err) {
    if (isMissingTableError(err)) return;
    throw err;
  }
}
