import { v2 as cloudinary } from 'cloudinary';
import crypto from 'node:crypto';
import path from 'node:path';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const CLOUDINARY_FOLDER = 'volker-schnuettgen';
export const CLOUDINARY_ALLOWED_FORMATS = 'jpg,jpeg,png,webp,gif';

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim(),
  );
}

export function buildMigratedSlug(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const isBuiltIn =
    trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/');

  let baseName = 'asset';
  try {
    const targetPath = isBuiltIn ? trimmed : new URL(trimmed).pathname;
    baseName = path.basename(targetPath, path.extname(targetPath)) || 'asset';
  } catch {
    baseName = 'asset';
  }

  const safeBase = baseName
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 96);

  if (isBuiltIn && safeBase) {
    return safeBase;
  }

  const hash = crypto
    .createHash('sha256')
    .update(trimmed)
    .digest('hex')
    .slice(0, 10);
  return `${safeBase || 'asset'}_${hash}`.slice(0, 120);
}

export interface CloudinaryUploadSignature {
  signature: string;
  timestamp: number;
  folder: string;
  allowed_formats: string;
  maxFileSizeBytes: number;
  api_key: string;
  cloud_name: string;
  public_id?: string;
  overwrite?: string;
  unique_filename?: string;
}

/**
 * Generates a signed payload for direct browser-to-Cloudinary upload,
 * avoiding Vercel Function's 4.5 MB request body ceiling and eliminating all disk writes.
 * Never exposes CLOUDINARY_API_SECRET.
 */
export function createSignedCloudinaryUpload(options?: {
  migratedSlug?: string;
}): CloudinaryUploadSignature {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('CLOUDINARY_NOT_CONFIGURED');
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const rawSlug = options?.migratedSlug?.trim();
  const safeSlug = rawSlug
    ? rawSlug
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 120)
    : '';

  if (safeSlug) {
    const folder = `${CLOUDINARY_FOLDER}/migrated`;
    const paramsToSign = {
      allowed_formats: CLOUDINARY_ALLOWED_FORMATS,
      folder,
      overwrite: 'false',
      public_id: safeSlug,
      timestamp,
      unique_filename: 'false',
    };
    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    return {
      signature,
      timestamp,
      folder,
      allowed_formats: CLOUDINARY_ALLOWED_FORMATS,
      maxFileSizeBytes: MAX_UPLOAD_BYTES,
      api_key: apiKey,
      cloud_name: cloudName,
      public_id: safeSlug,
      overwrite: 'false',
      unique_filename: 'false',
    };
  }

  const paramsToSign = {
    allowed_formats: CLOUDINARY_ALLOWED_FORMATS,
    folder: CLOUDINARY_FOLDER,
    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    signature,
    timestamp,
    folder: CLOUDINARY_FOLDER,
    allowed_formats: CLOUDINARY_ALLOWED_FORMATS,
    maxFileSizeBytes: MAX_UPLOAD_BYTES,
    api_key: apiKey,
    cloud_name: cloudName,
  };
}

/**
 * Verifies that an uploaded URL belongs strictly to the configured Cloudinary cloud name
 * and points to an image upload delivery path.
 */
export function isTrustedCloudinaryUrl(rawUrl: string): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.hostname.toLowerCase() !== 'res.cloudinary.com') return false;
    if (parsed.pathname.includes('..')) return false;
    return parsed.pathname
      .toLowerCase()
      .startsWith(`/${cloudName.toLowerCase()}/image/upload/`);
  } catch {
    return false;
  }
}

/**
 * Uploads an image Buffer directly to Cloudinary using a deterministic public_id
 * under volker-schnuettgen/migrated so repeated migration clicks remain idempotent.
 */
