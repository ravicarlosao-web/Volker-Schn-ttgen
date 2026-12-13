import {
  type FloorItem,
  type JournalEntry,
  type PortfolioCategoryItem,
} from '../data/formtectureData.ts';
import type { Language } from './LanguageContext.tsx';

export interface UIStrings {
  sidebar: {
    ariaNav: string;
    ariaHome: string;
    elevation: string;
    floors: Record<FloorItem['id'], string>;
  };
  portfolio: {
    eyebrow: string;
    title: string;
    subtitle: string;
    allWorksBtn: string;
    catalogueEyebrow: string;
    catalogueSubtitle: string;
    filters: {
      ALL: string;
    };
  };
  projectDetail: {
    location: string;
    year: string;
    typology: string;
    medium: string;
    context: string;
    sectionLabel: string;
    approachLabel: string;
    approachHeading: string;
    approachSubtitle: string;
    nextWork: string;
    allWorks: string;
    typologyValues: Record<'SCULPTURE' | 'INSTALLATION' | 'SITE & PUBLIC' | 'SERIES', string>;
    gallery: {
      open3d: string;
      prevPhoto: string;
      nextPhoto: string;
      clickCenterHint: string;
      carouselCenterHint: string;
      backTo3d: string;
      zoomIn: string;
      zoomOut: string;
      resetZoom: string;
      closeGallery: string;
      plateLabel: string;
      inspectDetail: string;
    };
  };
  practice: {
    eyebrow: string;
    title: string;
  };
  studio: {
    eyebrow: string;
    title: string;
    groundFloor: string;
    openShuttersAria: string;
    closeShuttersAria: string;
  };
  journal: {
    eyebrow: string;
    title: string;
    subtitle: string;
    allEntriesBtn: string;
    nextEntry: string;
    allEntriesLink: string;
    categories: Record<JournalEntry['category'], string>;
  };
  contact: {
    eyebrow: string;
    title: string;
    subtitle: string;
    form: {
      nameLabel: string;
      namePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      orgLabel: string;
      orgPlaceholder: string;
      locationLabel: string;
      locationPlaceholder: string;
      subjectLabel: string;
      subjectOptions: string[];
      scopeLabel: string;
      scopeOptions: string[];
      messageLabel: string;
      messagePlaceholder: string;
      submitBtn: string;
      confirmedTitle: string;
      confirmedBody: (name: string, subject: string) => string;
      newEnquiryBtn: string;
    };
    directContact: string;
    copiedLabel: string;
    studioLabel: string;
    representationLabel: string;
    representationRole: string;
    privacy: string;
    adminPortal: string;
    copyright: string;
  };
  modals: {
    close: string;
    archiveEyebrow: string;
    archiveTitle: string;
    archiveSubtitle: string;
    recordsCount: (n: number) => string;
    filterAll: string;
    filterExhibition: string;
    filterPublication: string;
    enquiryDialogTitle: string;
    enquiryEyebrow: string;
    enquiryTitle: string;
    enquiryMeta: string;
    enquiryPreparedTitle: string;
    enquiryPreparedBody: (name: string, subject: string) => string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    subjectLabel: string;
    subjectOptions: string[];
    messageLabel: string;
    messagePlaceholder: string;
    sendBtn: string;
    privacyTitle: string;
    privacyEyebrow: string;
    privacyBody1: string;
    privacyBody2: string;
  };
}

