import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  createAdminToken,
  getAdminAuthState,
  hashPassword,
  isEnvPasscodeConfigured,
  recordFailedLoginAttempt,
  requireAdmin,
  verifyEnvPasscode,
  verifyPasswordHash,
  verifySameOrigin,
} from './server/auth.ts';
import {
  buildMigratedSlug,
  createSignedCloudinaryUpload,
  deleteCloudinaryAssets,
  isCloudinaryConfigured,
  isTrustedCloudinaryUrl,
  uploadBufferToCloudinary,
} from './server/cloudinary.ts';
import {
  categoryExists,
  claimInitialAdminHash,
  DatabaseNotConfiguredError,
  getAdminCredentialHash,
  getCategoryImageUrls,
  getDatabaseHealthDiagnostics,
  getJournalImageUrls,
  getProjectImageUrls,
  getPublicPortfolio,
  getSiteImageUrls,
  getStaticSeedSummary,
  initDatabase,
  insertEnquiry,
  inspectDatabaseTables,
  isPersistenceEnabled,
  isServerlessOrProd,
  isTursoCloudConfigured,
  journalEntryExists,
  listEnquiries,
  projectExists,
  promoteSurvivingDatabaseRecords,
  purgeStaticCodeAndSync,
  removeCategory,
  removeEnquiry,
  removeJournalEntry,
  removeProject,
  replaceAssetUrlsInDatabase,
  sanitizeDbErrorMessage,
  saveCategory,
  saveJournalEntry,
  saveProject,
  syncAllToDatabase,
  synchronizeDatabaseContent,
  updateEnquiryStatus,
  updateHeroImagesSetting,
  updateSiteContentSetting,
  updateSiteImageSetting,
  wipeDatabaseAndDropTables,
} from './server/db.ts';
import {
  cleanEnvValue,
  getTursoDiagnosticsMeta,
  normalizeAssetUrl,
} from './server/env.ts';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  injectHtmlSeoMeta,
  resolveBaseUrl,
} from './server/seo.ts';
import {
  ALLOWED_ENQUIRY_STATUSES,
  ALLOWED_JOURNAL_CATEGORIES,
  ALLOWED_TYPOLOGIES,
  cleanString,
  isBuiltInAssetPath,
  isSafeAssetUrl,
  isValidEmail,
  normalizeAdminPath,
  normalizeCategoryId,
  sanitizeCategoryTranslations,
  sanitizeJournalTranslations,
  sanitizeProjectTranslations,
  sanitizeSiteContent,
  slugifyLower,
} from './server/validators.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APP_VERSION = cleanEnvValue(process.env.npm_package_version) || '1.0.0';
const isProd = cleanEnvValue(process.env.NODE_ENV) === 'production';
const isVercel = Boolean(cleanEnvValue(process.env.VERCEL));
const ADMIN_PATH = normalizeAdminPath(
  cleanEnvValue(process.env.ADMIN_PATH) || cleanEnvValue(process.env.VITE_ADMIN_PATH),
);

function isAdminPathRequest(reqPath: string): boolean {
  const normalized = reqPath.replace(/\/+$/, '') || '/';
  return normalized === ADMIN_PATH || normalized.startsWith(`${ADMIN_PATH}/`);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Baseline security headers for Express responses
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Referrer-Policy',
    req.path.startsWith('/api/admin')
      ? 'no-referrer'
      : 'strict-origin-when-cross-origin',
  );
  next();
});

// Never cache API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  next();
});

// Strict no-store, noindex, and same-origin guard on all admin API routes
app.use('/api/admin', (req, res, next) => {
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, private',
  );
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  if (
    req.method !== 'GET' &&
    req.method !== 'HEAD' &&
    req.method !== 'OPTIONS'
  ) {
    verifySameOrigin(req, res, next);
    return;
  }
  next();
});

// Block legacy predictable /admin route completely
app.all(['/admin', '/admin/*'], (_req, res) => {
  res.status(404).type('text/plain').send('Not found');
});

app.use(express.json({ limit: '1mb' }));

function handleRouteError(
  res: Response,
  err: unknown,
  fallbackMessage: string,
): void {
  if (err instanceof DatabaseNotConfiguredError) {
    res.status(503).json({
      error: err.message,
      code: 'DB_NOT_CONFIGURED',
      tursoMeta: getTursoDiagnosticsMeta(),
    });
    return;
  }
  console.error(`[api] ${fallbackMessage}`, err);
  res.status(500).json({
    error: fallbackMessage,
    details: sanitizeDbErrorMessage(err),
  });
}

function ensureDatabaseAvailable(res: Response): boolean {
  if (!isPersistenceEnabled()) {
    const tursoMeta = getTursoDiagnosticsMeta();
    res.status(503).json({
      error:
        tursoMeta.rejectionReason ||
        'Turso database is not configured in server environment variables.',
      code: 'DB_NOT_CONFIGURED',
      tursoMeta,
    });
    return false;
  }
  return true;
}

// --- Health Check ---

app.get('/api/health', async (_req, res) => {
  try {
    const [authState, dbDiag] = await Promise.all([
      getAdminAuthState(),
      getDatabaseHealthDiagnostics(),
    ]);
    res.json({
      ok: dbDiag.dbStatus === 'ok',
      version: APP_VERSION,
      environment:
        cleanEnvValue(process.env.VERCEL_ENV) ||
        cleanEnvValue(process.env.NODE_ENV) ||
        'development',
      turso: isTursoCloudConfigured() ? 'configured' : 'missing',
      tursoMeta: dbDiag.tursoMeta,
      dbStatus: dbDiag.dbStatus,
      ...(dbDiag.dbError ? { dbError: dbDiag.dbError } : {}),
      tablesPresent: dbDiag.tablesPresent,
      schemaTables: dbDiag.schemaTables,
      counts: dbDiag.counts,
      cloudinary: isCloudinaryConfigured() ? 'configured' : 'missing',
      adminAuth: authState.adminEnabled ? 'configured' : 'missing',
    });
  } catch (err) {
    console.error('[api/health] Health check failed:', err);
    res.status(500).json({
      ok: false,
      error: 'Health check failed.',
      details: sanitizeDbErrorMessage(err),
    });
  }
});

// --- Public API Routes ---

app.get('/api/portfolio', async (_req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const data = await getPublicPortfolio();
    res.json(data);
  } catch (err) {
    console.error('[api/portfolio] Failed to load portfolio from database:', err);
    if (err instanceof DatabaseNotConfiguredError) {
      res.status(503).json({
        error: err.message,
        code: 'DB_NOT_CONFIGURED',
        tursoMeta: getTursoDiagnosticsMeta(),
      });
      return;
    }
    res.status(503).json({
      error: `Unable to load portfolio from database (${sanitizeDbErrorMessage(err)}).`,
      code: 'DB_QUERY_FAILED',
      tursoMeta: getTursoDiagnosticsMeta(),
    });
  }
});

app.post('/api/enquiries', async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;

  try {
    const name = cleanString(req.body?.name, 120);
    const email = cleanString(req.body?.email, 254);
    const organisation = cleanString(req.body?.organisation, 160);
    const location = cleanString(req.body?.location, 120);
    const subject = cleanString(req.body?.subject, 120) || 'General Enquiry';
    const scope = cleanString(req.body?.scope, 120);
    const message = cleanString(req.body?.message, 4000, true);

    if (!name || !isValidEmail(email) || !message) {
      res.status(400).json({
        error: 'Please provide your name, a valid email address, and a message.',
      });
      return;
    }

    const record = await insertEnquiry({
      name,
      email,
      organisation,
      location,
      subject,
      scope,
      message,
    });

    res.status(201).json({ ok: true, id: record.id });
  } catch (err) {
    handleRouteError(res, err, 'Unable to submit enquiry.');
  }
});

// --- Admin Auth Routes ---

app.get('/api/admin/auth/status', async (_req, res) => {
  try {
    const authState = await getAdminAuthState();
    res.json({
      adminEnabled: authState.adminEnabled,
      disabledReason: authState.disabledReason,
      needsSetup: authState.needsSetup,
    });
  } catch {
    res.status(500).json({ error: 'Unable to inspect admin status.' });
  }
});

