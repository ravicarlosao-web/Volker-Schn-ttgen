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

export interface StaticBiographyContent {
  biographySubtitle: LocalizedText;
  biographyStatement: LocalizedText;
  biographyVideoId: string;
  biographyVideoStart: number;
  biographyCaption: LocalizedText;
  biographyStats: SiteStatItem[];
}

export const STATIC_BIOGRAPHY_CONTENT: StaticBiographyContent = {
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

function hasAnyLocalizedText(field: LocalizedText | undefined): boolean {
  if (!field) return false;
  return Boolean(field.en?.trim() || field.pt?.trim() || field.de?.trim());
}

export function resolveBiographyContent(
  siteContent?: Partial<SiteContent> | null,
): StaticBiographyContent {
  const customSubtitle = hasAnyLocalizedText(siteContent?.biographySubtitle)
    ? (siteContent!.biographySubtitle as LocalizedText)
    : STATIC_BIOGRAPHY_CONTENT.biographySubtitle;

  const customStatement = hasAnyLocalizedText(siteContent?.biographyStatement)
    ? (siteContent!.biographyStatement as LocalizedText)
    : STATIC_BIOGRAPHY_CONTENT.biographyStatement;

  const customCaption = hasAnyLocalizedText(siteContent?.biographyCaption)
    ? (siteContent!.biographyCaption as LocalizedText)
    : STATIC_BIOGRAPHY_CONTENT.biographyCaption;

  const customStats =
    Array.isArray(siteContent?.biographyStats) &&
    siteContent!.biographyStats.length > 0
      ? siteContent!.biographyStats
      : STATIC_BIOGRAPHY_CONTENT.biographyStats;

  const customVideoId = siteContent?.biographyVideoId?.trim() || '';
  const extractedCustomId = customVideoId
    ? extractYouTubeVideoId(customVideoId) || customVideoId
    : '';
  const resolvedVideoId =
    extractedCustomId || STATIC_BIOGRAPHY_CONTENT.biographyVideoId;
  const rawCustomStart = Math.max(
    0,
    Math.round(siteContent?.biographyVideoStart ?? 0),
  );
  const resolvedVideoStart =
    extractedCustomId && extractedCustomId !== STATIC_BIOGRAPHY_CONTENT.biographyVideoId
      ? rawCustomStart
      : rawCustomStart > 0
        ? rawCustomStart
        : STATIC_BIOGRAPHY_CONTENT.biographyVideoStart;

  return {
    biographySubtitle: customSubtitle,
    biographyStatement: customStatement,
    biographyVideoId: resolvedVideoId,
    biographyVideoStart: resolvedVideoStart,
    biographyCaption: customCaption,
    biographyStats: customStats,
  };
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