export const UI_TRANSLATIONS: Record<Language, UIStrings> = {
  en: {
    sidebar: {
      ariaNav: 'Portfolio section navigation',
      ariaHome: 'Return to Index',
      elevation: 'ELEVATION',
      floors: {
        index: 'INDEX',
        projects: 'PORTFOLIO',
        practice: 'PRACTICE',
        studio: 'BIOGRAPHY',
        journal: 'JOURNAL',
        contact: 'CONTACT',
      },
    },
    portfolio: {
      eyebrow: 'INDEX — PORTFOLIO',
      title: 'Portfolio',
      subtitle: 'Select a category to browse published works.',
      allWorksBtn: 'ALL WORKS',
      catalogueEyebrow: 'PORTFOLIO — WORKS',
      catalogueSubtitle:
        'Browse works across the portfolio catalogue. Select any work to open its full record.',
      filters: {
        ALL: 'ALL',
      },
    },
    projectDetail: {
      location: 'LOCATION',
      year: 'YEAR',
      typology: 'TYPOLOGY',
      medium: 'MEDIUM',
      context: 'CONTEXT',
      sectionLabel: 'SECTION A–A',
      approachLabel: 'APPROACH',
      approachHeading: 'Material, form, space',
      approachSubtitle: 'How the work is structured, in three notes.',
      nextWork: 'Next work',
      allWorks: 'All works',
      typologyValues: {
        SCULPTURE: 'SCULPTURE',
        INSTALLATION: 'INSTALLATION',
        'SITE & PUBLIC': 'SITE & PUBLIC',
        SERIES: 'SERIES',
      },
      gallery: {
        open3d: '3D GALLERY',
        prevPhoto: 'Previous photograph',
        nextPhoto: 'Next photograph',
        clickCenterHint: 'CLICK CENTER FOR 3D GALLERY',
        carouselCenterHint: 'CLICK CENTER FRAME TO INSPECT',
        backTo3d: 'BACK TO 3D GALLERY',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        resetZoom: 'Reset zoom',
        closeGallery: 'CLOSE',
        plateLabel: 'PLATE',
        inspectDetail: 'INSPECT',
      },
    },
    practice: {
      eyebrow: 'FLOOR M — PRACTICE',
      title: 'Practice',
    },
    studio: {
      eyebrow: 'FLOOR 00 — BIOGRAPHY',
      title: 'Biography',
      groundFloor: 'GROUND FLOOR',
      openShuttersAria: 'Open studio archive shutters',
      closeShuttersAria: 'Close studio archive shutters',
    },
    journal: {
      eyebrow: 'FLOOR B1 — EXHIBITIONS & PUBLICATIONS',
      title: 'Exhibitions',
      subtitle: 'Selected curatorial exhibitions, dialogues and monograph publications.',
      allEntriesBtn: 'ALL EXHIBITIONS & BOOKS',
      nextEntry: 'Next entry',
      allEntriesLink: 'All entries',
      categories: {
        EXHIBITION: 'EXHIBITION',
        PUBLICATION: 'PUBLICATION',
      },
    },
    contact: {
      eyebrow: 'FLOOR B2 — CONTACT',
      title: 'Contact & Studio',
      subtitle:
        'For exhibition proposals, institutional commissions and curatorial enquiries.',
      form: {
        nameLabel: 'NAME *',
        namePlaceholder: 'Your full name',
        emailLabel: 'EMAIL *',
        emailPlaceholder: 'name@institution.org',
        orgLabel: 'ORGANISATION',
        orgPlaceholder: 'Gallery, museum or institution',
        locationLabel: 'LOCATION',
        locationPlaceholder: 'City, country',
        subjectLabel: 'ENQUIRY SUBJECT',
        subjectOptions: [
          'Exhibition / Curatorial',
          'Public / Site Commission',
          'Gallery & Acquisition',
          'Publication / Press',
        ],
        scopeLabel: 'CONTEXT',
        scopeOptions: [
          'Not specified yet',
          'Upcoming exhibition',
          'Institutional archive',
          'Studio visit',
        ],
        messageLabel: 'ABOUT YOUR ENQUIRY *',
        messagePlaceholder:
          'Exhibition details, site context, timeline or curatorial notes.',
        submitBtn: 'SEND ENQUIRY',
        confirmedTitle: 'Enquiry prepared',
        confirmedBody: (name, subject) =>
          `Thank you, ${name}. Your ${subject.toLowerCase()} note has been submitted to the studio.`,
        newEnquiryBtn: 'NEW ENQUIRY',
      },
      directContact: 'DIRECT CONTACT',
      copiedLabel: 'COPIED',
      studioLabel: 'STUDIO',
      representationLabel: 'REPRESENTATION',
      representationRole: 'Gallery Representation',
      privacy: 'PRIVACY',
      adminPortal: 'ADMIN STUDIO',
      copyright: '© STUDIO ARCHIVE',
    },
    modals: {
      close: 'CLOSE',
      archiveEyebrow: 'FLOOR B1 — EXHIBITIONS & MONOGRAPH',
      archiveTitle: 'Exhibitions & Publications',
      archiveSubtitle: 'Curatorial projects and published documentation.',
      recordsCount: (n) => `${n} RECORDS`,
      filterAll: 'ALL',
      filterExhibition: 'EXHIBITION',
      filterPublication: 'PUBLICATION',
      enquiryDialogTitle: 'Studio Enquiry',
      enquiryEyebrow: 'FLOOR B2 — STUDIO CONTACT',
      enquiryTitle: 'Send an Enquiry',
      enquiryMeta: 'Direct studio correspondence.',
      enquiryPreparedTitle: 'Enquiry submitted',
      enquiryPreparedBody: (name, subject) =>
        `Thank you, ${name}. Your ${subject.toLowerCase()} message has been submitted.`,
      nameLabel: 'NAME / INSTITUTION *',
      namePlaceholder: 'Your name or institution',
      emailLabel: 'EMAIL ADDRESS *',
      emailPlaceholder: 'name@institution.org',
      subjectLabel: 'SUBJECT',
      subjectOptions: [
        'Exhibition / Curatorial',
        'Public / Site Commission',
        'Gallery & Acquisition',
        'Publication / Press',
      ],
      messageLabel: 'MESSAGE *',
      messagePlaceholder:
        'Write your enquiry regarding exhibitions, works or studio visits.',
      sendBtn: 'SEND MESSAGE',
      privacyTitle: 'Privacy Notice',
      privacyEyebrow: 'FLOOR B2 — LEGAL NOTICE',
      privacyBody1:
        'This portfolio presents documented works, exhibitions, and studio archive records.',
      privacyBody2:
        'Contact details submitted via enquiry are used solely to respond to curatorial, institutional or gallery correspondence.',
    },
  },

  pt: {
    sidebar: {
      ariaNav: 'Navegação por secções do portfólio',
      ariaHome: 'Voltar ao Índice',
      elevation: 'ELEVAÇÃO',
      floors: {
        index: 'ÍNDICE',
        projects: 'PORTFOLIO',
        practice: 'PRÁTICA',
        studio: 'BIOGRAFIA',
        journal: 'EXPOSIÇÕES',
        contact: 'CONTACTO',
      },
    },
    portfolio: {
      eyebrow: 'ÍNDICE — PORTFÓLIO',
      title: 'Portfólio',
      subtitle: 'Selecione uma categoria para explorar as obras publicadas.',
      allWorksBtn: 'TODAS AS OBRAS',
      catalogueEyebrow: 'PORTFÓLIO — OBRAS',
      catalogueSubtitle:
        'Explore as obras publicadas no catálogo. Selecione qualquer obra para abrir o registo completo.',
      filters: {
        ALL: 'TODAS',
      },
    },
    projectDetail: {
      location: 'LOCALIZAÇÃO',
      year: 'ANO',
      typology: 'TIPOLOGIA',
      medium: 'MEIO',
      context: 'CONTEXTO',
      sectionLabel: 'SECÇÃO A–A',
      approachLabel: 'ABORDAGEM',
      approachHeading: 'Matéria, forma, espaço',
      approachSubtitle: 'Como a obra se estrutura, em três notas.',
      nextWork: 'Próxima obra',
      allWorks: 'Todas as obras',
      typologyValues: {
        SCULPTURE: 'ESCULTURA',
        INSTALLATION: 'INSTALAÇÃO',
        'SITE & PUBLIC': 'SÍTIO & PÚBLICA',
        SERIES: 'SÉRIE',
      },
      gallery: {
        open3d: 'GALERIA 3D',
        prevPhoto: 'Fotografia anterior',
        nextPhoto: 'Próxima fotografia',
        clickCenterHint: 'CLIQUE NO CENTRO PARA GALERIA 3D',
        carouselCenterHint: 'CLIQUE NO CENTRO PARA VER MELHOR',
        backTo3d: 'VOLTAR À GALERIA 3D',
        zoomIn: 'Ampliar',
        zoomOut: 'Reduzir',
        resetZoom: 'Repor ampliação',
        closeGallery: 'FECHAR',
        plateLabel: 'PRANCHA',
        inspectDetail: 'VER MELHOR',
      },
    },
    practice: {
      eyebrow: 'PISO M — PRÁTICA',
      title: 'Prática',
    },
    studio: {
      eyebrow: 'PISO 00 — BIOGRAFIA',
      title: 'Biografia',
      groundFloor: 'PISO TÉRREO',
      openShuttersAria: 'Abrir painéis do arquivo de estúdio',
      closeShuttersAria: 'Fechar painéis do arquivo de estúdio',
    },
    journal: {
      eyebrow: 'PISO B1 — EXPOSIÇÕES & PUBLICAÇÕES',
      title: 'Exposições',
      subtitle: 'Exposições curatoriais selecionadas, diálogos e publicações monográficas.',
      allEntriesBtn: 'TODAS AS EXPOSIÇÕES E LIVROS',
      nextEntry: 'Próxima entrada',
      allEntriesLink: 'Todas as entradas',
      categories: {
        EXHIBITION: 'EXPOSIÇÃO',
        PUBLICATION: 'PUBLICAÇÃO',
      },
    },
    contact: {
      eyebrow: 'PISO B2 — CONTACTO',
      title: 'Contacto & Estúdio',
      subtitle:
        'Para propostas de exposição, encomendas institucionais e contactos curatoriais.',
      form: {
        nameLabel: 'NOME *',
        namePlaceholder: 'O seu nome completo',
        emailLabel: 'EMAIL *',
        emailPlaceholder: 'nome@instituicao.org',
        orgLabel: 'INSTITUIÇÃO',
        orgPlaceholder: 'Galeria, museu ou entidade',
        locationLabel: 'LOCALIZAÇÃO',
        locationPlaceholder: 'Cidade, país',
        subjectLabel: 'ASSUNTO',
        subjectOptions: [
          'Exposição / Curadoria',
          'Encomenda Pública / Sítio',
          'Galeria & Aquisição',
          'Publicação / Imprensa',
        ],
        scopeLabel: 'CONTEXTO',
        scopeOptions: [
          'Ainda por definir',
          'Próxima exposição',
          'Arquivo institucional',
          'Visita ao estúdio',
        ],
        messageLabel: 'SOBRE O PEDIDO *',
        messagePlaceholder:
          'Detalhes da exposição, contexto do espaço, prazos ou notas curatoriais.',
        submitBtn: 'ENVIAR PEDIDO',
        confirmedTitle: 'Pedido enviado',
        confirmedBody: (name, subject) =>
          `Obrigado, ${name}. A sua nota sobre ${subject.toLowerCase()} foi enviada ao estúdio.`,
        newEnquiryBtn: 'NOVO PEDIDO',
      },
      directContact: 'CONTACTO DIRETO',
      copiedLabel: 'COPIADO',
      studioLabel: 'ESTÚDIO',
      representationLabel: 'REPRESENTAÇÃO',
      representationRole: 'Representação de Galeria',
      privacy: 'PRIVACIDADE',
      adminPortal: 'ESTÚDIO ADMIN',
      copyright: '© ARQUIVO DE ESTÚDIO',
    },
    modals: {
      close: 'FECHAR',
      archiveEyebrow: 'PISO B1 — EXPOSIÇÕES & MONOGRAFIA',
      archiveTitle: 'Exposições & Publicações',
      archiveSubtitle: 'Projetos curatoriais e documentação publicada.',
      recordsCount: (n) => `${n} REGISTOS`,
      filterAll: 'TODAS',
      filterExhibition: 'EXPOSIÇÃO',
      filterPublication: 'PUBLICAÇÃO',
      enquiryDialogTitle: 'Contacto de Estúdio',
      enquiryEyebrow: 'PISO B2 — CONTACTO',
      enquiryTitle: 'Enviar Pedido',
      enquiryMeta: 'Contacto direto com o estúdio.',
      enquiryPreparedTitle: 'Pedido enviado',
      enquiryPreparedBody: (name, subject) =>
        `Obrigado, ${name}. A sua mensagem sobre ${subject.toLowerCase()} foi enviada.`,
      nameLabel: 'NOME / INSTITUIÇÃO *',
      namePlaceholder: 'O seu nome ou instituição',
      emailLabel: 'ENDEREÇO DE EMAIL *',
      emailPlaceholder: 'nome@instituicao.org',
      subjectLabel: 'ASSUNTO',
      subjectOptions: [
        'Exposição / Curadoria',
        'Encomenda Pública / Sítio',
        'Galeria & Aquisição',
        'Publicação / Imprensa',
      ],
      messageLabel: 'MENSAGEM *',
      messagePlaceholder:
        'Escreva o seu pedido relativo a exposições, obras ou visitas ao estúdio.',
      sendBtn: 'ENVIAR MENSAGEM',
      privacyTitle: 'Nota de Privacidade',
      privacyEyebrow: 'PISO B2 — AVISO LEGAL',
      privacyBody1:
        'Este portfólio apresenta obras documentadas, exposições e arquivo de estúdio.',
      privacyBody2:
        'Os dados de contacto submetidos através de pedido são utilizados exclusivamente para responder a correspondência curatorial, institucional ou de galeria.',
    },
  },

  de: {
    sidebar: {
      ariaNav: 'Navigation der Portfolio-Bereiche',
      ariaHome: 'Zurück zum Index',
      elevation: 'HÖHE',
      floors: {
        index: 'INDEX',
        projects: 'PORTFOLIO',
        practice: 'PRAXIS',
        studio: 'BIOGRAFIE',
        journal: 'JOURNAL',
        contact: 'KONTAKT',
      },
    },
    portfolio: {
      eyebrow: 'INDEX — PORTFOLIO',
      title: 'Portfolio',
      subtitle: 'Wählen Sie eine Kategorie, um veröffentlichte Werke anzuzeigen.',
      allWorksBtn: 'ALLE WERKE',
      catalogueEyebrow: 'PORTFOLIO — WERKE',
      catalogueSubtitle:
        'Durchsuchen Sie die veröffentlichten Werke im Katalog. Wählen Sie ein Werk für die vollständige Dokumentation.',
      filters: {
        ALL: 'ALLE',
      },
    },
    projectDetail: {
      location: 'ORT',
      year: 'JAHR',
      typology: 'TYPOLOGIE',
      medium: 'MEDIUM',
      context: 'KONTEXT',
      sectionLabel: 'SCHNITT A–A',
      approachLabel: 'ANSATZ',
      approachHeading: 'Material, Form, Raum',
      approachSubtitle: 'Wie die Arbeit aufgebaut ist, in drei Notizen.',
      nextWork: 'Nächstes Werk',
      allWorks: 'Alle Werke',
      typologyValues: {
        SCULPTURE: 'SKULPTUR',
        INSTALLATION: 'INSTALLATION',
        'SITE & PUBLIC': 'ORT & ÖFFENTLICH',
        SERIES: 'SERIE',
      },
      gallery: {
        open3d: '3D-GALERIE',
        prevPhoto: 'Vorherige Aufnahme',
        nextPhoto: 'Nächste Aufnahme',
        clickCenterHint: 'MITTE FÜR 3D-GALERIE ANKLICKEN',
        carouselCenterHint: 'MITTE FÜR DETAILANSICHT ANKLICKEN',
        backTo3d: 'ZURÜCK ZUR 3D-GALERIE',
        zoomIn: 'Vergrößern',
        zoomOut: 'Verkleinern',
        resetZoom: 'Zurücksetzen',
        closeGallery: 'SCHLIESSEN',
        plateLabel: 'TAFEL',
        inspectDetail: 'DETAILANSICHT',
      },
    },
    practice: {
      eyebrow: 'EBENE M — PRAXIS',
      title: 'Praxis',
    },
    studio: {
      eyebrow: 'EBENE 00 — BIOGRAFIE',
      title: 'Biografie',
      groundFloor: 'ERDGESCHOSS',
      openShuttersAria: 'Atelier-Archivblenden öffnen',
      closeShuttersAria: 'Atelier-Archivblenden schließen',
    },
    journal: {
      eyebrow: 'EBENE B1 — AUSSTELLUNGEN & PUBLIKATIONEN',
      title: 'Ausstellungen',
      subtitle: 'Ausgewählte kuratorische Ausstellungen, Dialoge und Monografien.',
      allEntriesBtn: 'ALLE AUSSTELLUNGEN & BÜCHER',
      nextEntry: 'Nächster Beitrag',
      allEntriesLink: 'Alle Beiträge',
      categories: {
        EXHIBITION: 'AUSSTELLUNG',
        PUBLICATION: 'PUBLIKATION',
      },
    },
    contact: {
      eyebrow: 'EBENE B2 — KONTAKT',
      title: 'Kontakt & Atelier',
      subtitle:
        'Für Ausstellungsprojekte, institutionelle Aufträge und kuratorische Anfragen.',
      form: {
        nameLabel: 'NAME *',
        namePlaceholder: 'Ihr vollständiger Name',
        emailLabel: 'E-MAIL *',
        emailPlaceholder: 'name@institution.org',
        orgLabel: 'INSTITUTION',
        orgPlaceholder: 'Galerie, Museum oder Institution',
        locationLabel: 'ORT',
        locationPlaceholder: 'Stadt, Land',
        subjectLabel: 'THEMA DER ANFRAGE',
        subjectOptions: [
          'Ausstellung / Kuration',
          'Kunst im öffentlichen Raum',
          'Galerie & Erwerb',
          'Publikation / Presse',
        ],
        scopeLabel: 'KONTEXT',
        scopeOptions: [
          'Noch offen',
          'Geplante Ausstellung',
          'Institutionelles Archiv',
          'Atelierbesuch',
        ],
        messageLabel: 'ZU IHRER ANFRAGE *',
        messagePlaceholder:
          'Angaben zur Ausstellung, zum Ort, Zeitrahmen oder kuratorische Notizen.',
        submitBtn: 'ANFRAGE SENDEN',
        confirmedTitle: 'Anfrage gesendet',
        confirmedBody: (name, subject) =>
          `Vielen Dank, ${name}. Ihre Anfrage zum Thema ${subject.toLowerCase()} wurde an das Atelier übermittelt.`,
        newEnquiryBtn: 'NEUE ANFRAGE',
      },
      directContact: 'DIREKTKONTAKT',
      copiedLabel: 'KOPIERT',
      studioLabel: 'ATELIER',
      representationLabel: 'VERTRETUNG',
      representationRole: 'Galerievertretung',
      privacy: 'DATENSCHUTZ',
      adminPortal: 'ADMIN-BEREICH',
      copyright: '© ATELIERARCHIV',
    },
    modals: {
      close: 'SCHLIESSEN',
      archiveEyebrow: 'EBENE B1 — AUSSTELLUNGEN & MONOGRAFIE',
      archiveTitle: 'Ausstellungen & Publikationen',
      archiveSubtitle: 'Kuratorische Projekte und dokumentierte Publikationen.',
      recordsCount: (n) => `${n} EINTRÄGE`,
      filterAll: 'ALLE',
      filterExhibition: 'AUSSTELLUNG',
      filterPublication: 'PUBLIKATION',
      enquiryDialogTitle: 'Atelier-Anfrage',
      enquiryEyebrow: 'EBENE B2 — KONTAKT',
      enquiryTitle: 'Anfrage senden',
      enquiryMeta: 'Direkter Atelierkontakt.',
      enquiryPreparedTitle: 'Anfrage gesendet',
      enquiryPreparedBody: (name, subject) =>
        `Vielen Dank, ${name}. Ihre Nachricht zum Thema ${subject.toLowerCase()} wurde gesendet.`,
      nameLabel: 'NAME / INSTITUTION *',
      namePlaceholder: 'Ihr Name oder Ihre Institution',
      emailLabel: 'E-MAIL-ADRESSE *',
      emailPlaceholder: 'name@institution.org',
      subjectLabel: 'BETREFF',
      subjectOptions: [
        'Ausstellung / Kuration',
        'Kunst im öffentlichen Raum',
        'Galerie & Erwerb',
        'Publikation / Presse',
      ],
      messageLabel: 'NACHRICHT *',
      messagePlaceholder:
        'Schreiben Sie Ihre Anfrage zu Ausstellungen, Werken oder Atelierbesuchen.',
      sendBtn: 'NACHRICHT SENDEN',
      privacyTitle: 'Datenschutzhinweis',
      privacyEyebrow: 'EBENE B2 — RECHTLICHER HINWEIS',
      privacyBody1:
        'Dieses Portfolio präsentiert dokumentierte Werke, Ausstellungen und das Atelierarchiv.',
      privacyBody2:
        'Über das Kontaktformular übermittelte Angaben werden ausschließlich zur Beantwortung kuratorischer, institutioneller oder galeristischer Anfragen verwendet.',
    },
  },
};