app.post('/api/admin/auth/setup', async (req, res) => {
  try {
    const rate = await checkLoginRateLimit(req);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        error: 'Too many requests. Please wait before trying again.',
      });
      return;
    }

    if (isServerlessOrProd() || isEnvPasscodeConfigured()) {
      await recordFailedLoginAttempt(req);
      res.status(403).json({
        error: 'Initial admin setup is disabled in this environment.',
      });
      return;
    }

    if (!ensureDatabaseAvailable(res)) return;

    const existingHash = await getAdminCredentialHash();
    if (existingHash !== null) {
      res.status(409).json({
        error: 'Admin password has already been initialized.',
      });
      return;
    }

    const password =
      typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Password must be between 8 and 128 characters.',
      });
      return;
    }

    const hash = hashPassword(password);
    const claimed = await claimInitialAdminHash(hash);
    if (!claimed) {
      res.status(409).json({
        error: 'Admin password has already been initialized.',
      });
      return;
    }

    await clearLoginRateLimit(req);
    const token = await createAdminToken();
    res.status(201).json({ token });
  } catch (err) {
    handleRouteError(res, err, 'Unable to initialize admin credentials.');
  }
});

app.post('/api/admin/auth/login', async (req, res) => {
  try {
    const authState = await getAdminAuthState();
    if (!authState.adminEnabled) {
      res.status(503).json({
        error:
          authState.disabledReason ||
          'Admin login is disabled in this environment.',
      });
      return;
    }

    const rate = await checkLoginRateLimit(req);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        error: 'Too many failed login attempts. Please wait before trying again.',
      });
      return;
    }

    const password =
      typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    let valid = false;
    if (password.length <= 256) {
      if (isEnvPasscodeConfigured()) {
        valid = verifyEnvPasscode(password);
      } else if (isPersistenceEnabled()) {
        const storedHash = await getAdminCredentialHash();
        valid = Boolean(storedHash && verifyPasswordHash(password, storedHash));
      }
    }

    if (!valid) {
      await recordFailedLoginAttempt(req);
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    await clearLoginRateLimit(req);
    const token = await createAdminToken();
    res.json({ token });
  } catch (err) {
    handleRouteError(res, err, 'Unable to sign in.');
  }
});

// --- Protected Admin Routes ---

function collectPortfolioImageUrls(
  portfolio: Awaited<ReturnType<typeof getPublicPortfolio>>,
): string[] {
  const urls = new Set<string>();
  for (const h of portfolio.heroImages) {
    if (h) urls.add(h);
  }
  if (portfolio.heroImage) urls.add(portfolio.heroImage);
  if (portfolio.practiceImage) urls.add(portfolio.practiceImage);
  for (const cat of portfolio.categories) {
    if (cat.image) urls.add(cat.image);
  }
  for (const proj of portfolio.projects) {
    if (proj.image) urls.add(proj.image);
    for (const g of proj.gallery) {
      if (g) urls.add(g);
    }
  }
  for (const entry of portfolio.journalEntries) {
    if (entry.image) urls.add(entry.image);
    for (const g of entry.gallery ?? []) {
      if (g) urls.add(g);
    }
  }
  return Array.from(urls);
}

/**
 * Deletes Cloudinary images that were replaced or removed, ONLY if they are no longer
 * referenced anywhere else in the database.
 */
async function cleanupOrphanedCloudinaryUrls(candidateUrls: string[]): Promise<{
  deleted: number;
  failed: number;
}> {
  if (!isCloudinaryConfigured() || candidateUrls.length === 0) {
    return { deleted: 0, failed: 0 };
  }

  const uniqueCandidates = Array.from(
    new Set(
      candidateUrls
        .map((u) => u.trim())
        .filter((u) => isTrustedCloudinaryUrl(u)),
    ),
  );
  if (uniqueCandidates.length === 0) {
    return { deleted: 0, failed: 0 };
  }

  let stillInUse = new Set<string>();
  try {
    const activePortfolio = await getPublicPortfolio();
    stillInUse = new Set(collectPortfolioImageUrls(activePortfolio));
    if (activePortfolio.modelImage) {
      stillInUse.add(activePortfolio.modelImage);
    }
  } catch {
    // If we cannot verify live references safely, abort deletion rather than risking live images
    return { deleted: 0, failed: 0 };
  }

  const trulyOrphaned = uniqueCandidates.filter((u) => !stillInUse.has(u));
  if (trulyOrphaned.length === 0) {
    return { deleted: 0, failed: 0 };
  }

  const result = await deleteCloudinaryAssets(trulyOrphaned);
  return { deleted: result.deleted, failed: result.failed };
}

function computeCloudSyncStats(
  portfolio: Awaited<ReturnType<typeof getPublicPortfolio>>,
) {
  const allUrls = collectPortfolioImageUrls(portfolio);
  const cloudinaryConfigured = isCloudinaryConfigured();
  const persistenceActive = isPersistenceEnabled();
  const cloudinaryImages = cloudinaryConfigured
    ? allUrls.filter((u) => isTrustedCloudinaryUrl(u)).length
    : 0;
  const totalImages = allUrls.length;
  const remainingLocalAssets = totalImages - cloudinaryImages;
  const syncedPercent =
    totalImages === 0
      ? 100
      : Math.round((cloudinaryImages / totalImages) * 100);

  return {
    totalImages,
    cloudinaryImages,
    remainingLocalAssets,
    syncedPercent,
    readyToMigrate: persistenceActive && cloudinaryConfigured,
    fullySynchronized:
      persistenceActive && cloudinaryConfigured && remainingLocalAssets === 0,
  };
}

function resolveSelfOrigin(req: Request): string {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto =
    typeof forwardedProto === 'string' && forwardedProto === 'https'
      ? 'https'
      : req.protocol === 'https'
        ? 'https'
        : 'http';

  const rawHost =
    (typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host']
      : req.headers.host) || '';

  if (/^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)) {
    return `${proto}://${rawHost}`;
  }
  return resolveBaseUrl(req);
}

async function loadBuiltInAssetBuffer(
  assetPath: string,
  selfOrigin: string,
): Promise<Buffer> {
  if (!isBuiltInAssetPath(assetPath)) {
    throw new Error(`Unsupported local asset path: ${assetPath}`);
  }

  const candidateRoots: Array<{ prefix: string; baseDir: string }> = [
    { prefix: '/assets/', baseDir: path.resolve(process.cwd(), 'public', 'assets') },
    { prefix: '/assets/', baseDir: path.resolve(process.cwd(), 'dist', 'assets') },
  ];

  for (const { prefix, baseDir } of candidateRoots) {
    if (!assetPath.startsWith(prefix)) continue;
    const rel = assetPath.slice(prefix.length);
    const resolved = path.resolve(baseDir, rel);
    if (!resolved.startsWith(baseDir + path.sep)) continue;
    try {
      return await fs.readFile(resolved);
    } catch {
      // Try next filesystem candidate or CDN fallback below
    }
  }

  // On Vercel serverless, static files are served by CDN on the deployment host
  const fetchRes = await fetch(`${selfOrigin}${assetPath}`);
  if (!fetchRes.ok) {
    throw new Error(`Failed to fetch built-in asset: ${assetPath}`);
  }
  const contentType = fetchRes.headers.get('content-type') || '';
  if (!contentType.startsWith('image/')) {
    throw new Error(`Unexpected asset content type for: ${assetPath}`);
  }
  const arr = await fetchRes.arrayBuffer();
  if (arr.byteLength > 10 * 1024 * 1024) {
    throw new Error(`Asset exceeds max migration size: ${assetPath}`);
  }
  return Buffer.from(arr);
}

