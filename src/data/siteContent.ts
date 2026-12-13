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

export function createDefaultSiteContent(): SiteContent {
  return {
    heroWordmark: 'VOLKER SCHNÜTTGEN',
    heroRole: {
      en: 'SCULPTOR · NEW MEDIA ARTIST',
      pt: 'ESCULTOR · ARTISTA DE NOVOS MEDIA',
      de: 'BILDHAUER · MEDIENKÜNSTLER',
    },
    heroOrigin: {
      en: 'ATTENDORN, 1961 / SINTRA, PORTUGAL',
      pt: 'ATTENDORN, 1961 / SINTRA, PORTUGAL',
      de: 'ATTENDORN, 1961 / SINTRA, PORTUGAL',
    },
    practiceSubtitle: {
      en: 'Sculpture, installation, performance, engraving and new media across territory and space.',
      pt: 'Escultura, instalação, performance, gravura e novos media entre território e espaço.',
      de: 'Bildhauerei, Installation, Performance, Druckgrafik und neue Medien zwischen Territorium und Raum.',
    },
    practiceDisciplines: [
      {
        id: 'sculpture',
        code: 'M.01',
        title: {
          en: 'Sculpture',
          pt: 'Escultura',
          de: 'Bildhauerei',
        },
        description: {
          en: 'Works shaped primarily in oak and stone tied to territory. Minimalist in form and attentive to detail, each sculpture establishes a sign, marks place, and opens a symbolic space rooted in archaic figuration and dolmen geometry.',
          pt: 'Obras talhadas sobretudo em carvalho e pedra ligadas ao território. Minimalista na forma e atenta ao detalhe, cada escultura estabelece um signo, marca o lugar e abre um espaço simbólico enraizado na figuração arcaica e na geometria dos dólmenes.',
          de: 'Vorwiegend aus Eiche und Stein geformte Werke, die eng mit dem Territorium verbunden sind. Minimalistisch in der Form und aufmerksam im Detail setzt jede Skulptur ein Zeichen, markiert den Ort und öffnet einen symbolischen Raum zwischen archaischer Figuration und Dolmen-Geometrie.',
        },
        tags: {
          en: ['OAK WOOD', 'STONE', 'ARCHAIC FORM', 'SYMBOLIC SPACE'],
          pt: ['CARVALHO', 'PEDRA', 'FORMA ARCAICA', 'ESPAÇO SIMBÓLICO'],
          de: ['EICHENHOLZ', 'STEIN', 'ARCHAISCHE FORM', 'SYMBOLISCHER RAUM'],
        },
      },
      {
        id: 'installation',
        code: 'M.02',
        title: {
          en: 'Installation',
          pt: 'Instalação',
          de: 'Installation',
        },
        description: {
          en: 'Spatial ensembles where sculptural volumes structure an entire room or landscape, inviting discovery through scale, proportion, and quiet formal tension.',
          pt: 'Conjuntos espaciais onde os volumes escultóricos estruturam uma sala inteira ou paisagem, convidando à descoberta através da escala, proporção e tensão formal silenciosa.',
          de: 'Räumliche Ensembles, in denen skulpturale Volumen einen ganzen Raum oder eine Landschaft strukturieren und durch Maßstab, Proportion und ruhige formale Spannung zur Entdeckung einladen.',
        },
        tags: {
          en: ['SPATIAL DESIGN', 'SITE MARKING', 'PROPORTION', 'HABITAT'],
          pt: ['DESENHO ESPACIAL', 'MARCAÇÃO DE SÍTIO', 'PROPORÇÃO', 'HABITAT'],
          de: ['RAUMGESTALTUNG', 'ORTSMARKIERUNG', 'PROPORTION', 'HABITAT'],
        },
      },
      {
        id: 'performance',
        code: 'M.03',
        title: {
          en: 'Performance & Collaboration',
          pt: 'Performance & Colaboração',
          de: 'Performance & Kooperation',
        },
        description: {
          en: 'Cross-disciplinary productions uniting sculpture with choreography and sound—exemplified by Habitat (2010), co-produced with dance collective LaborGras at Radialsystem V, Berlin.',
          pt: 'Produções interdisciplinares que unem escultura, coreografia e som — exemplificadas por Habitat (2010), coproduzida com o coletivo de dança LaborGras no Radialsystem V, Berlim.',
          de: 'Interdisziplinäre Produktionen, die Skulptur mit Choreografie und Klang verbinden – exemplarisch in Habitat (2010), koproduziert mit dem Tanzkollektiv LaborGras im Radialsystem V, Berlin.',
        },
        tags: {
          en: ['LABORGRAS', 'DANCE', 'SOUNDSCAPE', 'RADIALSYSTEM V'],
          pt: ['LABORGRAS', 'DANÇA', 'PAISAGEM SONORA', 'RADIALSYSTEM V'],
          de: ['LABORGRAS', 'TANZ', 'KLANGRAUM', 'RADIALSYSTEM V'],
        },
      },
      {
        id: 'engraving',
        code: 'M.04',
        title: {
          en: 'Engraving',
          pt: 'Gravura',
          de: 'Druckgrafik / Gravur',
        },
        description: {
          en: 'Grounded in his studies of sculpture and engraving begun in 1982 at the Bremen University of Arts, carrying precision of line, incision, and surface discipline.',
          pt: 'Baseada nos seus estudos de escultura e gravura iniciados em 1982 na Universidade das Artes de Bremen, mantendo rigor de linha, incisão e disciplina de superfície.',
          de: 'Verwurzelt in seinem ab 1982 an der Hochschule für Künste Bremen begonnenen Studium der Bildhauerei und Grafik, geprägt von präziser Linienführung, Einschnitt und Oberflächendisziplin.',
        },
        tags: {
          en: ['BREMEN 1982', 'INCISION', 'SURFACE', 'PRINTMAKING'],
          pt: ['BREMEN 1982', 'INCISÃO', 'SUPERFÍCIE', 'GRAVURA'],
          de: ['BREMEN 1982', 'EINSCHNITT', 'OBERFLÄCHE', 'DRUCKGRAFIK'],
        },
      },
      {
        id: 'new-media',
        code: 'M.05',
        title: {
          en: 'New Media',
          pt: 'Novos Media',
          de: 'Neue Medien',
        },
        description: {
          en: 'Interactive systems and time-based works informed by his 2004 Calouste Gulbenkian Foundation scholarship in Berlin and his 2008 Master Degree in Media Art at FBAUP.',
          pt: 'Sistemas interativos e obras baseadas no tempo, informadas pela bolsa da Fundação Calouste Gulbenkian em Berlim (2004) e pelo Mestrado em Arte Multimédia na FBAUP (2008).',
          de: 'Interaktive Systeme und zeitbasierte Arbeiten, geprägt durch das Stipendium der Stiftung Calouste Gulbenkian in Berlin (2004) und seinen Master in Medienkunst an der FBAUP (2008).',
        },
        tags: {
          en: ['MEDIA ART', 'FBAUP 2008', 'BERLIN 2004', 'INTERACTIVE'],
          pt: ['ARTE MULTIMÉDIA', 'FBAUP 2008', 'BERLIM 2004', 'INTERATIVO'],
          de: ['MEDIENKUNST', 'FBAUP 2008', 'BERLIN 2004', 'INTERAKTIV'],
        },
      },
    ],
    biographySubtitle: {
      en: 'Sintra, Portugal since 1993.',
      pt: 'Sintra, Portugal desde 1993.',
      de: 'Seit 1993 in Sintra, Portugal.',
    },
    biographyStatement: {
      en: 'Born in Attendorn, Germany, in 1961, Volker Schnüttgen began studying sculpture and engraving at the Bremen University of Arts in 1982 and completed his Master Degree in Media Art at FBAUP in 2008. Recipient of a Portuguese Ministry of Foreign Affairs grant (1992), the Culture Award from the Council of Olpe (1999), a Calouste Gulbenkian Foundation scholarship in Berlin (2004) and the Capital Berlin Cultural Fund (2010), he lives and works permanently in Sintra since 1993.',
      pt: 'Nascido em Attendorn, Alemanha, em 1961, Volker Schnüttgen iniciou estudos de escultura e gravura na Universidade das Artes de Bremen em 1982 e concluiu o Mestrado em Arte Multimédia na FBAUP em 2008. Bolseiro do Ministério dos Negócios Estrangeiros português (1992), distinguido com o Prémio de Cultura do Conselho de Olpe (1999), bolseiro da Fundação Calouste Gulbenkian em Berlim (2004) e apoiado pelo Capital Berlin Cultural Fund (2010), vive e trabalha permanentemente em Sintra desde 1993.',
      de: '1961 in Attendorn, Deutschland, geboren, begann Volker Schnüttgen 1982 das Studium der Bildhauerei und Grafik an der Hochschule für Künste Bremen und schloss 2008 den Master in Medienkunst an der FBAUP ab. Ausgezeichnet mit einem Stipendium des portugiesischen Außenministeriums (1992), dem Kulturpreis des Kreises Olpe (1999), einem Stipendium der Stiftung Calouste Gulbenkian in Berlin (2004) sowie der Förderung durch den Hauptstadtkulturfonds Berlin (2010), lebt und arbeitet er seit 1993 dauerhaft in Sintra.',
    },
    biographyVideoId: 'aLr3nrqZ9jE',
    biographyVideoStart: 1667,
    biographyCaption: {
      en: 'SINTRA STUDIO — SPATIAL STUDY & ARCHIVE',
      pt: 'ESTÚDIO DE SINTRA — ESTUDO ESPACIAL & ARQUIVO',
      de: 'ATELIER SINTRA — RAUMSTUDIE & ARCHIV',
    },
    biographyStats: [
      {
        value: '1961',
        label: {
          en: 'BORN IN ATTENDORN, GERMANY',
          pt: 'NASCIDO EM ATTENDORN, ALEMANHA',
          de: 'GEBOREN IN ATTENDORN, DEUTSCHLAND',
        },
      },
      {
        value: '1993',
        label: {
          en: 'LIVING & WORKING IN SINTRA',
          pt: 'A VIVER E TRABALHAR EM SINTRA',
          de: 'LEBT & ARBEITET IN SINTRA',
        },
      },
      {
        value: '2010–16',
        label: {
          en: 'SCULPTURE PROFESSOR AT FBAUP',
          pt: 'PROFESSOR DE ESCULTURA NA FBAUP',
          de: 'DOZENT FÜR BILDHAUEREI AN DER FBAUP',
        },
      },
      {
        value: '1986',
        unit: '+',
        label: {
          en: 'EXHIBITIONS & CONTESTS SINCE',
          pt: 'EXPOSIÇÕES & CONCURSOS DESDE',
          de: 'AUSSTELLUNGEN & WETTBEWERBE SEIT',
        },
      },
    ],
    contactEmail: 'mail@volker-schnuettgen.com',
    contactStudioName: '[STUDIO]',
    contactStudioLocation: 'Sintra, Portugal',
  };
}
