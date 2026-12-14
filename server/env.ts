import crypto from 'node:crypto';

export function cleanEnvValue(raw: string | undefined): string {
  if (typeof raw !== 'string') return '';
  let val = raw.trim();
  while (
    val.length >= 2 &&
    ((val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'")) ||
      (val.startsWith('`') && val.endsWith('`')))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function cleanNamedEnvValue(raw: string | undefined, envKey: string): string {
  let val = cleanEnvValue(raw);
  const prefix = `${envKey}=`;
  if (val.toUpperCase().startsWith(prefix.toUpperCase())) {
    val = cleanEnvValue(val.slice(prefix.length));
  }
  return val;
}

/**
 * Normalizes asset URLs read from DB or submitted by users:
 * - trims whitespace
 * - upgrades http://res.cloudinary.com/... to https://res.cloudinary.com/...
 *   so Vercel's strict HTTPS img-src CSP never blocks Cloudinary assets.
 */
export function normalizeAssetUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return '';
  if (/^http:\/\/res\.cloudinary\.com\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

export type TursoUrlScheme =
  | 'libsql'
  | 'https'
  | 'http'
  | 'wss'
  | 'ws'
  | 'file'
  | 'memory'
  | 'missing'
  | 'invalid';

export interface TursoDiagnosticsMeta {
  scheme: TursoUrlScheme;
  tokenConfigured: boolean;
  urlFingerprint: string | null;
  hostFingerprint: string | null;
  rejectionReason: string | null;
}

function shortSha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 8);
}

function analyzeTursoUrl(
  rawUrl: string,
  hasToken: boolean,
): {
  scheme: TursoUrlScheme;
  configured: boolean;
  meta: TursoDiagnosticsMeta;
} {
  if (!rawUrl) {
    return {
      scheme: 'missing',
      configured: false,
      meta: {
        scheme: 'missing',
        tokenConfigured: hasToken,
        urlFingerprint: null,
        hostFingerprint: null,
        rejectionReason: 'TURSO_DATABASE_URL is not set.',
      },
    };
  }

  const lower = rawUrl.toLowerCase();
  if (lower === ':memory:' || lower.startsWith('file::memory:')) {
    return {
      scheme: 'memory',
      configured: false,
      meta: {
        scheme: 'memory',
        tokenConfigured: hasToken,
        urlFingerprint: null,
        hostFingerprint: null,
        rejectionReason:
          'TURSO_DATABASE_URL is set to in-memory SQLite (:memory:), which is empty and non-persistent in production.',
      },
    };
  }

  if (lower.startsWith('file:')) {
    return {
      scheme: 'file',
      configured: false,
      meta: {
        scheme: 'file',
        tokenConfigured: hasToken,
        urlFingerprint: null,
        hostFingerprint: null,
        rejectionReason:
          'TURSO_DATABASE_URL uses file: mode, which cannot read your Turso Cloud database in Vercel production. Use your libsql:// URL.',
      },
    };
  }

  try {
    const parsed = new URL(rawUrl);
    const proto = parsed.protocol.replace(/:$/, '').toLowerCase();
    const remoteSchemes = new Set<TursoUrlScheme>([
      'libsql',
      'https',
      'http',
      'wss',
      'ws',
    ]);
    if (remoteSchemes.has(proto as TursoUrlScheme) && parsed.hostname) {
      const normalizedUrl = rawUrl.replace(/\/+$/, '');
      const normalizedHost = parsed.hostname.toLowerCase();
      return {
        scheme: proto as TursoUrlScheme,
        configured: true,
        meta: {
          scheme: proto as TursoUrlScheme,
          tokenConfigured: hasToken,
          urlFingerprint: shortSha256(normalizedUrl),
          hostFingerprint: shortSha256(normalizedHost),
          rejectionReason: null,
        },
      };
    }
  } catch {
    // Fall through to invalid classification
  }

  return {
    scheme: 'invalid',
    configured: false,
    meta: {
      scheme: 'invalid',
      tokenConfigured: hasToken,
      urlFingerprint: null,
      hostFingerprint: null,
      rejectionReason:
        'TURSO_DATABASE_URL is malformed. Expected a libsql:// or https:// Turso database URL.',
    },
  };
}

export function getTursoCredentials(): {
  url: string;
  authToken: string;
  configured: boolean;
} {
  const url = cleanNamedEnvValue(
    process.env.TURSO_DATABASE_URL,
    'TURSO_DATABASE_URL',
  );
  const authToken = cleanNamedEnvValue(
    process.env.TURSO_AUTH_TOKEN,
    'TURSO_AUTH_TOKEN',
  );
  const analyzed = analyzeTursoUrl(url, Boolean(authToken));
  return {
    url,
    authToken,
    configured: analyzed.configured,
  };
}

export function getTursoDiagnosticsMeta(): TursoDiagnosticsMeta {
  const url = cleanNamedEnvValue(
    process.env.TURSO_DATABASE_URL,
    'TURSO_DATABASE_URL',
  );
  const authToken = cleanNamedEnvValue(
    process.env.TURSO_AUTH_TOKEN,
    'TURSO_AUTH_TOKEN',
  );
  return analyzeTursoUrl(url, Boolean(authToken)).meta;
}

export function getCloudinaryCredentials(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  configured: boolean;
} {
  const cloudName = cleanEnvValue(process.env.CLOUDINARY_CLOUD_NAME);
  const apiKey = cleanEnvValue(process.env.CLOUDINARY_API_KEY);
  const apiSecret = cleanEnvValue(process.env.CLOUDINARY_API_SECRET);
  return {
    cloudName,
    apiKey,
    apiSecret,
    configured: Boolean(cloudName && apiKey && apiSecret),
  };
}