async function loadMigratableAssetBuffer(
  assetUrl: string,
  selfOrigin: string,
): Promise<Buffer> {
  if (isBuiltInAssetPath(assetUrl)) {
    return loadBuiltInAssetBuffer(assetUrl, selfOrigin);
  }
  if (assetUrl.startsWith('https://') && isSafeAssetUrl(assetUrl)) {
    const fetchRes = await fetch(assetUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    if (!fetchRes.ok) {
      throw new Error(`Failed to fetch external asset (${fetchRes.status}): ${assetUrl}`);
    }
    const contentType = (fetchRes.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('image/')) {
      throw new Error(`URL is not an image (${contentType || 'unknown'}): ${assetUrl}`);
    }
    const arr = await fetchRes.arrayBuffer();
    if (arr.byteLength > 10 * 1024 * 1024) {
      throw new Error(`External asset exceeds 10MB max size: ${assetUrl}`);
    }
    return Buffer.from(arr);
  }
  throw new Error(`Unsupported asset URL for migration: ${assetUrl}`);
}

function buildVerifyPayload(
  inspection: Awaited<ReturnType<typeof inspectDatabaseTables>>,
) {
  const { portfolio } = inspection;
  const sync = computeCloudSyncStats(portfolio);
  const cloudinaryConfigured = isCloudinaryConfigured();
  const tursoCloud = isTursoCloudConfigured();
  const persistenceEnabled = isPersistenceEnabled();

  const status: 'SYNCHRONIZED' | 'PARTIAL_MEDIA' | 'EMPTY_OR_DROPPED' =
    !inspection.allContentTablesExist || !inspection.hasContent
      ? 'EMPTY_OR_DROPPED'
      : cloudinaryConfigured && sync.remainingLocalAssets > 0
        ? 'PARTIAL_MEDIA'
        : 'SYNCHRONIZED';

  return {
    ok: true,
    status,
    checkedAt: inspection.checkedAt,
    tursoCloud,
    persistenceEnabled,
    cloudinaryConfigured,
    allContentTablesExist: inspection.allContentTablesExist,
    hasContent: inspection.hasContent,
    tables: inspection.tables,
    summary: {
      heroSlides: portfolio.heroImages.length,
      hasPracticeImage: Boolean(portfolio.practiceImage),
      hasSiteContent: Boolean(portfolio.siteContent.heroWordmark?.trim()),
      categories: portfolio.categories.length,
      projects: portfolio.projects.length,
      journal: portfolio.journalEntries.length,
      enquiries: inspection.enquiriesCount,
    },
    sync,
  };
}

app.get('/api/admin/status', requireAdmin, async (_req, res) => {
  try {
    if (isPersistenceEnabled()) {
      await getPublicPortfolio();
    }
    const [inspection, staticSeedSummary] = await Promise.all([
      inspectDatabaseTables(),
      getStaticSeedSummary(),
    ]);
    const { portfolio } = inspection;
    const hasEnquiriesTable =
      inspection.tables.find((t) => t.name === 'enquiries')?.exists ?? false;
    const enquiries =
      isPersistenceEnabled() && hasEnquiriesTable ? await listEnquiries() : [];
    const siteImagesCount =
      portfolio.heroImages.filter(Boolean).length +
      (portfolio.practiceImage ? 1 : 0);

    res.json({
      tursoCloud: isTursoCloudConfigured(),
      persistenceEnabled: isPersistenceEnabled(),
      cloudinaryConfigured: isCloudinaryConfigured(),
      staticCodePurged: portfolio.staticCodePurged,
      staticSeedSummary,
      sync: computeCloudSyncStats(portfolio),
      counts: {
        siteImages: siteImagesCount,
        categories: portfolio.categories.length,
        projects: portfolio.projects.length,
        journal: portfolio.journalEntries.length,
        enquiriesNew: enquiries.filter((e) => e.status === 'NEW').length,
        enquiriesTotal: enquiries.length,
      },
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to load admin status.');
  }
});

// Button 1: Read-only verification of all database tables & storage sync state
app.post('/api/admin/database/verify', requireAdmin, async (_req, res) => {
  try {
    const inspection = await inspectDatabaseTables();
    res.json(buildVerifyPayload(inspection));
  } catch (err) {
    handleRouteError(res, err, 'Unable to verify database tables and storage.');
  }
});

// Button 2: Delete all content and drop database tables cleanly
app.post('/api/admin/database/wipe', requireAdmin, async (_req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const inspection = await wipeDatabaseAndDropTables({
      dropAuthCredentials: isEnvPasscodeConfigured(),
    });
    res.json({
      ok: true,
      verification: buildVerifyPayload(inspection),
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete database content and tables.');
  }
});

// Synchronize, persist, and promote all studio content into Database (100% DB-only mode)
app.post('/api/admin/sync-database', requireAdmin, async (_req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const result = await synchronizeDatabaseContent();
    const [inspection, staticSeedSummary, enquiries] = await Promise.all([
      inspectDatabaseTables(),
      getStaticSeedSummary(),
      listEnquiries(),
    ]);
    const { portfolio } = inspection;
    const siteImagesCount =
      portfolio.heroImages.filter(Boolean).length +
      (portfolio.practiceImage ? 1 : 0);

    const syncedCount =
      result.synced.categories +
      result.synced.projects +
      result.synced.journal +
      result.synced.siteSettings;
    const restoredCount =
      result.restoredFromEmpty.categories +
      result.restoredFromEmpty.projects +
      result.restoredFromEmpty.journal +
      result.restoredFromEmpty.siteSettings;

    res.json({
      ok: true,
      ...result,
      syncedCount,
      restoredCount,
      staticSeedSummary,
      sync: computeCloudSyncStats(portfolio),
      verification: buildVerifyPayload(inspection),
      counts: {
        siteImages: siteImagesCount,
        categories: portfolio.categories.length,
        projects: portfolio.projects.length,
        journal: portfolio.journalEntries.length,
        enquiriesNew: enquiries.filter((e) => e.status === 'NEW').length,
        enquiriesTotal: enquiries.length,
      },
      portfolio,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to synchronize database.');
  }
});

// Explicit cleanup action: purge untouched demonstrative seed records from DB while preserving live/Cloudinary data
app.post('/api/admin/purge-static', requireAdmin, async (_req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const result = await purgeStaticCodeAndSync({
      preserveSiteContentIfLiveData: true,
    });
    const [inspection, staticSeedSummary, enquiries] = await Promise.all([
      inspectDatabaseTables(),
      getStaticSeedSummary(),
      listEnquiries(),
    ]);
    const { portfolio } = inspection;
    const siteImagesCount =
      portfolio.heroImages.filter(Boolean).length +
      (portfolio.practiceImage ? 1 : 0);

    const purgedCount =
      result.purged.categories +
      result.purged.projects +
      result.purged.journal +
      result.purged.siteSettings;

    res.json({
      ok: true,
      ...result,
      purgedCount,
      categoriesDeleted: result.purged.categories,
      projectsDeleted: result.purged.projects,
      journalDeleted: result.purged.journal,
      settingsCleared: result.purged.siteSettings,
      categoriesRemaining: result.remaining.categories,
      projectsRemaining: result.remaining.projects,
      journalRemaining: result.remaining.journal,
      staticSeedSummary,
      sync: computeCloudSyncStats(portfolio),
      verification: buildVerifyPayload(inspection),
      counts: {
        siteImages: siteImagesCount,
        categories: portfolio.categories.length,
        projects: portfolio.projects.length,
        journal: portfolio.journalEntries.length,
        enquiriesNew: enquiries.filter((e) => e.status === 'NEW').length,
        enquiriesTotal: enquiries.length,
      },
      portfolio,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to clear untouched static records.');
  }
});

async function migrateCurrentPortfolioToCloudinary(req: Request): Promise<{
  imagesUploaded: number;
  failed: Array<{ url: string; reason: string }>;
  verified: Awaited<ReturnType<typeof getPublicPortfolio>>;
  sync: ReturnType<typeof computeCloudSyncStats>;
}> {
  await initDatabase();
  const current = await getPublicPortfolio();
  const selfOrigin = resolveSelfOrigin(req);
  const allUrls = new Set(collectPortfolioImageUrls(current));
  if (current.modelImage) {
    allUrls.add(current.modelImage);
  }

  const pendingUrls: string[] = [];
  for (const url of allUrls) {
    if (isTrustedCloudinaryUrl(url)) continue;
    if (isBuiltInAssetPath(url) || isSafeAssetUrl(url)) {
      pendingUrls.push(url);
    }
  }

  let imagesUploaded = 0;
  const failed: Array<{ url: string; reason: string }> = [];
  const BATCH_SIZE = 3;

  for (let i = 0; i < pendingUrls.length; i += BATCH_SIZE) {
    const batch = pendingUrls.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(async (assetUrl) => {
        const buffer = await loadMigratableAssetBuffer(assetUrl, selfOrigin);
        const secureUrl = await uploadBufferToCloudinary(
          buffer,
          buildMigratedSlug(assetUrl),
        );
        return { assetUrl, secureUrl };
      }),
    );

    const batchUrlMap: Record<string, string> = {};
    for (let j = 0; j < results.length; j += 1) {
      const resItem = results[j];
      if (resItem.status === 'fulfilled') {
        batchUrlMap[resItem.value.assetUrl] = resItem.value.secureUrl;
        imagesUploaded += 1;
      } else {
        failed.push({
          url: batch[j],
          reason:
            resItem.reason instanceof Error
              ? resItem.reason.message
              : 'Upload failed',
        });
      }
    }

    if (Object.keys(batchUrlMap).length > 0) {
      await replaceAssetUrlsInDatabase(batchUrlMap);
    }
  }

  const verified = await getPublicPortfolio();
  const sync = computeCloudSyncStats(verified);
  return { imagesUploaded, failed, verified, sync };
}

// Entry protocol action: delete untouched demonstrative records, then migrate & lock everything remaining in DB
app.post('/api/admin/purge-and-migrate', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const purgeResult = await purgeStaticCodeAndSync({
      preserveSiteContentIfLiveData: true,
    });

    let imagesUploaded = 0;
    let cloudinaryMigrated = false;

    if (isPersistenceEnabled() && isCloudinaryConfigured()) {
      const migrated = await migrateCurrentPortfolioToCloudinary(req);
      imagesUploaded = migrated.imagesUploaded;
      cloudinaryMigrated = migrated.failed.length === 0;
    } else {
      await promoteSurvivingDatabaseRecords();
    }

    const [inspection, staticSeedSummary, enquiries] = await Promise.all([
      inspectDatabaseTables(),
      getStaticSeedSummary(),
      listEnquiries(),
    ]);
    const { portfolio } = inspection;
    const siteImagesCount =
      portfolio.heroImages.filter(Boolean).length +
      (portfolio.practiceImage ? 1 : 0);

    const purgedCount =
      purgeResult.purged.categories +
      purgeResult.purged.projects +
      purgeResult.purged.journal +
      purgeResult.purged.siteSettings;

    res.json({
      ok: true,
      purgedCount,
      imagesUploaded,
      cloudinaryMigrated,
      categoriesDeleted: purgeResult.purged.categories,
      projectsDeleted: purgeResult.purged.projects,
      journalDeleted: purgeResult.purged.journal,
      settingsCleared: purgeResult.purged.siteSettings,
      categoriesRemaining: portfolio.categories.length,
      projectsRemaining: portfolio.projects.length,
      journalRemaining: portfolio.journalEntries.length,
      staticSeedSummary,
      sync: computeCloudSyncStats(portfolio),
      verification: buildVerifyPayload(inspection),
      counts: {
        siteImages: siteImagesCount,
        categories: portfolio.categories.length,
        projects: portfolio.projects.length,
        journal: portfolio.journalEntries.length,
        enquiriesNew: enquiries.filter((e) => e.status === 'NEW').length,
        enquiriesTotal: enquiries.length,
      },
      portfolio,
    });
  } catch (err) {
    handleRouteError(
      res,
      err,
      'Unable to clear demonstrative data and migrate database.',
    );
  }
});

// Step 1 of Incremental Cloud Migration: return exact list of non-CDN assets currently stored in DB
app.post('/api/admin/migrate/plan', requireAdmin, async (_req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  if (!isCloudinaryConfigured()) {
    res.status(503).json({
      error: 'Cloudinary is not configured in server environment variables.',
    });
    return;
  }

  try {
    await initDatabase();
    const portfolio = await getPublicPortfolio();
    const allUrls = new Set(collectPortfolioImageUrls(portfolio));
    if (portfolio.modelImage) {
      allUrls.add(portfolio.modelImage);
    }

    const pendingAssets: Array<{
      url: string;
      kind: 'builtin' | 'external';
      slug: string;
    }> = [];

    for (const url of allUrls) {
      if (isTrustedCloudinaryUrl(url)) continue;
      if (isBuiltInAssetPath(url)) {
        pendingAssets.push({
          url,
          kind: 'builtin',
          slug: buildMigratedSlug(url),
        });
      } else if (isSafeAssetUrl(url)) {
        pendingAssets.push({
          url,
          kind: 'external',
          slug: buildMigratedSlug(url),
        });
      }
    }

    const sync = computeCloudSyncStats(portfolio);
    res.json({
      ok: true,
      pendingAssets,
      sync,
      totalImages: sync.totalImages,
      cloudinaryImages: sync.cloudinaryImages,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to inspect database assets for migration.');
  }
});

// Step 2a of Incremental Cloud Migration: commit direct browser-to-Cloudinary uploaded URL mappings in 1 atomic DB batch
app.post('/api/admin/migrate/commit', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  if (!isCloudinaryConfigured()) {
    res.status(503).json({ error: 'Cloudinary is not configured.' });
    return;
  }

  try {
    const rawMap = req.body?.urlMap;
    if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) {
      res.status(400).json({ error: 'urlMap object is required.' });
      return;
    }

    const entries = Object.entries(rawMap as Record<string, unknown>).slice(0, 30);
    if (entries.length === 0) {
      res.status(400).json({ error: 'No URL mappings provided.' });
      return;
    }

    const validatedMap: Record<string, string> = {};
    for (const [srcRaw, dstRaw] of entries) {
      const src = cleanString(srcRaw, 1200);
      const dst = normalizeAssetUrl(cleanString(dstRaw, 1200));
      if (!src || !isTrustedCloudinaryUrl(dst)) {
        res.status(400).json({
          error: 'All migrated target URLs must point to your verified Cloudinary cloud.',
        });
        return;
      }
      validatedMap[src] = dst;
    }

    const updated = await replaceAssetUrlsInDatabase(validatedMap);
    let portfolio = await getPublicPortfolio();
    let sync = computeCloudSyncStats(portfolio);
    if (sync.remainingLocalAssets === 0) {
      await promoteSurvivingDatabaseRecords();
      portfolio = await getPublicPortfolio();
      sync = computeCloudSyncStats(portfolio);
    }

    res.json({
      ok: true,
      committed: Object.keys(validatedMap).length,
      updated,
      sync,
      counts: {
        siteImages:
          portfolio.heroImages.filter(Boolean).length +
          (portfolio.practiceImage ? 1 : 0),
        categories: portfolio.categories.length,
        projects: portfolio.projects.length,
        journal: portfolio.journalEntries.length,
      },
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to save migrated asset URLs to database.');
  }
});

// Step 2b of Incremental Cloud Migration: small server-side batch fallback (max 3 URLs per call, never times out)
app.post('/api/admin/migrate/batch', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  if (!isCloudinaryConfigured()) {
    res.status(503).json({ error: 'Cloudinary is not configured.' });
    return;
  }

  try {
    const rawUrls = Array.isArray(req.body?.urls) ? (req.body.urls as unknown[]) : [];
    const urls = Array.from(
      new Set(
        rawUrls
          .map((u) => cleanString(u, 1200))
          .filter(
            (u) =>
              Boolean(u) &&
              !isTrustedCloudinaryUrl(u) &&
              (isBuiltInAssetPath(u) || isSafeAssetUrl(u)),
          ),
      ),
    ).slice(0, 3);

    if (urls.length === 0) {
      res.status(400).json({ error: 'No valid pending asset URLs provided.' });
      return;
    }

    const selfOrigin = resolveSelfOrigin(req);
    const results = await Promise.allSettled(
      urls.map(async (assetUrl) => {
        const buffer = await loadMigratableAssetBuffer(assetUrl, selfOrigin);
        const secureUrl = await uploadBufferToCloudinary(
          buffer,
          buildMigratedSlug(assetUrl),
        );
        return { assetUrl, secureUrl };
      }),
    );

    const urlMap: Record<string, string> = {};
    const failed: Array<{ url: string; reason: string }> = [];
    for (let i = 0; i < results.length; i += 1) {
      const r = results[i];
      if (r.status === 'fulfilled') {
        urlMap[r.value.assetUrl] = r.value.secureUrl;
      } else {
        failed.push({
          url: urls[i],
          reason: r.reason instanceof Error ? r.reason.message : 'Upload failed',
        });
      }
    }

    const commitToDb = req.body?.commitToDb !== false;
    const uploadedCount = Object.keys(urlMap).length;
    if (commitToDb && uploadedCount > 0) {
      await replaceAssetUrlsInDatabase(urlMap);
    }

    if (!commitToDb) {
      res.json({
        ok: true,
        imagesUploaded: uploadedCount,
        failed,
        urlMap,
      });
      return;
    }

    const portfolio = await getPublicPortfolio();
    const sync = computeCloudSyncStats(portfolio);

    res.json({
      ok: true,
      imagesUploaded: uploadedCount,
      failed,
      urlMap,
      sync,
      counts: {
        siteImages:
          portfolio.heroImages.filter(Boolean).length +
          (portfolio.practiceImage ? 1 : 0),
        categories: portfolio.categories.length,
        projects: portfolio.projects.length,
        journal: portfolio.journalEntries.length,
      },
    });
  } catch (err) {
    handleRouteError(res, err, 'Batch asset migration failed.');
  }
});

// Full Migration & Sync to Cloudinary + Database (single-call API compatibility)
app.post('/api/admin/migrate', requireAdmin, async (req, res) => {
  if (!isPersistenceEnabled() || !isCloudinaryConfigured()) {
    res.status(503).json({
      error:
        'Migration is disabled until database persistence and Cloudinary credentials are configured.',
    });
    return;
  }

  try {
    const { imagesUploaded, failed, verified, sync } =
      await migrateCurrentPortfolioToCloudinary(req);

    res.json({
      ok: failed.length === 0,
      imagesUploaded,
      failedCount: failed.length,
      failed,
      sync,
      counts: {
        siteImages:
          verified.heroImages.filter(Boolean).length +
          (verified.practiceImage ? 1 : 0),
        categories: verified.categories.length,
        projects: verified.projects.length,
        journal: verified.journalEntries.length,
      },
    });
  } catch (err) {
    handleRouteError(res, err, 'Cloud migration failed. Please try again.');
  }
});

// Direct Signed Cloudinary Upload (no disk writes, avoids Vercel 4.5MB body ceiling)
app.post('/api/admin/upload/sign', requireAdmin, (req, res) => {
  if (!isCloudinaryConfigured()) {
    res.status(503).json({ error: 'Cloudinary is not configured.' });
    return;
  }

  try {
    const assetUrl = cleanString(req.body?.assetUrl, 1200);
    const migratedSlug =
      assetUrl && isBuiltInAssetPath(assetUrl)
        ? buildMigratedSlug(assetUrl)
        : undefined;
    const signed = createSignedCloudinaryUpload(
      migratedSlug ? { migratedSlug } : undefined,
    );
    res.json(signed);
  } catch {
    res.status(503).json({ error: 'Cloudinary is not configured.' });
  }
});

app.post('/api/admin/upload/verify', requireAdmin, (req, res) => {
  if (!isCloudinaryConfigured()) {
    res.status(503).json({ error: 'Cloudinary is not configured.' });
    return;
  }

  const rawUrl = normalizeAssetUrl(cleanString(req.body?.url, 1200));
  if (!isTrustedCloudinaryUrl(rawUrl)) {
    res.status(400).json({
      error: 'Uploaded URL does not match the configured Cloudinary cloud.',
    });
    return;
  }

  res.json({
    ok: true,
    url: rawUrl,
    storage: 'cloudinary' as const,
  });
});

// Safe cleanup for discarded unsaved draft uploads (never deletes URLs still saved in DB)
app.post('/api/admin/upload/cleanup', requireAdmin, async (req, res) => {
  if (!isCloudinaryConfigured()) {
    res.json({ ok: true, deleted: 0 });
    return;
  }

  const rawList = Array.isArray(req.body?.urls) ? req.body.urls : [];
  const candidateUrls = rawList
    .slice(0, 30)
    .map((u: unknown) => normalizeAssetUrl(cleanString(u, 1200)))
    .filter((u: string) => isTrustedCloudinaryUrl(u));

  const result = await cleanupOrphanedCloudinaryUrls(candidateUrls);
  res.json({ ok: true, deleted: result.deleted, failed: result.failed });
});

app.put('/api/admin/hero', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const hasHeroArray = Array.isArray(req.body?.heroImages);
    const allowEmptyHero = req.body?.allowEmptyHero === true;
    const allowEmptyPractice = req.body?.allowEmptyPractice === true;

    const rawHeroImages = hasHeroArray
      ? (req.body.heroImages as unknown[])
          .map((u) => normalizeAssetUrl(cleanString(u, 1200)))
          .filter(Boolean)
          .slice(0, 8)
      : [];
    const fallbackHeroImage = normalizeAssetUrl(cleanString(req.body?.heroImage, 1200));
    const heroImages = hasHeroArray
      ? rawHeroImages
      : fallbackHeroImage
        ? [fallbackHeroImage]
        : [];

    const hasPracticeField = req.body?.practiceImage !== undefined;
    const practiceImage = normalizeAssetUrl(cleanString(req.body?.practiceImage, 1200));
    const hasModelField = req.body?.modelImage !== undefined;
    const modelImage = normalizeAssetUrl(cleanString(req.body?.modelImage, 1200));

    if (heroImages.length === 0 && !allowEmptyHero) {
      res
        .status(400)
        .json({ error: 'Please provide at least one valid Hero slideshow image URL.' });
      return;
    }
    if (heroImages.some((img) => !isSafeAssetUrl(img))) {
      res
        .status(400)
        .json({ error: 'Please provide valid Hero slideshow image URLs.' });
      return;
    }
    if (hasPracticeField && !practiceImage && !allowEmptyPractice) {
      res
        .status(400)
        .json({ error: 'Please provide a valid Practice image URL.' });
      return;
    }
    if (practiceImage && !isSafeAssetUrl(practiceImage)) {
      res
        .status(400)
        .json({ error: 'Please provide a valid Practice image URL.' });
      return;
    }
    if (modelImage && !isSafeAssetUrl(modelImage)) {
      res
        .status(400)
        .json({ error: 'Please provide a valid Studio image URL.' });
      return;
    }

    const previousUrls = await getSiteImageUrls();

    await updateHeroImagesSetting(heroImages);
    if (hasPracticeField) {
      await updateSiteImageSetting('practice_image', practiceImage);
    }
    if (hasModelField) {
      await updateSiteImageSetting('model_image', modelImage);
    }

    const nextActiveSet = new Set<string>(heroImages);
    if (hasPracticeField && practiceImage) nextActiveSet.add(practiceImage);
    if (hasModelField && modelImage) nextActiveSet.add(modelImage);
    const removedUrls = previousUrls.filter((u) => !nextActiveSet.has(u));
    const cloudinaryCleanup = await cleanupOrphanedCloudinaryUrls(removedUrls);

    res.json({
      ok: true,
      heroImage: heroImages[0] || '',
      heroImages,
      ...(hasPracticeField ? { practiceImage } : {}),
      ...(hasModelField ? { modelImage } : {}),
      cloudinaryDeleted: cloudinaryCleanup.deleted,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update Hero images.');
  }
});

app.put('/api/admin/site-content', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const { content, invalidEmail } = sanitizeSiteContent(req.body);
    if (invalidEmail) {
      res.status(400).json({ error: 'Please provide a valid contact email address.' });
      return;
    }
    await updateSiteContentSetting(content);
    res.json({ ok: true, siteContent: content });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update site content.');
  }
});

// Categories CRUD
app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const title = cleanString(req.body?.title, 80);
    const id =
      normalizeCategoryId(cleanString(req.body?.id || title, 48)) || '';
    const code = cleanString(req.body?.code, 16) || '05';
    const categoryLine = cleanString(req.body?.categoryLine, 160);
    const metaLine = cleanString(req.body?.metaLine, 160);
    const image = normalizeAssetUrl(cleanString(req.body?.image, 1200));
    const imageOrientation: 'vertical' | 'horizontal' =
      req.body?.imageOrientation === 'horizontal' ? 'horizontal' : 'vertical';
    const translations = sanitizeCategoryTranslations(req.body?.translations);

    if (!id || !title || !categoryLine || !isSafeAssetUrl(image)) {
      res.status(400).json({
        error: 'Category title, subtitle, and valid image URL are required.',
      });
      return;
    }

    if (await categoryExists(id)) {
      res.status(409).json({
        error: `Category "${id}" already exists. Edit the existing category or choose a different key.`,
      });
      return;
    }

    const item = {
      id,
      code,
      title,
      categoryLine,
      metaLine,
      image,
      imageOrientation,
      ...(translations ? { translations } : {}),
    };
    await saveCategory(item);
    res.status(201).json(item);
  } catch (err) {
    handleRouteError(res, err, 'Unable to save category.');
  }
});