export async function uploadBufferToCloudinary(
  buffer: Buffer,
  publicIdSlug: string,
): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('CLOUDINARY_NOT_CONFIGURED');
  }

  if (!buffer || buffer.byteLength === 0) {
    throw new Error(`Empty image buffer for ${publicIdSlug}`);
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  const safeSlug = publicIdSlug
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);

  return new Promise<string>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${CLOUDINARY_FOLDER}/migrated`,
        public_id: safeSlug || 'asset',
        overwrite: false,
        unique_filename: false,
        resource_type: 'image',
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          reject(error || new Error('Cloudinary upload failed'));
          return;
        }
        resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}

/**
 * Extracts the Cloudinary public_id from a trusted Cloudinary delivery URL
 * belonging strictly to this studio's configured cloud name and folder.
 */
export function extractCloudinaryPublicId(rawUrl: string): string | null {
  if (!isTrustedCloudinaryUrl(rawUrl)) return null;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) return null;

  try {
    const parsed = new URL(rawUrl.trim());
    const prefix = `/${cloudName}/image/upload/`;
    const pathnameLower = parsed.pathname.toLowerCase();
    if (!pathnameLower.startsWith(prefix.toLowerCase())) {
      return null;
    }

    const remainder = parsed.pathname.slice(prefix.length);
    const segments = remainder.split('/').filter(Boolean);
    if (segments.length === 0) return null;

    // Locate studio folder or version segment (v1234567890) so delivery transforms are skipped cleanly
    let startIdx = 0;
    for (let i = 0; i < segments.length; i += 1) {
      const seg = decodeURIComponent(segments[i]);
      if (seg === CLOUDINARY_FOLDER) {
        startIdx = i;
        break;
      }
      if (/^v\d+$/.test(seg) && i + 1 < segments.length) {
        startIdx = i + 1;
        break;
      }
    }

    const assetSegments = segments
      .slice(startIdx)
      .map((s) => decodeURIComponent(s));
    if (assetSegments.length === 0) return null;

    // Strip extension from the final segment
    const lastIdx = assetSegments.length - 1;
    assetSegments[lastIdx] = assetSegments[lastIdx].replace(
      /\.(jpe?g|png|webp|gif|avif|svg)$/i,
      '',
    );

    const publicId = assetSegments.join('/').trim();
    if (!publicId || publicId.includes('..')) return null;

    // Confine deletions strictly to this studio's Cloudinary folder
    if (!publicId.startsWith(`${CLOUDINARY_FOLDER}/`)) {
      return null;
    }

    return publicId;
  } catch {
    return null;
  }
}

/**
 * Deletes removed or replaced assets from Cloudinary by their delivery URLs.
 * Silently ignores non-Cloudinary URLs and never throws if Cloudinary cleanup fails transiently.
 */
export async function deleteCloudinaryAssets(urls: string[]): Promise<{
  deleted: number;
  failed: number;
  deletedIds: string[];
}> {
  if (!isCloudinaryConfigured() || urls.length === 0) {
    return { deleted: 0, failed: 0, deletedIds: [] };
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    return { deleted: 0, failed: 0, deletedIds: [] };
  }

  const publicIds = Array.from(
    new Set(
      urls
        .map((u) => extractCloudinaryPublicId(u))
        .filter((id): id is string => Boolean(id)),
    ),
  );

  if (publicIds.length === 0) {
    return { deleted: 0, failed: 0, deletedIds: [] };
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  let deleted = 0;
  let failed = 0;
  const deletedIds: string[] = [];

  const BATCH_SIZE = 5;
  for (let i = 0; i < publicIds.length; i += BATCH_SIZE) {
    const batch = publicIds.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (publicId) => {
        try {
          const res = (await cloudinary.uploader.destroy(publicId, {
            resource_type: 'image',
            invalidate: true,
          })) as { result?: string };
          if (res?.result === 'ok' || res?.result === 'not found') {
            return { publicId, ok: true };
          }
          return { publicId, ok: false };
        } catch {
          return { publicId, ok: false };
        }
      }),
    );
    for (const r of results) {
      if (r.ok) {
        deleted += 1;
        deletedIds.push(r.publicId);
      } else {
        failed += 1;
      }
    }
  }

  return { deleted, failed, deletedIds };
}