export function getLocalizedCategory(
  category: PortfolioCategoryItem,
  language: Language,
  _staticCodePurged = true,
): PortfolioCategoryItem {
  if (language === 'en') return category;

  const dbLoc =
    language === 'pt' || language === 'de'
      ? category.translations?.[language]
      : undefined;

  if (!dbLoc) return category;

  const pickField = (dbVal: string | undefined, liveVal: string): string => {
    if (dbVal && dbVal.trim()) return dbVal.trim();
    return liveVal;
  };

  return {
    ...category,
    title: pickField(dbLoc.title, category.title),
    categoryLine: pickField(dbLoc.categoryLine, category.categoryLine),
    metaLine: pickField(dbLoc.metaLine, category.metaLine),
  };
}

export function getCategoryFilterLabel(
  categoryId: string,
  language: Language,
  fallbackTitle?: string,
  category?: PortfolioCategoryItem,
  _staticCodePurged = true,
): string {
  if (categoryId === 'ALL') {
    return UI_TRANSLATIONS[language].portfolio.filters.ALL;
  }

  if (language === 'pt' || language === 'de') {
    const dbTitle = category?.translations?.[language]?.title;
    if (dbTitle && dbTitle.trim()) {
      return dbTitle.trim().toUpperCase();
    }
  }

  return (fallbackTitle || category?.title || categoryId).toUpperCase();
}