function resolveCategoryIdFromRequest(req: Request): string {
  const fromQuery =
    typeof req.query.id === 'string' ? cleanString(req.query.id, 48) : '';
  if (fromQuery) return fromQuery;

  const fromWildcard =
    typeof req.params[0] === 'string' ? cleanString(req.params[0], 48) : '';
  if (fromWildcard) return fromWildcard;

  const fromParam =
    typeof req.params.id === 'string' ? cleanString(req.params.id, 48) : '';
  if (fromParam) return fromParam;

  return cleanString(req.body?.id, 48);
}

async function handleUpdateCategory(req: Request, res: Response) {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const id = resolveCategoryIdFromRequest(req);
    const title = cleanString(req.body?.title, 80);
    const code = cleanString(req.body?.code, 16);
    const categoryLine = cleanString(req.body?.categoryLine, 160);
    const metaLine = cleanString(req.body?.metaLine, 160);
    const image = normalizeAssetUrl(cleanString(req.body?.image, 1200));
    const imageOrientation: 'vertical' | 'horizontal' =
      req.body?.imageOrientation === 'horizontal' ? 'horizontal' : 'vertical';
    const translations = sanitizeCategoryTranslations(req.body?.translations);

    if (!id || !title || !code || !categoryLine || !isSafeAssetUrl(image)) {
      res.status(400).json({ error: 'Invalid category payload.' });
      return;
    }

    if (!(await categoryExists(id))) {
      res.status(404).json({ error: 'Category not found in database.' });
      return;
    }

    const previousUrls = await getCategoryImageUrls(id);

    const item = {
      id,
      code,
      title,
      categoryLine,
      metaLine,
      image,
      imageOrientation,
      ...(translations ? { translations } : {}),
    };
    await saveCategory(item);

    const removedUrls = previousUrls.filter((u) => u !== image);
    const cloudinaryCleanup = await cleanupOrphanedCloudinaryUrls(removedUrls);

    res.json({
      ...item,
      cloudinaryDeleted: cloudinaryCleanup.deleted,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update category.');
  }
}

async function handleDeleteCategoryRoute(req: Request, res: Response) {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const id = resolveCategoryIdFromRequest(req);
    if (!id) {
      res.status(400).json({ error: 'Category id is required.' });
      return;
    }
    const previousUrls = await getCategoryImageUrls(id);
    const result = await removeCategory(id);
    if (result.reason === 'LAST_CATEGORY') {
      res.status(409).json({
        error: 'At least one portfolio category must remain active.',
      });
      return;
    }
    if (!result.deleted) {
      res.status(404).json({ error: 'Category not found in database.' });
      return;
    }
    const cloudinaryCleanup = await cleanupOrphanedCloudinaryUrls(previousUrls);
    res.json({
      ok: true,
      reassignedCount: result.reassignedCount,
      reassignedTo: result.reassignedTo,
      cloudinaryDeleted: cloudinaryCleanup.deleted,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete category.');
  }
}

app.put('/api/admin/categories', requireAdmin, handleUpdateCategory);
app.put('/api/admin/categories/*', requireAdmin, handleUpdateCategory);
app.delete('/api/admin/categories', requireAdmin, handleDeleteCategoryRoute);
app.delete('/api/admin/categories/*', requireAdmin, handleDeleteCategoryRoute);

// Projects / Artworks CRUD
async function resolveUniqueId(
  baseId: string,
  existsFn: (candidate: string) => Promise<boolean>,
): Promise<string> {
  let candidate = baseId;
  let counter = 2;
  while (await existsFn(candidate)) {
    const suffix = `-${counter}`;
    candidate = `${baseId.slice(0, Math.max(1, 64 - suffix.length))}${suffix}`;
    counter += 1;
  }
  return candidate;
}

app.post('/api/admin/projects', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const title = cleanString(req.body?.title, 160);
    const rawSlug = slugifyLower(cleanString(req.body?.id || title, 64));
    const floor = cleanString(req.body?.floor, 16) || '18';
    const location = cleanString(req.body?.location, 120) || 'PORTUGAL';
    const year = cleanString(req.body?.year, 32) || '2025';
    const typologyRaw = cleanString(req.body?.typology, 32);
    const typology = ALLOWED_TYPOLOGIES.includes(
      typologyRaw as (typeof ALLOWED_TYPOLOGIES)[number],
    )
      ? (typologyRaw as (typeof ALLOWED_TYPOLOGIES)[number])
      : 'SCULPTURE';
    const portfolioCategory = cleanString(req.body?.portfolioCategory, 48);
    const categoryLine =
      cleanString(req.body?.categoryLine, 160) ||
      (portfolioCategory ? `${typology} · ${portfolioCategory}` : typology);
    const medium = cleanString(req.body?.medium, 160) || typology;
    const context = cleanString(req.body?.context, 160) || `${location} · ${year}`;
    const lead = cleanString(req.body?.lead, 600, true);
    const image = normalizeAssetUrl(cleanString(req.body?.image, 1200));
    const imageOrientation: 'vertical' | 'horizontal' =
      req.body?.imageOrientation === 'vertical' ? 'vertical' : 'horizontal';
    const detailImage = normalizeAssetUrl(cleanString(req.body?.detailImage, 1200));
    const detailImageOrientation: 'vertical' | 'horizontal' | undefined = detailImage
      ? req.body?.detailImageOrientation === 'vertical'
        ? 'vertical'
        : 'horizontal'
      : undefined;

    if (!rawSlug || !title || !lead || !isSafeAssetUrl(image)) {
      res.status(400).json({
        error: 'Work title, description, and a valid primary image URL are required.',
      });
      return;
    }

    if (detailImage && !isSafeAssetUrl(detailImage)) {
      res.status(400).json({
        error: 'The opening detail photo URL is invalid.',
      });
      return;
    }

    const id = await resolveUniqueId(rawSlug, projectExists);

    const rawGallery = Array.isArray(req.body?.gallery)
      ? (req.body.gallery as unknown[])
          .map((u) => normalizeAssetUrl(cleanString(u, 1200)))
          .filter(Boolean)
      : [];
    if (rawGallery.some((img) => !isSafeAssetUrl(img))) {
      res.status(400).json({ error: 'One or more gallery image URLs are invalid.' });
      return;
    }
    const gallery: string[] = rawGallery;

    const rawClosingImages = Array.isArray(req.body?.closingImages)
      ? (req.body.closingImages as unknown[])
          .map((u) => normalizeAssetUrl(cleanString(u, 1200)))
          .filter(Boolean)
          .slice(0, 2)
      : [];
    if (rawClosingImages.some((img) => !isSafeAssetUrl(img))) {
      res.status(400).json({ error: 'One or more closing image URLs are invalid.' });
      return;
    }
    const closingImages: string[] = rawClosingImages;

    const rawSteps = Array.isArray(req.body?.steps) ? req.body.steps : [];
    const steps: [
      { label: string; text: string },
      { label: string; text: string },
      { label: string; text: string },
    ] = [
      {
        label: cleanString(rawSteps[0]?.label, 60) || 'Material',
        text: cleanString(rawSteps[0]?.text, 600, true),
      },
      {
        label: cleanString(rawSteps[1]?.label, 60) || 'Form',
        text: cleanString(rawSteps[1]?.text, 600, true),
      },
      {
        label: cleanString(rawSteps[2]?.label, 60) || 'Context',
        text: cleanString(rawSteps[2]?.text, 600, true),
      },
    ];

    const translations = sanitizeProjectTranslations(req.body?.translations, [
      steps[0].label,
      steps[1].label,
      steps[2].label,
    ]);

    const item = {
      id,
      floor,
      title,
      location,
      year,
      typology,
      portfolioCategory,
      categoryLine,
      medium,
      context,
      lead,
      image,
      imageOrientation,
      ...(detailImage ? { detailImage, detailImageOrientation } : {}),
      gallery,
      ...(closingImages.length > 0 ? { closingImages } : {}),
      steps,
      featured: Boolean(req.body?.featured),
      ...(translations ? { translations } : {}),
    };

    await saveProject(item);
    res.status(201).json(item);
  } catch (err) {
    handleRouteError(res, err, 'Unable to save work.');
  }
});

