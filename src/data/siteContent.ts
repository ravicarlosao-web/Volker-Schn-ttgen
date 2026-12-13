export interface LocalizedText {
  en: string;
  pt: string;
  de: string;
}

export interface LocalizedTags {
  en: string[];
  pt: string[];
  de: string[];
}

export interface SiteDisciplineItem {
  id: string;
  code: string;
  title: LocalizedText;
  description: LocalizedText;
  tags: LocalizedTags;
}

export interface SiteStatItem {
  value: string;
  unit?: string;
  label: LocalizedText;
}

export interface SiteContent {
  heroWordmark: string;
  heroRole: LocalizedText;
  heroOrigin: LocalizedText;
  practiceSubtitle: LocalizedText;
  practiceDisciplines: SiteDisciplineItem[];
  biographySubtitle: LocalizedText;
  biographyStatement: LocalizedText;
  biographyVideoId: string;
  biographyVideoStart: number;
  biographyCaption: LocalizedText;
  biographyStats: SiteStatItem[];
  contactEmail: string;
  contactStudioName: string;
  contactStudioLocation: string;
}

export type ContentLanguage = 'en' | 'pt' | 'de';

export function pickLocalizedText(
  field: LocalizedText | undefined,
  lang: ContentLanguage,
): string {
  if (!field) return '';
  const candidate = field[lang]?.trim();
  if (candidate) return candidate;
  return field.en?.trim() || '';
}

export function pickLocalizedTags(
  field: LocalizedTags | undefined,
  lang: ContentLanguage,
): string[] {
  if (!field) return [];
  const candidate = Array.isArray(field[lang]) ? field[lang].filter(Boolean) : [];
  if (candidate.length > 0) return candidate;
  return Array.isArray(field.en) ? field.en.filter(Boolean) : [];
}

export function extractYouTubeVideoId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const seg = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(seg)) return seg;
    }
    if (
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtube-nocookie.com' ||
      host.endsWith('.youtube-nocookie.com')
    ) {
      const vParam = parsed.searchParams.get('v') || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    // Not a URL; return empty if invalid
  }
  return '';
}

export function createEmptySiteContent(): SiteContent {
  return {
    heroWordmark: '',
    heroRole: { en: '', pt: '', de: '' },
    heroOrigin: { en: '', pt: '', de: '' },
    practiceSubtitle: { en: '', pt: '', de: '' },
    practiceDisciplines: [],
    biographySubtitle: { en: '', pt: '', de: '' },
    biographyStatement: { en: '', pt: '', de: '' },
    biographyVideoId: '',
    biographyVideoStart: 0,
    biographyCaption: { en: '', pt: '', de: '' },
    biographyStats: [],
    contactEmail: '',
    contactStudioName: '',
    contactStudioLocation: '',
  };
}