export function getLocalizedJournalEntry(
  entry: JournalEntry,
  language: Language,
  _staticCodePurged = true,
): JournalEntry {
  if (language === 'en') return entry;

  const dbLoc =
    language === 'pt' || language === 'de'
      ? entry.translations?.[language]
      : undefined;

  if (!dbLoc) return entry;

  const pickField = (dbVal: string | undefined, liveVal: string): string => {
    if (dbVal && dbVal.trim()) return dbVal.trim();
    return liveVal;
  };

  const localizedIntro =
    dbLoc.introParagraphs && dbLoc.introParagraphs.length > 0
      ? dbLoc.introParagraphs
      : entry.introParagraphs;

  const localizedDetails =
    dbLoc.details && dbLoc.details.length > 0 ? dbLoc.details : entry.details;

  return {
    ...entry,
    date: pickField(dbLoc.date, entry.date),
    title: pickField(dbLoc.title, entry.title),
    subtitle: pickField(dbLoc.subtitle, entry.subtitle),
    creditLabel: pickField(dbLoc.creditLabel, entry.creditLabel),
    creditValue: pickField(dbLoc.creditValue, entry.creditValue),
    secondaryLabel: pickField(dbLoc.secondaryLabel, entry.secondaryLabel),
    secondaryValue: pickField(dbLoc.secondaryValue, entry.secondaryValue),
    introParagraphs: localizedIntro,
    largeHeading: pickField(dbLoc.largeHeading, entry.largeHeading),
    largeHeadingText: pickField(dbLoc.largeHeadingText, entry.largeHeadingText),
    subHeading: pickField(dbLoc.subHeading, entry.subHeading),
    subHeadingText: pickField(dbLoc.subHeadingText, entry.subHeadingText),
    details: localizedDetails,
  };
}