app.put('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const id = cleanString(req.params.id, 64);
    const title = cleanString(req.body?.title, 160);
    const floor = cleanString(req.body?.floor, 16);
    const location = cleanString(req.body?.location, 120);
    const year = cleanString(req.body?.year, 32);
    const typologyRaw = cleanString(req.body?.typology, 32);
    const typology = ALLOWED_TYPOLOGIES.includes(
      typologyRaw as (typeof ALLOWED_TYPOLOGIES)[number],
    )
      ? (typologyRaw as (typeof ALLOWED_TYPOLOGIES)[number])
      : 'SCULPTURE';
    const portfolioCategory = cleanString(req.body?.portfolioCategory, 48);
    const categoryLine = cleanString(req.body?.categoryLine, 160);
    const medium = cleanString(req.body?.medium, 160);
    const context = cleanString(req.body?.context, 160);
    const lead = cleanString(req.body?.lead, 600, true);
    const image = normalizeAssetUrl(cleanString(req.body?.image, 1200));
    const imageOrientation: 'vertical' | 'horizontal' =
      req.body?.imageOrientation === 'vertical' ? 'vertical' : 'horizontal';
    const detailImage = normalizeAssetUrl(cleanString(req.body?.detailImage, 1200));
    const detailImageOrientation: 'vertical' | 'horizontal' | undefined = detailImage
      ? req.body?.detailImageOrientation === 'vertical'
        ? 'vertical'
        : 'horizontal'
      : undefined;

    if (!id || !title || !lead || !isSafeAssetUrl(image)) {
      res.status(400).json({ error: 'Invalid work payload.' });
      return;
    }

    if (detailImage && !isSafeAssetUrl(detailImage)) {
      res.status(400).json({ error: 'The opening detail photo URL is invalid.' });
      return;
    }

    if (!(await projectExists(id))) {
      res.status(404).json({ error: 'Work not found in database.' });
      return;
    }

    const previousUrls = await getProjectImageUrls(id);

    const rawGallery = Array.isArray(req.body?.gallery)
      ? (req.body.gallery as unknown[])
          .map((u) => normalizeAssetUrl(cleanString(u, 1200)))
          .filter(Boolean)
      : [];
    if (rawGallery.some((img) => !isSafeAssetUrl(img))) {
      res.status(400).json({ error: 'One or more gallery image URLs are invalid.' });
      return;
    }
    const gallery: string[] = rawGallery;

    const rawClosingImages = Array.isArray(req.body?.closingImages)
      ? (req.body.closingImages as unknown[])
          .map((u) => normalizeAssetUrl(cleanString(u, 1200)))
          .filter(Boolean)
          .slice(0, 2)
      : [];
    if (rawClosingImages.some((img) => !isSafeAssetUrl(img))) {
      res.status(400).json({ error: 'One or more closing image URLs are invalid.' });
      return;
    }
    const closingImages: string[] = rawClosingImages;

    const rawSteps = Array.isArray(req.body?.steps) ? req.body.steps : [];
    const steps: [
      { label: string; text: string },
      { label: string; text: string },
      { label: string; text: string },
    ] = [
      {
        label: cleanString(rawSteps[0]?.label, 60) || 'Material',
        text: cleanString(rawSteps[0]?.text, 600, true),
      },
      {
        label: cleanString(rawSteps[1]?.label, 60) || 'Form',
        text: cleanString(rawSteps[1]?.text, 600, true),
      },
      {
        label: cleanString(rawSteps[2]?.label, 60) || 'Context',
        text: cleanString(rawSteps[2]?.text, 600, true),
      },
    ];

    const translations = sanitizeProjectTranslations(req.body?.translations, [
      steps[0].label,
      steps[1].label,
      steps[2].label,
    ]);

    const item = {
      id,
      floor: floor || '01',
      title,
      location,
      year: year || '2025',
      typology,
      portfolioCategory,
      categoryLine,
      medium,
      context,
      lead,
      image,
      imageOrientation,
      detailImage,
      ...(detailImageOrientation ? { detailImageOrientation } : {}),
      gallery,
      closingImages,
      steps,
      featured: Boolean(req.body?.featured),
      ...(translations ? { translations } : {}),
    };

    await saveProject(item);

    const nextSet = new Set<string>([
      image,
      ...(detailImage ? [detailImage] : []),
      ...gallery,
      ...closingImages,
    ]);
    const removedUrls = previousUrls.filter((u) => !nextSet.has(u));
    const cloudinaryCleanup = await cleanupOrphanedCloudinaryUrls(removedUrls);

    res.json({
      ...item,
      cloudinaryDeleted: cloudinaryCleanup.deleted,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update work.');
  }
});

