export function cleanEnvValue(raw: string | undefined): string {
  if (typeof raw !== 'string') return '';
  let val = raw.trim();
  while (
    val.length >= 2 &&
    ((val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'")))
  ) {
    val = val.slice(1, -1).trim();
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

export function getTursoCredentials(): {
  url: string;
  authToken: string;
  configured: boolean;
} {
  const url = cleanEnvValue(process.env.TURSO_DATABASE_URL);
  const authToken = cleanEnvValue(process.env.TURSO_AUTH_TOKEN);
  return {
    url,
    authToken,
    configured: Boolean(url),
  };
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