app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const id = cleanString(req.params.id, 64);
    if (!id) {
      res.status(400).json({ error: 'Work id is required.' });
      return;
    }
    const previousUrls = await getProjectImageUrls(id);
    const deleted = await removeProject(id);
    if (!deleted) {
      res.status(404).json({ error: 'Work not found in database.' });
      return;
    }
    const cloudinaryCleanup = await cleanupOrphanedCloudinaryUrls(previousUrls);
    res.json({ ok: true, cloudinaryDeleted: cloudinaryCleanup.deleted });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete work.');
  }
});

// Journal / Exhibitions CRUD
app.post('/api/admin/journal', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const title = cleanString(req.body?.title, 200);
    const rawSlug = slugifyLower(cleanString(req.body?.id || title, 64));
    const date = cleanString(req.body?.date, 120) || 'EXHIBITION';
    const categoryRaw = cleanString(req.body?.category, 32);
    const category = ALLOWED_JOURNAL_CATEGORIES.includes(
      categoryRaw as (typeof ALLOWED_JOURNAL_CATEGORIES)[number],
    )
      ? (categoryRaw as (typeof ALLOWED_JOURNAL_CATEGORIES)[number])
      : 'EXHIBITION';
    const subtitle = cleanString(req.body?.subtitle, 500, true);
    const image = normalizeAssetUrl(cleanString(req.body?.image, 1200));
    const creditLabel = cleanString(req.body?.creditLabel, 80);
    const creditValue = cleanString(req.body?.creditValue, 160);
    const secondaryLabel = cleanString(req.body?.secondaryLabel, 80);
    const secondaryValue = cleanString(req.body?.secondaryValue, 160);
    const introParagraphs = Array.isArray(req.body?.introParagraphs)
      ? (req.body.introParagraphs as unknown[])
          .map((p) => cleanString(p, 2000, true))
          .filter(Boolean)
      : [];
    const largeHeading = cleanString(req.body?.largeHeading, 180);
    const largeHeadingText = cleanString(req.body?.largeHeadingText, 2500, true);
    const subHeading = cleanString(req.body?.subHeading, 180);
    const subHeadingText = cleanString(req.body?.subHeadingText, 2500, true);
    const details = Array.isArray(req.body?.details)
      ? (req.body.details as unknown[])
          .map((d) => cleanString(d, 1000, true))
          .filter(Boolean)
      : [];

    const rawGallery = Array.isArray(req.body?.gallery)
      ? (req.body.gallery as unknown[])
          .map((u) => normalizeAssetUrl(cleanString(u, 1200)))
          .filter(Boolean)
      : [];
    if (rawGallery.some((img) => !isSafeAssetUrl(img))) {
      res.status(400).json({
        error: 'One or more journal gallery image URLs are invalid.',
      });
      return;
    }

    if (!rawSlug || !title || !subtitle || !isSafeAssetUrl(image)) {
      res.status(400).json({
        error: 'Entry title, subtitle, and a valid cover image URL are required.',
      });
      return;
    }

    const id = await resolveUniqueId(rawSlug, journalEntryExists);

    const translations = sanitizeJournalTranslations(req.body?.translations);

    const item = {
      id,
      date,
      category,
      title,
      subtitle,
      image,
      ...(rawGallery.length > 0 ? { gallery: rawGallery } : {}),
      creditLabel,
      creditValue,
      secondaryLabel,
      secondaryValue,
      introParagraphs: introParagraphs.length > 0 ? introParagraphs : [],
      largeHeading,
      largeHeadingText,
      subHeading,
      subHeadingText,
      details,
      featured: req.body?.featured !== undefined ? Boolean(req.body.featured) : true,
      ...(translations ? { translations } : {}),
    };

    await saveJournalEntry(item);
    res.status(201).json(item);
  } catch (err) {
    handleRouteError(res, err, 'Unable to save journal entry.');
  }
});

app.put('/api/admin/journal/:id', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const id = cleanString(req.params.id, 64);
    const title = cleanString(req.body?.title, 200);
    const date = cleanString(req.body?.date, 120) || 'EXHIBITION';
    const categoryRaw = cleanString(req.body?.category, 32);
    const category = ALLOWED_JOURNAL_CATEGORIES.includes(
      categoryRaw as (typeof ALLOWED_JOURNAL_CATEGORIES)[number],
    )
      ? (categoryRaw as (typeof ALLOWED_JOURNAL_CATEGORIES)[number])
      : 'EXHIBITION';
    const subtitle = cleanString(req.body?.subtitle, 500, true);
    const image = normalizeAssetUrl(cleanString(req.body?.image, 1200));
    const creditLabel = cleanString(req.body?.creditLabel, 80);
    const creditValue = cleanString(req.body?.creditValue, 160);
    const secondaryLabel = cleanString(req.body?.secondaryLabel, 80);
    const secondaryValue = cleanString(req.body?.secondaryValue, 160);
    const introParagraphs = Array.isArray(req.body?.introParagraphs)
      ? (req.body.introParagraphs as unknown[])
          .map((p) => cleanString(p, 2000, true))
          .filter(Boolean)
      : [];
    const largeHeading = cleanString(req.body?.largeHeading, 180);
    const largeHeadingText = cleanString(req.body?.largeHeadingText, 2500, true);
    const subHeading = cleanString(req.body?.subHeading, 180);
    const subHeadingText = cleanString(req.body?.subHeadingText, 2500, true);
    const details = Array.isArray(req.body?.details)
      ? (req.body.details as unknown[])
          .map((d) => cleanString(d, 1000, true))
          .filter(Boolean)
      : [];

    const rawGallery = Array.isArray(req.body?.gallery)
      ? (req.body.gallery as unknown[])
          .map((u) => normalizeAssetUrl(cleanString(u, 1200)))
          .filter(Boolean)
      : [];
    if (rawGallery.some((img) => !isSafeAssetUrl(img))) {
      res.status(400).json({
        error: 'One or more journal gallery image URLs are invalid.',
      });
      return;
    }

    if (!id || !title || !subtitle || !isSafeAssetUrl(image)) {
      res.status(400).json({ error: 'Invalid journal entry payload.' });
      return;
    }

    if (!(await journalEntryExists(id))) {
      res.status(404).json({ error: 'Journal entry not found in database.' });
      return;
    }

    const previousUrls = await getJournalImageUrls(id);
    const translations = sanitizeJournalTranslations(req.body?.translations);

    const item = {
      id,
      date,
      category,
      title,
      subtitle,
      image,
      ...(rawGallery.length > 0 ? { gallery: rawGallery } : {}),
      creditLabel,
      creditValue,
      secondaryLabel,
      secondaryValue,
      introParagraphs: introParagraphs.length > 0 ? introParagraphs : [],
      largeHeading,
      largeHeadingText,
      subHeading,
      subHeadingText,
      details,
      featured: req.body?.featured !== undefined ? Boolean(req.body.featured) : true,
      ...(translations ? { translations } : {}),
    };

    await saveJournalEntry(item);

    const nextSet = new Set<string>([image, ...rawGallery]);
    const removedUrls = previousUrls.filter((u) => !nextSet.has(u));
    const cloudinaryCleanup = await cleanupOrphanedCloudinaryUrls(removedUrls);

    res.json({
      ...item,
      cloudinaryDeleted: cloudinaryCleanup.deleted,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update journal entry.');
  }
});

app.delete('/api/admin/journal/:id', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const id = cleanString(req.params.id, 64);
    if (!id) {
      res.status(400).json({ error: 'Entry id is required.' });
      return;
    }
    const previousUrls = await getJournalImageUrls(id);
    const deleted = await removeJournalEntry(id);
    if (!deleted) {
      res.status(404).json({ error: 'Journal entry not found in database.' });
      return;
    }
    const cloudinaryCleanup = await cleanupOrphanedCloudinaryUrls(previousUrls);
    res.json({ ok: true, cloudinaryDeleted: cloudinaryCleanup.deleted });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete journal entry.');
  }
});

// Contact Enquiries Inbox CRUD
app.get('/api/admin/enquiries', requireAdmin, async (_req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const items = await listEnquiries();
    res.json({ enquiries: items });
  } catch (err) {
    handleRouteError(res, err, 'Unable to load contact enquiries.');
  }
});

app.patch('/api/admin/enquiries/:id', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const id = cleanString(req.params.id, 64);
    const statusRaw = cleanString(req.body?.status, 24);
    if (
      !id ||
      !ALLOWED_ENQUIRY_STATUSES.includes(
        statusRaw as (typeof ALLOWED_ENQUIRY_STATUSES)[number],
      )
    ) {
      res.status(400).json({ error: 'Invalid enquiry status.' });
      return;
    }

    const updated = await updateEnquiryStatus(
      id,
      statusRaw as (typeof ALLOWED_ENQUIRY_STATUSES)[number],
    );
    if (!updated) {
      res.status(404).json({ error: 'Enquiry not found in database.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update enquiry status.');
  }
});

app.delete('/api/admin/enquiries/:id', requireAdmin, async (req, res) => {
  if (!ensureDatabaseAvailable(res)) return;
  try {
    const id = cleanString(req.params.id, 64);
    if (!id) {
      res.status(400).json({ error: 'Enquiry id is required.' });
      return;
    }
    const deleted = await removeEnquiry(id);
    if (!deleted) {
      res.status(404).json({ error: 'Enquiry not found in database.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete enquiry.');
  }
});

// --- Search & Generative Engine Optimization (SEO & GEO) Endpoints ---

app.get('/robots.txt', (req, res) => {
  const baseUrl = resolveBaseUrl(req);
  res
    .setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
    .type('text/plain; charset=utf-8')
    .send(buildRobotsTxt(baseUrl));
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = resolveBaseUrl(req);
    const portfolio = await getPublicPortfolio();
    res
      .setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
      .type('application/xml; charset=utf-8')
      .send(buildSitemapXml(baseUrl, portfolio));
  } catch (err) {
    console.error('[sitemap.xml] Failed to generate sitemap:', err);
    res.status(500).type('text/plain').send('Unable to generate sitemap.');
  }
});

app.get('/llms.txt', async (req, res) => {
  try {
    const baseUrl = resolveBaseUrl(req);
    const portfolio = await getPublicPortfolio();
    res
      .setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
      .type('text/plain; charset=utf-8')
      .send(buildLlmsTxt(baseUrl, portfolio));
  } catch (err) {
    console.error('[llms.txt] Failed to generate llms.txt:', err);
    res.status(500).type('text/plain').send('Unable to generate llms.txt.');
  }
});

app.get('/llms-full.txt', async (req, res) => {
  try {
    const baseUrl = resolveBaseUrl(req);
    const portfolio = await getPublicPortfolio();
    res
      .setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
      .type('text/plain; charset=utf-8')
      .send(buildLlmsFullTxt(baseUrl, portfolio));
  } catch (err) {
    console.error('[llms-full.txt] Failed to generate llms-full.txt:', err);
    res
      .status(500)
      .type('text/plain')
      .send('Unable to generate llms-full.txt.');
  }
});

// --- Production HTML Shell Resolution & SEO Injection ---

async function readBuiltHtmlTemplate(): Promise<string> {
  const candidates = [
    path.resolve(process.cwd(), 'dist', '_index.html'),
    path.resolve(__dirname, 'dist', '_index.html'),
    path.resolve(__dirname, '..', 'dist', '_index.html'),
    path.resolve(process.cwd(), 'dist', 'index.html'),
    path.resolve(__dirname, 'dist', 'index.html'),
    path.resolve(__dirname, '..', 'dist', 'index.html'),
  ];

  for (const filePath of candidates) {
    try {
      return await fs.readFile(filePath, 'utf-8');
    } catch {
      // Try next location
    }
  }

  throw new Error('Built HTML template not found in dist/');
}

function registerProductionHtmlRoutes(): void {
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isVercel) {
    app.use(express.static(distDir, { index: false }));
  }

  app.get('/_index.html', (_req, res) => {
    res.status(404).type('text/plain').send('Not found');
  });

  app.get('*', async (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }

    try {
      const rawHtml = await readBuiltHtmlTemplate();
      let finalHtml = rawHtml;
      try {
        const portfolio = await getPublicPortfolio();
        finalHtml = injectHtmlSeoMeta(rawHtml, req, portfolio);
      } catch (err) {
        console.error('[ssr-seo] Failed to inject live portfolio SEO metadata:', err);
      }
      const headers: Record<string, string> = {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
      };
      if (isAdminPathRequest(req.path)) {
        headers['Cache-Control'] =
          'no-store, no-cache, must-revalidate, private';
        headers['Pragma'] = 'no-cache';
        headers['X-Robots-Tag'] = 'noindex, nofollow, noarchive';
      }
      res.status(200).set(headers).end(finalHtml);
    } catch (err) {
      next(err);
    }
  });
}

// In Vercel / production builds, attach the HTML routes immediately onto the exported app.
if (isProd || isVercel) {
  registerProductionHtmlRoutes();
}

// --- Local Server Boot (never executed inside Vercel Serverless Functions) ---

async function startLocalServer(): Promise<void> {
  await initDatabase();

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get(['/', ADMIN_PATH, `${ADMIN_PATH}/*`], async (req, res, next) => {
      try {
        const rawHtml = await fs.readFile(
          path.resolve(__dirname, 'index.html'),
          'utf-8',
        );
        const transformed = await vite.transformIndexHtml(
          req.originalUrl,
          rawHtml,
        );
        let enriched = transformed;
        try {
          const portfolio = await getPublicPortfolio();
          enriched = injectHtmlSeoMeta(transformed, req, portfolio);
        } catch (err) {
          console.error('[dev-seo] Failed to inject live portfolio SEO metadata:', err);
        }
        const headers: Record<string, string> = {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
        };
        if (isAdminPathRequest(req.path)) {
          headers['Cache-Control'] =
            'no-store, no-cache, must-revalidate, private';
          headers['Pragma'] = 'no-cache';
          headers['X-Robots-Tag'] = 'noindex, nofollow, noarchive';
        }
        res.status(200).set(headers).end(enriched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  const port = Number(cleanEnvValue(process.env.PORT) || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

if (!isVercel) {
  startLocalServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
