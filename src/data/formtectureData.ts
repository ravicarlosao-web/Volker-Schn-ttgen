export interface FloorItem {
  id: 'index' | 'projects' | 'practice' | 'studio' | 'journal' | 'contact';
  code: string;
  label: string;
  elevation: string;
  sectionEyebrow: string;
  theme: 'light' | 'dark';
}

export interface ProjectStep {
  label: string;
  text: string;
}

export type PortfolioCategory = string;
export type PortfolioCategoryId = 'ALL' | PortfolioCategory;
export type CoverImageOrientation = 'vertical' | 'horizontal';

export interface EnquiryItem {
  id: string;
  name: string;
  email: string;
  organisation: string;
  location: string;
  subject: string;
  scope: string;
  message: string;
  status: 'NEW' | 'READ' | 'ARCHIVED';
  createdAt: string;
}

export type ContentLocale = 'pt' | 'de';

export interface CategoryTranslation {
  title?: string;
  categoryLine?: string;
  metaLine?: string;
}

export interface ProjectTranslation {
  title?: string;
  categoryLine?: string;
  medium?: string;
  context?: string;
  lead?: string;
  steps?: [ProjectStep, ProjectStep, ProjectStep];
}

export interface JournalTranslation {
  date?: string;
  title?: string;
  subtitle?: string;
  creditLabel?: string;
  creditValue?: string;
  secondaryLabel?: string;
  secondaryValue?: string;
  introParagraphs?: string[];
  largeHeading?: string;
  largeHeadingText?: string;
  subHeading?: string;
  subHeadingText?: string;
  details?: string[];
}

export interface PortfolioCategoryItem {
  id: PortfolioCategory;
  code: string;
  title: string;
  categoryLine: string;
  metaLine: string;
  image: string;
  imageOrientation?: CoverImageOrientation;
  translations?: Partial<Record<ContentLocale, CategoryTranslation>>;
}

export interface ProjectItem {
  id: string;
  floor: string;
  title: string;
  location: string;
  year: string;
  typology: 'SCULPTURE' | 'INSTALLATION' | 'SITE & PUBLIC' | 'SERIES';
  portfolioCategory: PortfolioCategory;
  categoryLine: string;
  medium: string;
  context: string;
  lead: string;
  image: string;
  imageOrientation?: CoverImageOrientation;
  gallery: string[];
  steps: [ProjectStep, ProjectStep, ProjectStep];
  featured: boolean;
  translations?: Partial<Record<ContentLocale, ProjectTranslation>>;
}

export interface DisciplineItem {
  id: string;
  code: string;
  title: string;
  description: string;
  tags: string[];
}

export interface StudioStat {
  value: string;
  unit?: string;
  label: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  category: 'EXHIBITION' | 'PUBLICATION';
  title: string;
  subtitle: string;
  image: string;
  gallery?: string[];
  creditLabel: string;
  creditValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  introParagraphs: string[];
  largeHeading: string;
  largeHeadingText: string;
  subHeading: string;
  subHeadingText: string;
  details: string[];
  featured: boolean;
  translations?: Partial<Record<ContentLocale, JournalTranslation>>;
}

export const HERO_IMAGES: string[] = [
  '/assets/aistudio/slider_04_4f53d0ea.jpg',
  '/assets/aistudio/slider_01_95d9ad15.jpg',
  '/assets/aistudio/slider_02_8fd2adff.jpg',
  '/assets/aistudio/slider_03_3c3f44fb.jpg',
  '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
];

export const HERO_IMAGE = HERO_IMAGES[0];
export const PRACTICE_IMAGE = '/src/assets/images/color_practice_studio_1795365610802.jpg';
export const MODEL_IMAGE = '/src/assets/images/color_studio_sintra_1795365610011.jpg';

export const PORTFOLIO_CATEGORIES: PortfolioCategoryItem[] = [
  {
    id: 'STONE',
    code: '01',
    title: 'Stone',
    categoryLine: 'SCULPTURE · MONOLITHS & PUBLIC STONEWORK',
    metaLine: 'ARCHAIC FORM · GRAVITY · PLACE',
    image: '/assets/aistudio/image_24aab1ca.png',
    imageOrientation: 'vertical',
    translations: {
      pt: {
        title: 'Pedra',
        categoryLine: 'ESCULTURA · MONÓLITOS & OBRA PÚBLICA EM PEDRA',
        metaLine: 'FORMA ARCAICA · GRAVIDADE · LUGAR',
      },
      de: {
        title: 'Stein',
        categoryLine: 'BILDHAUEREI · MONOLITHE & STEINARBEITEN',
        metaLine: 'ARCHAISCHE FORM · SCHWERE · ORT',
      },
    },
  },
  {
    id: 'WOOD',
    code: '02',
    title: 'Wood',
    categoryLine: 'OAK TIMBER · TRUNKS & CARVED VOLUMES',
    metaLine: 'TERRITORIAL MATERIAL · INCISION',
    image: '/src/assets/images/color_work_livros_1795365610125.jpg',
    imageOrientation: 'vertical',
    translations: {
      pt: {
        title: 'Madeira',
        categoryLine: 'CARVALHO · TRONCOS & VOLUMES TALHADOS',
        metaLine: 'MATÉRIA TERRITORIAL · INCISÃO',
      },
      de: {
        title: 'Holz',
        categoryLine: 'EICHENHOLZ · STÄMME & GESCHNITZTE VOLUMEN',
        metaLine: 'TERRITORIALES MATERIAL · EINSCHNITT',
      },
    },
  },
  {
    id: 'STEEL',
    code: '03',
    title: 'Steel',
    categoryLine: 'FOLDED PLANES · STRUCTURAL SCULPTURE',
    metaLine: 'GEOMETRIC TENSION · OPEN SPACE',
    image: '/assets/aistudio/slider_04_4f53d0ea.jpg',
    imageOrientation: 'horizontal',
    translations: {
      pt: {
        title: 'Aço',
        categoryLine: 'PLANOS DOBRADOS · ESCULTURA ESTRUTURAL',
        metaLine: 'TENSÃO GEOMÉTRICA · ESPAÇO ABERTO',
      },
      de: {
        title: 'Stahl',
        categoryLine: 'GEFALTETE FLÄCHEN · STRUKTURELLE SKULPTUR',
        metaLine: 'GEOMETRISCHE SPANNUNG · OFFENER RAUM',
      },
    },
  },
  {
    id: 'MEDIA / INSTALLATION',
    code: '04',
    title: 'Media / Installation',
    categoryLine: 'SPATIAL INSTALLATION · INTERACTIVE MEDIA',
    metaLine: 'SCULPTURE · PERFORMANCE · SOUND',
    image: '/assets/aistudio/image_e7d82893.png',
    imageOrientation: 'horizontal',
    translations: {
      pt: {
        title: 'Media / Instalação',
        categoryLine: 'INSTALAÇÃO ESPACIAL · MEDIA INTERATIVOS',
        metaLine: 'ESCULTURA · PERFORMANCE · SOM',
      },
      de: {
        title: 'Medien / Installation',
        categoryLine: 'RAUMINSTALLATION · INTERAKTIVE MEDIEN',
        metaLine: 'SKULPTUR · PERFORMANCE · KLANG',
      },
    },
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'abrigo-i-ii',
    floor: '24',
    title: 'Abrigo I e II',
    location: 'Sintra & Cascais, Portugal',
    year: '2019',
    typology: 'SITE & PUBLIC',
    portfolioCategory: 'STONE',
    categoryLine: 'STONE & OAK · DOLMEN SHELTERS',
    medium: 'Carved Stone & Oak Timber',
    context: 'A Geography of Mysteries · Outdoor Commission',
    lead: 'Paired dolmen-like stone and oak enclosures articulating threshold, weight, and protective interior quiet.',
    image: '/src/assets/images/color_work_abrigo_1795365610641.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_work_abrigo_1795365610641.jpg',
      '/src/assets/images/work_abrigo_i_ii_1795365187336.jpg',
      '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Dressed Portuguese granite piers supporting weathered oak lintels shaped to register natural grain and tool marks.',
      },
      {
        label: 'Form',
        text: 'Archaic megalithic geometry pared down to essential vertical supports and cantilevered horizontal shelter.',
      },
      {
        label: 'Context',
        text: 'Constructed for both landscape and gallery presentation as an intimate measure between human scale and geological permanence.',
      },
    ],
    featured: true,
    translations: {
      pt: {
        title: 'Abrigo I e II',
        categoryLine: 'PEDRA & CARVALHO · ABRIGOS DÓLMEN',
        medium: 'Pedra Talhada & Carvalho',
        context: 'A Geography of Mysteries · Encomenda Exterior',
        lead: 'Estruturas em pedra e carvalho que evocam dólmenes arcaicos, articulando limiar, gravidade e recolhimento espacial.',
        steps: [
          {
            label: 'Matéria',
            text: 'Pilares de granito português trabalhado que sustentam lintéis em madeira de carvalho com marcas visíveis de corte.',
          },
          {
            label: 'Forma',
            text: 'Geometria megalítica depurada ao essencial entre suportes verticais e planos horizontais de abrigo.',
          },
          {
            label: 'Contexto',
            text: 'Concebida para diálogo entre paisagem natural e sala expositiva, criando uma medida silenciosa de escala humana.',
          },
        ],
      },
      de: {
        title: 'Abrigo I e II',
        categoryLine: 'STEIN & EICHE · DOLMEN-SCHUTZBAUTEN',
        medium: 'Behauener Stein & Eichenholz',
        context: 'A Geography of Mysteries · Außenraum',
        lead: 'Gepaarte Schutzräume aus Granit und Eiche, die Schwelle, Schwere und innere räumliche Stille artikulieren.',
        steps: [
          {
            label: 'Material',
            text: 'Behauene portugiesische Granitpfeiler tragen abgewitterte Eichenstürze mit sichtbarer Maserung und Werkzeugspur.',
          },
          {
            label: 'Form',
            text: 'Archaische Dolmen-Geometrie, reduziert auf elementare Stützen und auskragende horizontale Überdeckung.',
          },
          {
            label: 'Kontext',
            text: 'Entworfen für Landschafts- und Ausstellungsräume als stiller Maßstab zwischen Mensch und geologischer Dauer.',
          },
        ],
      },
    },
  },
  {
    id: 'livros-2021',
    floor: '23',
    title: 'Livros (Books)',
    location: 'Braga / Sintra, Portugal',
    year: '2021',
    typology: 'SERIES',
    portfolioCategory: 'WOOD',
    categoryLine: 'WOOD · CARVED OAK VOLUMES',
    medium: 'Carved & Split Oak Timber',
    context: 'zet gallery · Monograph Archive (1986–2021)',
    lead: 'Solid oak blocks incised and hollowed into silent sculptural books where wood grain reads as unwritten pages.',
    image: '/src/assets/images/color_work_livros_1795365610125.jpg',
    imageOrientation: 'vertical',
    gallery: [
      '/src/assets/images/color_work_livros_1795365610125.jpg',
      '/src/assets/images/work_livros_2021_1795365187360.jpg',
      '/assets/aistudio/image_f7f5a308.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Dense seasoned European oak retaining radial drying fissures alongside clean chisel-cut planes.',
      },
      {
        label: 'Form',
        text: 'Vertical folio blocks incised with deep axial grooves that evoke bound codices and architectural thresholds.',
      },
      {
        label: 'Context',
        text: 'Exhibited in Braga and Sintra alongside the 1986–2021 monograph as physical emblems of memory and inscription.',
      },
    ],
    featured: true,
    translations: {
      pt: {
        title: 'Livros',
        categoryLine: 'MADEIRA · VOLUMES EM CARVALHO TALHADO',
        medium: 'Carvalho Maciço Talhado e Fendido',
        context: 'zet gallery · Arquivo Monográfico (1986–2021)',
        lead: 'Blocos maciços de carvalho escavados em volumes silenciosos onde o veio da madeira funciona como páginas inscritas pelo tempo.',
        steps: [
          {
            label: 'Matéria',
            text: 'Carvalho maciço curado preservando fissuras radiais de secagem em diálogo com planos lisos de cinzel.',
          },
          {
            label: 'Forma',
            text: 'Volumes verticais fendidos que remetem simultaneamente ao códice fechado e a um portal arquitetónico.',
          },
          {
            label: 'Contexto',
            text: 'Apresentada em Braga e Sintra em diálogo com a monografia de 1986–2021 como emblema físico de memória.',
          },
        ],
      },
      de: {
        title: 'Livros (Bücher)',
        categoryLine: 'HOLZ · GESCHNITZTE EICHENVOLUMEN',
        medium: 'Geschnittene & gespaltene Eiche',
        context: 'zet gallery · Monografie (1986–2021)',
        lead: 'Massive Eichenblöcke, eingeschnitten zu stillen skulpturalen Büchern, deren Jahresringe wie unbeschriebene Seiten wirken.',
        steps: [
          {
            label: 'Material',
            text: 'Abgelagerte Eiche, die natürliche Trocknungsrisse neben präzisen Meißelflächen bewahrt.',
          },
          {
            label: 'Form',
            text: 'Vertikale Blockformen mit tiefen axialen Einschnitten zwischen gebundenem Buchkörper und Tor.',
          },
          {
            label: 'Kontext',
            text: 'Ausgestellt in Braga und Sintra parallel zur Monografie 1986–2021 als körperliches Zeichen von Erinnerung.',
          },
        ],
      },
    },
  },
  {
    id: 'o-bosque-trindade',
    floor: '22',
    title: 'O Bosque (Trindade)',
    location: 'Porto & Cascais, Portugal',
    year: '2019',
    typology: 'INSTALLATION',
    portfolioCategory: 'WOOD',
    categoryLine: 'WOOD · ARCHITECTURAL FOREST INSTALLATION',
    medium: 'Carved Oak Pillars',
    context: 'Centro Cultural de Cascais / Trindade',
    lead: 'Vertical oak trunks arranged as an interior grove, guiding movement through narrow intervals of vertical mass and shadow.',
    image: '/src/assets/images/color_work_bosque_1795365610346.jpg',
    imageOrientation: 'vertical',
    gallery: [
      '/src/assets/images/color_work_bosque_1795365610346.jpg',
      '/src/assets/images/work_o_bosque_trindade_1795365187864.jpg',
      '/assets/aistudio/slider_01_95d9ad15.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Rough-hewn oak trunks stripped and squared only along select sightlines to keep the forest origin palpable.',
      },
      {
        label: 'Form',
        text: 'A rhythmic colonnade of standing timbers creating shifting spatial corridors as the viewer walks among them.',
      },
      {
        label: 'Context',
        text: 'Part of the seven-book cycle on the nature of a tree, transforming the exhibition hall into an internalized forest.',
      },
    ],
    featured: true,
    translations: {
      pt: {
        title: 'O Bosque (Trindade)',
        categoryLine: 'MADEIRA · INSTALAÇÃO FLORESTAL ESPACIAL',
        medium: 'Troncos de Carvalho Talhados',
        context: 'Centro Cultural de Cascais / Trindade',
        lead: 'Troncos verticais de carvalho dispostos em clareira interior, guiando o percurso entre intervalos de massa e sombra.',
        steps: [
          {
            label: 'Matéria',
            text: 'Troncos de carvalho descascados e esquadriados seletivamente para preservar a presença orgânica da árvore.',
          },
          {
            label: 'Forma',
            text: 'Colunata rítmica de madeiros verticais que abre corredores visuais dinâmicos à medida que se percorre a sala.',
          },
          {
            label: 'Contexto',
            text: 'Integra o ciclo sobre a natureza da árvore, transformando o espaço expositivo num território florestal interior.',
          },
        ],
      },
      de: {
        title: 'O Bosque (Trindade)',
        categoryLine: 'HOLZ · RÄUMLICHE WALDINTSALLATION',
        medium: 'Behauene Eichenstämme',
        context: 'Centro Cultural de Cascais / Trindade',
        lead: 'Vertikale Eichenstämme bilden einen inneren Hain und lenken den Gang durch enge Intervalle aus Masse und Schatten.',
        steps: [
          {
            label: 'Material',
            text: 'Grob behauene Eichenstämme, die gezielt geschält und angeschnitten wurden, um die Baumherkunft spürbar zu halten.',
          },
          {
            label: 'Form',
            text: 'Eine rhythmische Kolonnade stehender Hölzer, die im Durchschreiten wechselnde Blickachsen eröffnet.',
          },
          {
            label: 'Kontext',
            text: 'Teil des Werkzyklus über das Wesen eines Baumes, der den Ausstellungsraum in eine begehbare Waldarchitektur verwandelt.',
          },
        ],
      },
    },
  },
  {
    id: 'habitat-radialsystem-v',
    floor: '21',
    title: 'Habitat — Radialsystem V',
    location: 'Berlin, Germany',
    year: '2010',
    typology: 'INSTALLATION',
    portfolioCategory: 'MEDIA / INSTALLATION',
    categoryLine: 'MEDIA / INSTALLATION · SCULPTURE & CHOREOGRAPHY',
    medium: 'Oak Portal Architecture, Choreography & Sound',
    context: 'Co-production with LaborGras · Capital Berlin Cultural Fund',
    lead: 'Monumental timber portals framing live choreography and acoustic resonance in dialogue with the industrial space of Radialsystem V.',
    image: '/assets/aistudio/image_e7d82893.png',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/image_e7d82893.png',
      '/src/assets/images/color_work_habitat_1795365610197.jpg',
      '/src/assets/images/work_habitat_radialsystem_1795365186947.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Load-bearing oak frames joined with traditional timber mortises alongside acoustic floor resonance.',
      },
      {
        label: 'Form',
        text: 'Architectural thresholds that function simultaneously as standalone sculpture and choreographic stage apparatus.',
      },
      {
        label: 'Context',
        text: 'Supported by the Hauptstadtkulturfonds Berlin and realized in close collaboration with dance collective LaborGras.',
      },
    ],
    featured: true,
    translations: {
      pt: {
        title: 'Habitat — Radialsystem V',
        categoryLine: 'MEDIA / INSTALAÇÃO · ESCULTURA & COREOGRAFIA',
        medium: 'Pórticos em Carvalho, Coreografia & Som',
        context: 'Coprodução com LaborGras · Capital Berlin Cultural Fund',
        lead: 'Pórticos monumentais em madeira que enquadram coreografia ao vivo e ressonância sonora no espaço industrial do Radialsystem V.',
        steps: [
          {
            label: 'Matéria',
            text: 'Estruturas portantes em madeira de carvalho com ensambles tradicionais em diálogo com o som espacial.',
          },
          {
            label: 'Forma',
            text: 'Limiares arquitetónicos concebidos simultaneamente como escultura autónoma e dispositivo coreográfico.',
          },
          {
            label: 'Contexto',
            text: 'Apoiada pelo Capital Berlin Cultural Fund e desenvolvida com o coletivo de dança LaborGras em Berlim.',
          },
        ],
      },
      de: {
        title: 'Habitat — Radialsystem V',
        categoryLine: 'MEDIEN / INSTALLATION · SKULPTUR & CHOREOGRAFIE',
        medium: 'Eichenportale, Choreografie & Klang',
        context: 'Koproduktion mit LaborGras · Hauptstadtkulturfonds Berlin',
        lead: 'Monumentale Holzportale rahmen Live-Choreografie und Raumklang im industriellen Saal des Berliner Radialsystem V.',
        steps: [
          {
            label: 'Material',
            text: 'Tragende Eichenrahmen mit traditionellen Holzverbindungen im Zusammenspiel mit akustischer Resonanz.',
          },
          {
            label: 'Form',
            text: 'Architektonische Schwellen, die zugleich als autonome Skulptur und choreografischer Bühnenraum wirken.',
          },
          {
            label: 'Kontext',
            text: 'Gefördert durch den Hauptstadtkulturfonds Berlin und realisiert in enger Zusammenarbeit mit LaborGras.',
          },
        ],
      },
    },
  },
  {
    id: 'trilogia-carvalho',
    floor: '20',
    title: 'Trilogia Carvalho',
    location: 'Sintra, Portugal',
    year: '2018',
    typology: 'SERIES',
    portfolioCategory: 'WOOD',
    categoryLine: 'WOOD · THREE CARVED OAK TRUNKS',
    medium: 'Carved Oak Trunks',
    context: 'Sintra Courtyard Archive',
    lead: 'Three monumental oak trunks incised with geometric openings, sited beneath the Sintra canopy as silent architectural vessels.',
    image: '/src/assets/images/color_work_trilogia_1795365610557.jpg',
    imageOrientation: 'vertical',
    gallery: [
      '/src/assets/images/color_work_trilogia_1795365610557.jpg',
      '/src/assets/images/work_trilogia_carvalho_1795365187400.jpg',
      '/assets/aistudio/slider_01_95d9ad15.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Single-piece storm-felled Sintra oak trunks seasoned outdoors to register humidity and seasonal weathering.',
      },
      {
        label: 'Form',
        text: 'Cylindrical bark exteriors opened through clean rectangular apertures and deep vertical flutes.',
      },
      {
        label: 'Context',
        text: 'Installed as a triad linking vertical botanical growth with tectonic spatial proportion in Sintra.',
      },
    ],
    featured: true,
    translations: {
      pt: {
        title: 'Trilogia Carvalho',
        categoryLine: 'MADEIRA · TRÊS TRONCOS TALHADOS',
        medium: 'Troncos de Carvalho Escavados',
        context: 'Arquivo Pátio de Sintra',
        lead: 'Três troncos monumentais de carvalho talhados com aberturas geométricas, implantados sob o arvoredo de Sintra.',
        steps: [
          {
            label: 'Matéria',
            text: 'Troncos inteiriços de carvalho de Sintra curados ao ar livre para registar a passagem do clima.',
          },
          {
            label: 'Forma',
            text: 'Volumes cilíndricos com casca natural abertos por cavidades retangulares e sulcos verticais precisos.',
          },
          {
            label: 'Contexto',
            text: 'Conjunto tripartido que liga o crescimento vertical da árvore à proporção arquitetónica em Sintra.',
          },
        ],
      },
      de: {
        title: 'Trilogia Carvalho',
        categoryLine: 'HOLZ · DREI GESCHNITZTE EICHENSTÄMME',
        medium: 'Geschnitzte Eichenstämme',
        context: 'Atelierraum Sintra',
        lead: 'Drei monumentale Eichenstämme mit geometrischen Öffnungen, platziert unter den Bäumen von Sintra.',
        steps: [
          {
            label: 'Material',
            text: 'Massiv belassene Eichenstämme aus der Region Sintra, unter freiem Himmel natürlich abgelagert.',
          },
          {
            label: 'Form',
            text: 'Zylindrische Naturrinde, durchbrochen von präzisen rechteckigen Nischen und vertikalen Einschnitten.',
          },
          {
            label: 'Kontext',
            text: 'Eine Werktrilogie im Freiraum, die organisches Wachstum und tektonische Raumordnung in Sintra verbindet.',
          },
        ],
      },
    },
  },
  {
    id: 'der-steinsetzer',
    floor: '19',
    title: 'Der Steinsetzer',
    location: 'Attendorn, Germany',
    year: '1989',
    typology: 'SITE & PUBLIC',
    portfolioCategory: 'STONE',
    categoryLine: 'STONE · PUBLIC MONOLITH',
    medium: 'Dolomite Stone (380 cm)',
    context: 'Public Sculpture · Attendorn',
    lead: 'Early landmark dolomite sculpture in Attendorn, balancing stepped archaic planes and architectural aperture at civic scale.',
    image: '/assets/aistudio/image_24aab1ca.png',
    imageOrientation: 'vertical',
    gallery: [
      '/assets/aistudio/image_24aab1ca.png',
      '/assets/aistudio/slider_02_8fd2adff.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Massive 3.80-meter German dolomite block worked with traditional bush-hammering and split faces.',
      },
      {
        label: 'Form',
        text: 'Stepped diagonal profile pierced by a rectilinear window opening that frames shifting sky light.',
      },
      {
        label: 'Context',
        text: 'Installed in the artist’s native town of Attendorn as one of his earliest permanent public stone works.',
      },
    ],
    featured: true,
    translations: {
      pt: {
        title: 'Der Steinsetzer',
        categoryLine: 'PEDRA · MONÓLITO PÚBLICO',
        medium: 'Pedra Dolomite (380 cm)',
        context: 'Escultura Pública · Attendorn',
        lead: 'Obra pública seminal em dolomite na cidade natal de Attendorn, equilibrando planos escalonados e abertura arquitetónica.',
        steps: [
          {
            label: 'Matéria',
            text: 'Bloco maciço de dolomite alemã com 3,80 metros, trabalhado a bujarda e faces fendidas à mão.',
          },
          {
            label: 'Forma',
            text: 'Silhueta diagonal em degraus atravessada por uma janela retilínea que enquadra a luz e a paisagem.',
          },
          {
            label: 'Contexto',
            text: 'Instalada permanentemente em Attendorn, marcando o início da obra escultórica pública de grande escala.',
          },
        ],
      },
      de: {
        title: 'Der Steinsetzer',
        categoryLine: 'STEIN · ÖFFENTLICHER MONOLITH',
        medium: 'Dolomitstein (380 cm)',
        context: 'Kunst im öffentlichen Raum · Attendorn',
        lead: 'Frühe monumentale Dolomitskulptur in Attendorn, die gestaffelte archaische Flächen mit einem Lichtdurchbruch verbindet.',
        steps: [
          {
            label: 'Material',
            text: 'Massiver 3,80 Meter hoher Dolomitblock, bearbeitet mit Stockhammer und gespaltenen Bruchflächen.',
          },
          {
            label: 'Form',
            text: 'Abgetreppte Diagonalsilhouette, durchbrochen von einer präzisen Fensteröffnung zur Rahmung des Himmels.',
          },
          {
            label: 'Kontext',
            text: 'Dauerhaft im öffentlichen Raum seiner Heimatstadt Attendorn errichtet.',
          },
        ],
      },
    },
  },
  {
    id: 'planos-dobrados-i',
    floor: '18',
    title: 'Planos Dobrados I (Folded Planes)',
    location: 'Sintra & Lisbon, Portugal',
    year: '2018',
    typology: 'SCULPTURE',
    portfolioCategory: 'STEEL',
    categoryLine: 'STEEL · FOLDED SHEET GEOMETRY',
    medium: 'Folded Stainless Steel',
    context: 'Gallery & Studio Collection',
    lead: 'Single-sheet stainless steel planes bent under geometric tension, catching shifting ambient light along razor-clean creases.',
    image: '/assets/aistudio/slider_04_4f53d0ea.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/slider_04_4f53d0ea.jpg',
      '/assets/aistudio/image_12ed1e67.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Heavy-gauge brushed stainless steel plate chosen for structural rigidity and directional sheen.',
      },
      {
        label: 'Form',
        text: 'Crisp linear folds convert a flat two-dimensional sheet into a self-supporting spatial volume.',
      },
      {
        label: 'Context',
        text: 'Translates Schnüttgen’s graphic incision discipline from wood and engraving into industrial metal planes.',
      },
    ],
    featured: true,
    translations: {
      pt: {
        title: 'Planos Dobrados I',
        categoryLine: 'AÇO · GEOMETRIA DE CHAPAS DOBRADAS',
        medium: 'Aço Inoxidável Dobrado',
        context: 'Coleção de Galeria e Estúdio',
        lead: 'Planos de aço inoxidável dobrados sob tensão geométrica precisa, captando variações subtis de luz ao longo das arestas.',
        steps: [
          {
            label: 'Matéria',
            text: 'Chapa espessa de aço inoxidável escovado pela rigidez estrutural e reflexo difuso.',
          },
          {
            label: 'Forma',
            text: 'Dobras lineares limpas convertem uma superfície bidimensional num volume espacial autoportante.',
          },
          {
            label: 'Contexto',
            text: 'Transpõe a disciplina gráfica da linha e incisão da gravura e da madeira para o metal dobrado.',
          },
        ],
      },
      de: {
        title: 'Planos Dobrados I (Gefaltete Flächen)',
        categoryLine: 'STAHL · GEFALTETE BLECHGEOMETRIE',
        medium: 'Gefalteter Edelstahl',
        context: 'Galerie- und Atelierbestand',
        lead: 'Präzise gefaltete Edelstahlflächen unter geometrischer Spannung, die Lichtverläufe entlang scharfer Kanten brechen.',
        steps: [
          {
            label: 'Material',
            text: 'Starkwandiges, gebürstetes Edelstahlblech für hohe Steifigkeit und gerichteten Lichtreflex.',
          },
          {
            label: 'Form',
            text: 'Klare lineare Faltungen verwandeln eine zweidimensionale Platte in ein selbsttragendes Raumvolumen.',
          },
          {
            label: 'Kontext',
            text: 'Überträgt Schnüttgens zeichnerische und grafische Schnittdisziplin in industrielle Metallflächen.',
          },
        ],
      },
    },
  },
  {
    id: 'casa-comum',
    floor: '17',
    title: 'Casa Comum (Common Home)',
    location: 'Braga, Portugal',
    year: '2020',
    typology: 'SCULPTURE',
    portfolioCategory: 'STONE',
    categoryLine: 'STONE & OAK · PORTAL VOLUME',
    medium: 'Granite Pillars & Oak Lintel',
    context: 'zet gallery · Interior Exhibition',
    lead: 'Paired granite uprights supporting a cantilevered oak timber beam, condensing the archetype of dwelling into elemental weight.',
    image: '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
      '/src/assets/images/hero_monolith_oak_stone_1795365187030.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Split northern Portuguese granite paired with aged oak felled from territorial woodland.',
      },
      {
        label: 'Form',
        text: 'Post-and-lintel equilibrium held by pure gravitational bearing without mechanical fasteners.',
      },
      {
        label: 'Context',
        text: 'Developed for gallery dialogue in Braga as an architectural meditation on shared shelter and permanence.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Casa Comum',
        categoryLine: 'PEDRA & CARVALHO · PÓRTICO',
        medium: 'Pilares de Granito & Viga de Carvalho',
        context: 'zet gallery · Exposição em Galeria',
        lead: 'Dois prumos de granito sustentam uma viga maciça de carvalho, condensando o arquétipo da habitação em gravidade pura.',
        steps: [
          {
            label: 'Matéria',
            text: 'Granito partido do norte de Portugal combinado com carvalho antigo de origem territorial.',
          },
          {
            label: 'Forma',
            text: 'Equilíbrio de pórtico mantido exclusivamente pelo peso próprio, sem fixações metálicas.',
          },
          {
            label: 'Contexto',
            text: 'Criada para exposição em Braga como meditação escultórica sobre abrigo partilhado e permanência.',
          },
        ],
      },
      de: {
        title: 'Casa Comum (Gemeinsames Haus)',
        categoryLine: 'STEIN & EICHE · PORTALSKULPTUR',
        medium: 'Granitpfeiler & Eichenbalken',
        context: 'zet gallery · Innenraumausstellung',
        lead: 'Zwei Granitstelen tragen einen massiven Eichensturz und verdichten den Archetyp des Hauses auf reine Schwerkraft.',
        steps: [
          {
            label: 'Material',
            text: 'Gespaltener nordportugiesischer Granit gepaart mit abgelagertem Eichenholz.',
          },
          {
            label: 'Form',
            text: 'Stütze-und-Last-Gleichgewicht, allein durch Eigengewicht ohne mechanische Verbindungen gehalten.',
          },
          {
            label: 'Kontext',
            text: 'Entwickelt für die Galerie in Braga als räumliche Reflexion über Schutz und Beständigkeit.',
          },
        ],
      },
    },
  },
  {
    id: 'eckstein-eckstin',
    floor: '16',
    title: 'Eckstein / Eckstin',
    location: 'Sintra, Portugal',
    year: '2017',
    typology: 'SCULPTURE',
    portfolioCategory: 'STONE',
    categoryLine: 'STONE · TWIN SPLIT MONOLITHS',
    medium: 'Carved Granite & Limestone',
    context: 'Studio Archive · Sintra',
    lead: 'Twin stone monoliths separated by a razor-thin vertical cleft, turning negative space into an active optical hinge.',
    image: '/assets/aistudio/slider_02_8fd2adff.jpg',
    imageOrientation: 'vertical',
    gallery: [
      '/assets/aistudio/slider_02_8fd2adff.jpg',
      '/assets/aistudio/slider_03_3c3f44fb.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Dense grey stone cut cleanly along inner vertical faces while keeping rough exterior quarry grain.',
      },
      {
        label: 'Form',
        text: 'Symmetrical duality anchored by the narrow slit of light passing between both standing stones.',
      },
      {
        label: 'Context',
        text: 'Continues Schnüttgen’s inquiry into boundaries, cornerstones, and relational tension between paired masses.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Eckstein / Eckstin',
        categoryLine: 'PEDRA · MONÓLITOS GÉMEOS FENDIDOS',
        medium: 'Granito & Calcário Talhados',
        context: 'Arquivo de Estúdio · Sintra',
        lead: 'Dois monólitos separados por uma fenda vertical estreita, transformando o intervalo vazio em charneira ótica.',
        steps: [
          {
            label: 'Matéria',
            text: 'Pedra densa cortada a plano liso nas faces interiores em contraste com a textura bruta da pedreira.',
          },
          {
            label: 'Forma',
            text: 'Dualidade equilibrada onde o fio de luz entre os blocos estrutura toda a perceção escultórica.',
          },
          {
            label: 'Contexto',
            text: 'Dá continuidade à pesquisa sobre pedras angulares e tensão relacional entre massas emparelhadas.',
          },
        ],
      },
      de: {
        title: 'Eckstein / Eckstin',
        categoryLine: 'STEIN · GESPALTENE ZWILLINGSMONOLITHE',
        medium: 'Behauener Granit & Kalkstein',
        context: 'Atelierarchiv · Sintra',
        lead: 'Zwei stehende Monolithe, getrennt durch einen schmalen vertikalen Spalt, der den Zwischenraum optisch aktiviert.',
        steps: [
          {
            label: 'Material',
            text: 'Dichter Naturstein mit glatt geschnittenen Innenflächen im Kontrast zu rauer Bruchstruktur außen.',
          },
          {
            label: 'Form',
            text: 'Dualität zweier Körper, verankert im feinen Lichtschlitz zwischen beiden Steinblöcken.',
          },
          {
            label: 'Kontext',
            text: 'Setzt die Untersuchung von Grenz- und Ecksteinen sowie der Spannung zwischen gepaarten Massen fort.',
          },
        ],
      },
    },
  },
  {
    id: 'da-pedra',
    floor: '15',
    title: 'Da Pedra (Of Stone)',
    location: 'Cascais, Portugal',
    year: '2016',
    typology: 'SERIES',
    portfolioCategory: 'STONE',
    categoryLine: 'STONE · INTERLOCKING VOLUMES',
    medium: 'Dressed Limestone Blocks',
    context: 'Centro Cultural de Cascais',
    lead: 'Interlocking cut-stone blocks seated in dry-joint balance, exploring compression, tectonic seams, and quiet mass.',
    image: '/assets/aistudio/slider_03_3c3f44fb.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/slider_03_3c3f44fb.jpg',
      '/assets/aistudio/image_24aab1ca.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Portuguese limestone blocks dressed to reveal fine crystalline fossil strata.',
      },
      {
        label: 'Form',
        text: 'Stepped interlocking profiles carved so each block locks visually into its neighbor.',
      },
      {
        label: 'Context',
        text: 'Exhibited in the Cascais stone cycle celebrating dry-stone regional masonry and sculptural reduction.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Da Pedra',
        categoryLine: 'PEDRA · VOLUMES ENCAIXADOS',
        medium: 'Calcário Trabalhado em Blocos',
        context: 'Centro Cultural de Cascais',
        lead: 'Blocos de calcário aparelhados em encaixe seco, explorando compressão, juntas tectónicas e massa silenciosa.',
        steps: [
          {
            label: 'Matéria',
            text: 'Calcário português trabalhado para evidenciar a densidade mineral e a textura natural da rocha.',
          },
          {
            label: 'Forma',
            text: 'Perfis escalonados talhados para que cada bloco trave visualmente no seguinte sem argamassa.',
          },
          {
            label: 'Contexto',
            text: 'Exibida no ciclo de Cascais em diálogo com a cantaria tradicional portuguesa.',
          },
        ],
      },
      de: {
        title: 'Da Pedra (Vom Stein)',
        categoryLine: 'STEIN · INEINANDERGREIFENDE VOLUMEN',
        medium: 'Behauene Kalksteinblöcke',
        context: 'Centro Cultural de Cascais',
        lead: 'Ineinandergreifende Natursteinblöcke in trockener Fügung über Druckkraft, tektonische Fugen und ruhige Masse.',
        steps: [
          {
            label: 'Material',
            text: 'Portugiesischer Kalkstein, geschliffen bis zur feinen kristallinen Schichtung.',
          },
          {
            label: 'Form',
            text: 'Abgestufte Profile greifen ohne Mörtel passgenau ineinander.',
          },
          {
            label: 'Kontext',
            text: 'Präsentiert im Steinkreis von Cascais zwischen regionaler Baukunst und reduzierter Bildhauerei.',
          },
        ],
      },
    },
  },
  {
    id: 'sete-livros-arvore',
    floor: '14',
    title: 'Sete Livros à Procura de uma Árvore',
    location: 'Cascais, Portugal',
    year: '2019',
    typology: 'SERIES',
    portfolioCategory: 'WOOD',
    categoryLine: 'WOOD · BALANCED OAK ASSEMBLIES',
    medium: 'Split & Balanced Oak Timber',
    context: 'A Geography of Mysteries · Cascais',
    lead: 'Balanced timber assemblies where rough-split oak logs rest atop incised bases in poised physical equilibrium.',
    image: '/assets/aistudio/image_f7f5a308.png',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/image_f7f5a308.png',
      '/src/assets/images/color_work_livros_1795365610125.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Raw oak cylinder contrasted with deeply split and charred rectangular hearth timber.',
      },
      {
        label: 'Form',
        text: 'Precarious poised contact point transmitting vertical mass onto a fractured base.',
      },
      {
        label: 'Context',
        text: 'A central meditation on the life cycle of the tree within the Cascais four-room survey.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Sete Livros à Procura de uma Árvore',
        categoryLine: 'MADEIRA · CONJUNTOS EM EQUILÍBRIO',
        medium: 'Carvalho Fendido e Equilibrado',
        context: 'A Geography of Mysteries · Cascais',
        lead: 'Conjuntos escultóricos em madeira onde toros de carvalho pousam sobre bases fendidas em equilíbrio tenso.',
        steps: [
          {
            label: 'Matéria',
            text: 'Cilindro de carvalho bruto em contraste com base retangular profundamente fendida.',
          },
          {
            label: 'Forma',
            text: 'Ponto de contacto contido que transmite o peso vertical sobre a fenda estrutural.',
          },
          {
            label: 'Contexto',
            text: 'Obra central da série sobre o ciclo da árvore na retrospetiva em Cascais.',
          },
        ],
      },
      de: {
        title: 'Sete Livros à Procura de uma Árvore',
        categoryLine: 'HOLZ · AUSBALANCIERTE EICHENKÖRPER',
        medium: 'Gespaltenes Eichenholz',
        context: 'A Geography of Mysteries · Cascais',
        lead: 'Ausbalancierte Holzensembles, bei denen rohe Eichenstämme auf eingeschnittenen Sockeln im Gleichgewicht ruhen.',
        steps: [
          {
            label: 'Material',
            text: 'Unbehauener Eichenstamm im Kontrast zum tief gespaltenen rechteckigen Grundblock.',
          },
          {
            label: 'Form',
            text: 'Schwerpunktgenauer Kontakt überträgt die vertikale Masse auf die aufbrechende Basis.',
          },
          {
            label: 'Kontext',
            text: 'Zentrale Arbeit über den Kreislauf des Baumes in der vierteiligen Ausstellung in Cascais.',
          },
        ],
      },
    },
  },
  {
    id: 'alfabeto-escultorico',
    floor: '13',
    title: 'Alfabeto Escultórico',
    location: 'Sintra, Portugal',
    year: '2015',
    typology: 'SERIES',
    portfolioCategory: 'WOOD',
    categoryLine: 'WOOD · FLUTED OAK SIGNS',
    medium: 'Radial-Cut Oak Timber',
    context: 'Sintra Studio Collection',
    lead: 'Vertical timber columns scored with clean longitudinal incisions, establishing a visual alphabet of shadow and notch.',
    image: '/assets/aistudio/slider_01_95d9ad15.jpg',
    imageOrientation: 'vertical',
    gallery: [
      '/assets/aistudio/slider_01_95d9ad15.jpg',
      '/src/assets/images/color_work_trilogia_1795365610557.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Dense standing oak cut radially to frame longitudinal grain lines without warp.',
      },
      {
        label: 'Form',
        text: 'Deep vertical slots carving dark interior shadows directly into the monolithic post.',
      },
      {
        label: 'Context',
        text: 'Forms a modular sign vocabulary developed in the Sintra studio across multiple upright timber works.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Alfabeto Escultórico',
        categoryLine: 'MADEIRA · SIGNOS EM CARVALHO',
        medium: 'Carvalho de Corte Radial',
        context: 'Coleção do Estúdio de Sintra',
        lead: 'Colunas verticais em carvalho rasgadas por incisões longitudinais limpas, construindo um alfabeto de sombra e corte.',
        steps: [
          {
            label: 'Matéria',
            text: 'Carvalho denso em corte radial para preservar a verticalidade natural das fibras.',
          },
          {
            label: 'Forma',
            text: 'Rasgos verticais profundos inscrevem zonas de sombra interior diretamente no volume.',
          },
          {
            label: 'Contexto',
            text: 'Constitui um léxico modular de signos desenvolvido no atelier de Sintra.',
          },
        ],
      },
      de: {
        title: 'Alfabeto Escultórico',
        categoryLine: 'HOLZ · EINGESCHNITTENE EICHENZEICHEN',
        medium: 'Radial geschnittene Eiche',
        context: 'Atelierbestand Sintra',
        lead: 'Stehende Eichenstelen mit präzisen vertikalen Einschnitten, die ein bildhauerisches Alphabet aus Licht und Kerbe bilden.',
        steps: [
          {
            label: 'Material',
            text: 'Dichte Eiche im Radialschnitt zur Hervorhebung des ruhigen vertikalen Faserverlaufs.',
          },
          {
            label: 'Form',
            text: 'Tiefe Längsschlitze öffnen dunkle Schattenräume im kompakten Holzblock.',
          },
          {
            label: 'Kontext',
            text: 'Modulares Zeichenvokabular aus dem Atelier in Sintra für wechselnde Raumaufstellungen.',
          },
        ],
      },
    },
  },
  {
    id: 'composicoes-do-espaco',
    floor: '12',
    title: 'Composições do Espaço',
    location: 'Braga, Portugal',
    year: '2017',
    typology: 'SITE & PUBLIC',
    portfolioCategory: 'STEEL',
    categoryLine: 'STEEL · OUTDOOR FOLDED VOLUME',
    medium: 'Folded Stainless Steel',
    context: 'Public Landscape Commission',
    lead: 'Outdoor folded stainless steel plane anchoring lawn and horizon through sharp diagonal geometry and specular sky reflection.',
    image: '/assets/aistudio/image_12ed1e67.png',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/image_12ed1e67.png',
      '/assets/aistudio/slider_04_4f53d0ea.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Exterior-grade structural stainless steel resistant to Atlantic coastal weather.',
      },
      {
        label: 'Form',
        text: 'Angular planar folds resting directly on terrain to divide sightlines and reflect shifting daylight.',
      },
      {
        label: 'Context',
        text: 'Permanent outdoor spatial study demonstrating how minimal folded planes reorganize public parkland.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Composições do Espaço',
        categoryLine: 'AÇO · VOLUME DOBRADO DE EXTERIOR',
        medium: 'Aço Inoxidável Dobrado',
        context: 'Encomenda de Paisagem Pública',
        lead: 'Plano exterior em aço inoxidável dobrado que ancora relvado e horizonte através de geometria diagonal nítida.',
        steps: [
          {
            label: 'Matéria',
            text: 'Aço inoxidável estrutural de exterior resistente à atmosfera atlântica.',
          },
          {
            label: 'Forma',
            text: 'Dobras angulares assentes diretamente no terreno para dividir perspetivas e refletir o céu.',
          },
          {
            label: 'Contexto',
            text: 'Estudo espacial permanente de como planos dobrados mínimos reorganizam a paisagem pública.',
          },
        ],
      },
      de: {
        title: 'Composições do Espaço (Raumkompositionen)',
        categoryLine: 'STAHL · AUSSENSKULPTUR AUS GEFALTETEM STAHL',
        medium: 'Gefalteter Edelstahl',
        context: 'Kunst im öffentlichen Park',
        lead: 'Gefaltete Edelstahlskulptur im Außenraum, die Wiese und Horizont durch klare Diagonalgeometrie gliedert.',
        steps: [
          {
            label: 'Material',
            text: 'Witterungsbeständiger Konstruktions-Edelstahl für dauerhafte Außenaufstellung.',
          },
          {
            label: 'Form',
            text: 'Scharfkantige Faltungen ruhen unmittelbar auf dem Rasen und spiegeln das Tageslicht.',
          },
          {
            label: 'Kontext',
            text: 'Dauerhafte Raumstudie über die Neugliederung offener Parkflächen durch präzise Faltung.',
          },
        ],
      },
    },
  },
  {
    id: 'tropecos-aco',
    floor: '11',
    title: 'Tropeços (Thresholds)',
    location: 'Porto, Portugal',
    year: '2014',
    typology: 'SCULPTURE',
    portfolioCategory: 'STEEL',
    categoryLine: 'STEEL · FLOOR THRESHOLD PLANES',
    medium: 'Folded Steel Plate',
    context: 'FBAUP / Porto Exhibition',
    lead: 'Low-profile folded steel planes placed across gallery circulation paths to slow pace and heighten bodily awareness of space.',
    image: '/assets/aistudio/slider_04_4f53d0ea.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/slider_04_4f53d0ea.jpg',
      '/assets/aistudio/image_12ed1e67.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Precision-cut bent steel plate left with tactile mill scale and directional satin finish.',
      },
      {
        label: 'Form',
        text: 'Low diagonal ridges interrupting flat floor geometry without imposing vertical barrier.',
      },
      {
        label: 'Context',
        text: 'Conceived in Porto to test how minimal floor interventions redirect movement and attention.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Tropeços',
        categoryLine: 'AÇO · PLANOS DE LIMIAR NO SOLO',
        medium: 'Chapa de Aço Dobrada',
        context: 'FBAUP / Exposição no Porto',
        lead: 'Planos baixos em aço dobrado colocados nos percursos da galeria para desacelerar o passo e intensificar a consciência espacial.',
        steps: [
          {
            label: 'Matéria',
            text: 'Chapa de aço cortada e quinada com acabamento acetinado tátil.',
          },
          {
            label: 'Forma',
            text: 'Arestas diagonais baixas que interrompem a planura do chão sem erguer barreiras verticais.',
          },
          {
            label: 'Contexto',
            text: 'Concebida no Porto para investigar como intervenções mínimas no pavimento reorientam o olhar e o corpo.',
          },
        ],
      },
      de: {
        title: 'Tropeços (Schwellen)',
        categoryLine: 'STAHL · BODENSCHWELLEN',
        medium: 'Gefaltetes Stahlblech',
        context: 'FBAUP / Ausstellung Porto',
        lead: 'Flache gefaltete Stahlplatten entlang von Ausstellungswegen, um den Schritt zu verlangsamen und Raumwahrnehmung zu schärfen.',
        steps: [
          {
            label: 'Material',
            text: 'Präzisionsgekanntetes Stahlblech mit matter, richtungsweisender Oberflächenstruktur.',
          },
          {
            label: 'Form',
            text: 'Niedrige diagonale Faltgrate unterbrechen den Boden ohne vertikale Wandwirkung.',
          },
          {
            label: 'Kontext',
            text: 'In Porto entwickelt, um minimale Eingriffe in Bewegungsachsen körperlich erfahrbar zu machen.',
          },
        ],
      },
    },
  },
  {
    id: 'lugar-do-silencio',
    floor: '10',
    title: 'Lugar do Silêncio',
    location: 'Cascais & Sintra, Portugal',
    year: '2013',
    typology: 'INSTALLATION',
    portfolioCategory: 'MEDIA / INSTALLATION',
    categoryLine: 'MEDIA / INSTALLATION · SPATIAL ENCLOSURE',
    medium: 'Timber Architecture, Acoustic Field & Light',
    context: 'Spatial Sound & Architecture Study',
    lead: 'Enclosed timber sanctuary moderating daylight and room acoustics, inviting solitary stillness inside a proportioned wooden frame.',
    image: '/src/assets/images/color_work_habitat_1795365610197.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_work_habitat_1795365610197.jpg',
      '/assets/aistudio/image_e7d82893.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Milled oak structural posts combined with subtle ambient sound absorption and diffuse lighting.',
      },
      {
        label: 'Form',
        text: 'Compact architectural room-within-a-room calibrating acoustic hush and bodily scale.',
      },
      {
        label: 'Context',
        text: 'Bridges sculptural object-making with media art’s attention to perceptual time and silence.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Lugar do Silêncio',
        categoryLine: 'MEDIA / INSTALAÇÃO · RECINTO ESPACIAL',
        medium: 'Arquitetura em Madeira, Campo Sonoro & Luz',
        context: 'Estudo de Som Espacial e Arquitetura',
        lead: 'Recinto em carvalho que modera a luz e a acústica da sala, convidando ao silêncio e à escuta dentro de uma proporção contida.',
        steps: [
          {
            label: 'Matéria',
            text: 'Prumos estruturais em carvalho associados a absorção acústica subtil e luz difusa.',
          },
          {
            label: 'Forma',
            text: 'Câmara arquitetónica compacta inserida no espaço expositivo para calibrar a escala corporal.',
          },
          {
            label: 'Contexto',
            text: 'Une o objeto escultórico à investigação dos novos media sobre tempo percetivo e silêncio.',
          },
        ],
      },
      de: {
        title: 'Lugar do Silêncio (Ort der Stille)',
        categoryLine: 'MEDIEN / INSTALLATION · RAUMGEHÄUSE',
        medium: 'Holzarchitektur, Klangfeld & Licht',
        context: 'Studie zu Raumklang & Architektur',
        lead: 'Geschlossener Holzraum zur Dämpfung von Tageslicht und Raumakustik, ausgelegt auf ruhiges Verweilen im inneren Maß.',
        steps: [
          {
            label: 'Material',
            text: 'Eichenholzkonstruktion kombiniert mit gezielter Raumakustik und gedämpfter Lichtführung.',
          },
          {
            label: 'Form',
            text: 'Kompakter Raum-im-Raum zur Kalibrierung von Stille und menschlicher Proportion.',
          },
          {
            label: 'Kontext',
            text: 'Verbindet klassische Skulptur mit der zeitbasierten Wahrnehmungsforschung der Medienkunst.',
          },
        ],
      },
    },
  },
  {
    id: 'berlin-spatial-studies',
    floor: '09',
    title: 'Gulbenkian Berlin Spatial Studies',
    location: 'Berlin, Germany',
    year: '2004',
    typology: 'INSTALLATION',
    portfolioCategory: 'MEDIA / INSTALLATION',
    categoryLine: 'MEDIA / INSTALLATION · BERLIN RESIDENCY',
    medium: 'Spatial Structures, Projection & Audio',
    context: 'Calouste Gulbenkian Foundation Scholarship · Berlin',
    lead: 'Experimental installations realized during Schnüttgen’s 2004 Gulbenkian Berlin residency, uniting sculptural frames and media.',
    image: '/src/assets/images/work_habitat_radialsystem_1795365186947.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/work_habitat_radialsystem_1795365186947.jpg',
      '/assets/aistudio/image_e7d82893.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Modular wood scaffolding, light projection planes, and synchronized ambient sound loops.',
      },
      {
        label: 'Form',
        text: 'Iterative spatial frames testing how moving performers and viewers activate fixed sculptural lines.',
      },
      {
        label: 'Context',
        text: 'Laid the conceptual groundwork for both his 2008 FBAUP Media Art Master and Habitat (2010).',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Estudos Espaciais de Berlim (Gulbenkian)',
        categoryLine: 'MEDIA / INSTALAÇÃO · RESIDÊNCIA EM BERLIM',
        medium: 'Estruturas Espaciais, Projeção & Áudio',
        context: 'Bolsa Fundação Calouste Gulbenkian · Berlim',
        lead: 'Instalações experimentais desenvolvidas durante a bolsa Gulbenkian em Berlim (2004), unindo pórticos escultóricos e media.',
        steps: [
          {
            label: 'Matéria',
            text: 'Estruturas modulares em madeira combinadas com planos de projeção luminosa e som espacial.',
          },
          {
            label: 'Forma',
            text: 'Enquadramentos iterativos para testar como o movimento ativa linhas escultóricas fixas.',
          },
          {
            label: 'Contexto',
            text: 'Base conceptual direta para o Mestrado em Arte Multimédia na FBAUP (2008) e para Habitat (2010).',
          },
        ],
      },
      de: {
        title: 'Berliner Raumstudien (Gulbenkian)',
        categoryLine: 'MEDIEN / INSTALLATION · BERLIN-STIPENDIUM',
        medium: 'Raumstrukturen, Projektion & Audio',
        context: 'Stipendium Stiftung Calouste Gulbenkian · Berlin',
        lead: 'Experimentelle Rauminstallationen des Berliner Stipendienjahres 2004 zwischen Holzkonstruktion, Licht und Klang.',
        steps: [
          {
            label: 'Material',
            text: 'Modulare Holzgerüste in Kombination mit Projektionsflächen und räumlichen Klangschleifen.',
          },
          {
            label: 'Form',
            text: 'Serielle Rahmenstrukturen zur Erprobung bewegter Körper innerhalb statischer Raumlinien.',
          },
          {
            label: 'Kontext',
            text: 'Bildete das direkte Fundament für den Master in Medienkunst an der FBAUP (2008) und Habitat (2010).',
          },
        ],
      },
    },
  },
  {
    id: 'sintra-archive-models',
    floor: '08',
    title: 'Estudos Espaciais (Sintra Archive)',
    location: 'Sintra, Portugal',
    year: '2008–2021',
    typology: 'SERIES',
    portfolioCategory: 'MEDIA / INSTALLATION',
    categoryLine: 'MEDIA / INSTALLATION · STUDIO MAQUETTES',
    medium: 'Stone, Oak Maquettes & Spatial Notes',
    context: 'Volker Schnüttgen Studio · Sintra',
    lead: 'Working maquettes and proportional studies in oak, stone, and media preserved on the Sintra workbench since 1993.',
    image: '/src/assets/images/color_studio_sintra_1795365610011.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_studio_sintra_1795365610011.jpg',
      '/src/assets/images/studio_sintra_archive_1795365186953.jpg',
      '/src/assets/images/color_practice_studio_1795365610802.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Hand-shaped granite fragments, oak offcuts, and graphite drawings arranged on the studio table.',
      },
      {
        label: 'Form',
        text: 'Small-scale spatial propositions testing dolmen intervals, portal heights, and split planes before full-scale execution.',
      },
      {
        label: 'Context',
        text: 'Provides the living research core of the Sintra atelier across three decades of public and gallery commissions.',
      },
    ],
    featured: false,
    translations: {
      pt: {
        title: 'Estudos Espaciais (Arquivo de Sintra)',
        categoryLine: 'MEDIA / INSTALAÇÃO · MAQUETAS DE ESTÚDIO',
        medium: 'Maquetas em Pedra, Carvalho & Notas Espaciais',
        context: 'Estúdio Volker Schnüttgen · Sintra',
        lead: 'Maquetas de trabalho e estudos de proporção em carvalho e pedra reunidos na bancada do estúdio de Sintra desde 1993.',
        steps: [
          {
            label: 'Matéria',
            text: 'Fragmentos de granito, blocos de carvalho e estudos em grafite ordenados na mesa de trabalho.',
          },
          {
            label: 'Forma',
            text: 'Propostas espaciais em escala reduzida que ensaiam intervalos de dólmenes, pórticos e planos fendidos.',
          },
          {
            label: 'Contexto',
            text: 'Núcleo vivo de investigação do atelier de Sintra ao longo de três décadas de encomendas e exposições.',
          },
        ],
      },
      de: {
        title: 'Estudos Espaciais (Atelierarchiv Sintra)',
        categoryLine: 'MEDIEN / INSTALLATION · ATELIERMODELLE',
        medium: 'Stein- und Eichenmodelle & Raumstudien',
        context: 'Atelier Volker Schnüttgen · Sintra',
        lead: 'Arbeitsmodelle und Proportionsstudien aus Eiche und Stein auf dem Ateliertisch in Sintra seit 1993.',
        steps: [
          {
            label: 'Material',
            text: 'Handgeformte Granitstücke, Eichenabschnitte und Graphitzeichnungen auf dem Arbeitstisch.',
          },
          {
            label: 'Form',
            text: 'Maßstäbliche Raumversuche zu Dolmen-Intervallen, Portalhöhen und gespaltenen Flächen vor der Ausführung.',
          },
          {
            label: 'Kontext',
            text: 'Bildet den lebendigen Forschungskern des Ateliers in Sintra über drei Jahrzehnte hinweg.',
          },
        ],
      },
    },
  },
];

export const JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'geography-of-mysteries',
    date: 'CENTRO CULTURAL DE CASCAIS',
    category: 'EXHIBITION',
    title: 'A Geography of Mysteries — Centro Cultural de Cascais',
    subtitle:
      'Curated by Helena Mendes Pereira (zet gallery). Organized across four distinct spaces corresponding to dedicated series of works by Volker Schnüttgen.',
    image: '/src/assets/images/color_work_abrigo_1795365610641.jpg',
    gallery: [
      '/src/assets/images/color_work_abrigo_1795365610641.jpg',
      '/src/assets/images/color_work_bosque_1795365610346.jpg',
      '/assets/aistudio/image_24aab1ca.png',
    ],
    creditLabel: 'CURATED BY',
    creditValue: 'HELENA MENDES PEREIRA (ZET GALLERY)',
    secondaryLabel: 'VENUE',
    secondaryValue: 'CENTRO CULTURAL DE CASCAIS',
    introParagraphs: [
      'Presented at Centro Cultural de Cascais under the curation of Helena Mendes Pereira (zet gallery), A Geography of Mysteries unfolds across four distinct architectural spaces, each anchored by a dedicated series of sculptures and spatial installations.',
      'Working primarily with oak timber and stone linked directly to territory, Volker Schnüttgen approaches sculpture as a system of signs that articulates space rather than filling it. Each room establishes its own cadence of mass, interval, and silence.',
    ],
    largeHeading: 'Four spaces, one spatial grammar',
    largeHeadingText:
      'Across the four rooms of the exhibition, works in carved oak and dressed stone draw on archaic forms and the enduring geometry of megalithic dolmens—inviting visitors to move through each series as a discoverable territory.',
    subHeading: 'Material bound to place',
    subHeadingText:
      'Minimalist in form and deeply attentive to surface detail, the pieces register raw timber grain, radial fissures, and chisel marks—turning physical material into quiet memory.',
    details: [
      'CURATOR: HELENA MENDES PEREIRA (ZET GALLERY)',
      'VENUE: CENTRO CULTURAL DE CASCAIS, PORTUGAL',
      'MEDIA: OAK WOOD, STONE, SPATIAL INSTALLATION',
    ],
    featured: true,
    translations: {
      pt: {
        date: 'CENTRO CULTURAL DE CASCAIS',
        title: 'A Geography of Mysteries — Centro Cultural de Cascais',
        subtitle:
          'Curadoria de Helena Mendes Pereira (zet gallery). Organizada em quatro espaços distintos correspondentes a séries dedicadas de obras de Volker Schnüttgen.',
        creditLabel: 'CURADORIA DE',
        creditValue: 'HELENA MENDES PEREIRA (ZET GALLERY)',
        secondaryLabel: 'LOCAL',
        secondaryValue: 'CENTRO CULTURAL DE CASCAIS',
        introParagraphs: [
          'Apresentada no Centro Cultural de Cascais sob curadoria de Helena Mendes Pereira (zet gallery), A Geography of Mysteries desdobra-se por quatro espaços arquitetónicos distintos, cada um ancorado numa série dedicada de esculturas e instalações espaciais.',
          'Trabalhando sobretudo com madeira de carvalho e pedra ligadas diretamente ao território, Volker Schnüttgen aborda a escultura como um sistema de signos que articula o espaço em vez de o preencher. Cada sala estabelece a sua própria cadência de massa, intervalo e silêncio.',
        ],
        largeHeading: 'Quatro espaços, uma gramática espacial',
        largeHeadingText:
          'Ao longo das quatro salas da exposição, obras em carvalho talhado e pedra trabalhada dialogam com formas arcaicas e com a geometria duradoura dos dólmenes megalíticos — convidando o visitante a percorrer cada série como um território por descobrir.',
        subHeading: 'Matéria vinculada ao lugar',
        subHeadingText:
          'Minimalistas na forma e profundamente atentas ao detalhe da superfície, as peças registam o veio da madeira bruta, fissuras radiais e marcas de cinzel — transformando a matéria física em memória silenciosa.',
        details: [
          'CURADORIA: HELENA MENDES PEREIRA (ZET GALLERY)',
          'LOCAL: CENTRO CULTURAL DE CASCAIS, PORTUGAL',
          'MEIOS: CARVALHO, PEDRA, INSTALAÇÃO ESPACIAL',
        ],
      },
      de: {
        date: 'CENTRO CULTURAL DE CASCAIS',
        title: 'A Geography of Mysteries — Centro Cultural de Cascais',
        subtitle:
          'Kuratiert von Helena Mendes Pereira (zet gallery). Strukturiert über vier eigenständige Räume mit spezifischen Werkserien von Volker Schnüttgen.',
        creditLabel: 'KURATIERT VON',
        creditValue: 'HELENA MENDES PEREIRA (ZET GALLERY)',
        secondaryLabel: 'AUSSTELLUNGSORT',
        secondaryValue: 'CENTRO CULTURAL DE CASCAIS',
        introParagraphs: [
          'Präsentiert im Centro Cultural de Cascais unter der Kuration von Helena Mendes Pereira (zet gallery), entfaltet sich A Geography of Mysteries über vier architektonisch getrennte Räume, jeweils getragen von einer eigenen Serie aus Skulpturen und Rauminstallationen.',
          'Mit Eichenholz und Naturstein als unmittelbar ortsgebundenen Materialien begreift Volker Schnüttgen Skulptur als ein Zeichensystem, das Raum gliedert statt ihn zu füllen. Jeder Raum entwickelt seinen eigenen Rhythmus aus Masse, Intervall und Stille.',
        ],
        largeHeading: 'Vier Räume, eine räumliche Grammatik',
        largeHeadingText:
          'In den vier Ausstellungsräumen knüpfen Arbeiten aus geschnitzter Eiche und behauenem Stein an archaische Formen und die beständige Geometrie megalithischer Dolmen an – und laden die Besucher ein, jede Werkreihe als begehbares Territorium zu erleben.',
        subHeading: 'Ortsgebundene Materialität',
        subHeadingText:
          'Minimalistisch in der Formensprache und präzise im Detail der Oberfläche bewahren die Arbeiten natürliche Holzmaserung, radiale Risse und Meißelspuren – und verwandeln physische Materie in ruhige Erinnerung.',
        details: [
          'KURATION: HELENA MENDES PEREIRA (ZET GALLERY)',
          'ORT: CENTRO CULTURAL DE CASCAIS, PORTUGAL',
          'MEDIUM: EICHENHOLZ, STEIN, RAUMINSTALLATION',
        ],
      },
    },
  },
  {
    id: 'dialogues-universonauta',
    date: 'CURATORIAL EXERCISE',
    category: 'EXHIBITION',
    title: 'Dialogue(s) with a Universonauta — Volker Schnüttgen & Domingos Loureiro',
    subtitle:
      'A curatorial exercise conceived by Helena Mendes Pereira bringing together works by Volker Schnüttgen and Domingos Loureiro.',
    image: '/assets/aistudio/image_f7f5a308.png',
    gallery: [
      '/assets/aistudio/image_f7f5a308.png',
      '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
      '/assets/aistudio/slider_04_4f53d0ea.jpg',
    ],
    creditLabel: 'CURATED BY',
    creditValue: 'HELENA MENDES PEREIRA',
    secondaryLabel: 'ARTISTS',
    secondaryValue: 'VOLKER SCHNÜTTGEN · DOMINGOS LOUREIRO',
    introParagraphs: [
      'Conceived as a curatorial exercise by Helena Mendes Pereira, Dialogue(s) with a Universonauta places Volker Schnüttgen’s sculptural vocabulary into direct conversation with the work of Domingos Loureiro.',
      'Rather than framing each artist in isolation, the exhibition traces shared questions of gesture, surface tension, and how material presence constructs an open symbolic space between viewer and work.',
    ],
    largeHeading: 'Constructing a shared dialogue',
    largeHeadingText:
      'Placed side by side, Schnüttgen’s grounded volumes in wood and stone enter into counterpoint with Loureiro’s pictorial and spatial inquiries—revealing unexpected resonances of scale, rhythm, and restraint.',
    subHeading: 'Form as pattern and sign',
    subHeadingText:
      'Informed by decades of dialogue between sculpture, engraving, and media art across Germany and Portugal, the exhibition foregrounds art as an ongoing encounter rather than a closed statement.',
    details: [
      'CURATOR: HELENA MENDES PEREIRA',
      'ARTISTS: VOLKER SCHNÜTTGEN & DOMINGOS LOUREIRO',
      'FORMAT: CURATORIAL DIALOGUE EXHIBITION',
    ],
    featured: true,
    translations: {
      pt: {
        date: 'EXERCÍCIO CURATORIAL',
        title: 'Dialogue(s) with a Universonauta — Volker Schnüttgen & Domingos Loureiro',
        subtitle:
          'Um exercício curatorial concebido por Helena Mendes Pereira que reúne obras de Volker Schnüttgen e Domingos Loureiro.',
        creditLabel: 'CURADORIA DE',
        creditValue: 'HELENA MENDES PEREIRA',
        secondaryLabel: 'ARTISTAS',
        secondaryValue: 'VOLKER SCHNÜTTGEN · DOMINGOS LOUREIRO',
        introParagraphs: [
          'Concebida como um exercício curatorial por Helena Mendes Pereira, Dialogue(s) with a Universonauta coloca o vocabulário escultórico de Volker Schnüttgen em conversa direta com a obra de Domingos Loureiro.',
          'Em vez de enquadrar cada artista isoladamente, a exposição traça questões partilhadas de gesto, tensão de superfície e do modo como a presença material constrói um espaço simbólico aberto entre observador e obra.',
        ],
        largeHeading: 'Construir um diálogo partilhado',
        largeHeadingText:
          'Lado a lado, os volumes sólidos de Schnüttgen em madeira e pedra entram em contraponto com as investigações pictóricas e espaciais de Loureiro — revelando ressonâncias inesperadas de escala, ritmo e contenção.',
        subHeading: 'A forma como padrão e signo',
        subHeadingText:
          'Informada por décadas de diálogo entre escultura, gravura e arte multimédia entre a Alemanha e Portugal, a exposição afirma a arte como encontro contínuo e não como declaração fechada.',
        details: [
          'CURADORIA: HELENA MENDES PEREIRA',
          'ARTISTAS: VOLKER SCHNÜTTGEN & DOMINGOS LOUREIRO',
          'FORMATO: EXERCÍCIO CURATORIAL EM DIÁLOGO',
        ],
      },
      de: {
        date: 'KURATORISCHE ÜBUNG',
        title: 'Dialogue(s) with a Universonauta — Volker Schnüttgen & Domingos Loureiro',
        subtitle:
          'Eine von Helena Mendes Pereira konzipierte kuratorische Begegnung zwischen Werken von Volker Schnüttgen und Domingos Loureiro.',
        creditLabel: 'KURATIERT VON',
        creditValue: 'HELENA MENDES PEREIRA',
        secondaryLabel: 'KÜNSTLER',
        secondaryValue: 'VOLKER SCHNÜTTGEN · DOMINGOS LOUREIRO',
        introParagraphs: [
          'Als kuratorisches Projekt von Helena Mendes Pereira konzipiert, bringt Dialogue(s) with a Universonauta die skulpturale Formensprache von Volker Schnüttgen in einen direkten Dialog mit der Arbeit von Domingos Loureiro.',
          'Anstatt beide Positionen getrennt zu betrachten, spürt die Ausstellung gemeinsamen Fragen nach Geste, Oberflächenspannung und der Entstehung eines offenen symbolischen Raums zwischen Werk und Betrachter nach.',
        ],
        largeHeading: 'Einen gemeinsamen Dialog aufbauen',
        largeHeadingText:
          'Nebeneinander gestellt treten Schnüttgens geerdete Volumen aus Holz und Stein in einen Kontrapunkt zu Loureiros malerischen und räumlichen Untersuchungen – und offenbaren unerwartete Resonanzen von Maßstab, Rhythmus und Reduktion.',
        subHeading: 'Form als Muster und Zeichen',
        subHeadingText:
          'Geprägt von Jahrzehnten des Austauschs zwischen Bildhauerei, Grafik und Medienkunst in Deutschland und Portugal stellt die Ausstellung Kunst als fortlaufende Begegnung in den Mittelpunkt.',
        details: [
          'KURATION: HELENA MENDES PEREIRA',
          'KÜNSTLER: VOLKER SCHNÜTTGEN & DOMINGOS LOUREIRO',
          'FORMAT: KURATORISCHE DIALOGAUSSTELLUNG',
        ],
      },
    },
  },
  {
    id: 'monograph-1986-2021',
    date: '1986–2021',
    category: 'PUBLICATION',
    title: 'Volker Schnüttgen: experiências técnico-poéticas de um escultor, obra (1986–2021)',
    subtitle:
      'Comprehensive monograph with critical essays by Gisela Rosenthal and contributing authors, documenting thirty-five years of sculptural and spatial work.',
    image: '/src/assets/images/color_work_livros_1795365610125.jpg',
    gallery: [
      '/src/assets/images/color_work_livros_1795365610125.jpg',
      '/src/assets/images/color_studio_sintra_1795365610011.jpg',
      '/assets/aistudio/image_e7d82893.png',
    ],
    creditLabel: 'TEXTS BY',
    creditValue: 'GISELA ROSENTHAL & AUTHORS',
    secondaryLabel: 'ARCHIVE PERIOD',
    secondaryValue: '1986 — 2021',
    introParagraphs: [
      'Volker Schnüttgen: experiências técnico-poéticas de um escultor, obra (1986–2021) gathers thirty-five years of sculpture, public installations, collaborative performances, and new media investigations into a single critical volume.',
      'Opening with his early training in sculpture and engraving at the Bremen University of Arts (1982) and early German stonework such as Der Steinsetzer (1989), the monograph traces his permanent relocation to Sintra in 1993.',
    ],
    largeHeading: 'Between Sintra, Porto and Berlin',
    largeHeadingText:
      'Alongside documented outdoor monoliths and wood works, the publication examines pivotal cross-disciplinary milestones—including his Calouste Gulbenkian Foundation scholarship in Berlin (2004), his Master Degree in Media Art at FBAUP (2008), and the Berlin Radialsystem V co-production Habitat (2010).',
    subHeading: 'Thirty-five years of technical-poetic practice',
    subHeadingText:
      'Bringing the archive forward through recent works such as Abrigo I e II (2019), O Bosque (Trindade) (2019), and Livros (2021), the essays by Gisela Rosenthal and contributing authors frame Schnüttgen’s enduring inquiry into matter, memory, and place.',
    details: [
      'TEXTS: GISELA ROSENTHAL & CONTRIBUTING AUTHORS',
      'COVERAGE: 1986–2021 ARCHIVE & EXHIBITIONS',
      'FORMAT: HARDCOVER MONOGRAPH DOCUMENTATION',
    ],
    featured: true,
    translations: {
      pt: {
        date: '1986–2021',
        title: 'Volker Schnüttgen: experiências técnico-poéticas de um escultor, obra (1986–2021)',
        subtitle:
          'Monografia abrangente com ensaios críticos de Gisela Rosenthal e outros autores, documentando trinta e cinco anos de obra escultórica e espacial.',
        creditLabel: 'TEXTOS DE',
        creditValue: 'GISELA ROSENTHAL E AUTORES',
        secondaryLabel: 'PERÍODO DE ARQUIVO',
        secondaryValue: '1986 — 2021',
        introParagraphs: [
          'Volker Schnüttgen: experiências técnico-poéticas de um escultor, obra (1986–2021) reúne trinta e cinco anos de escultura, instalações públicas, performances colaborativas e investigações em novos media num único volume crítico.',
          'Iniciando-se com a formação em escultura e gravura na Universidade das Artes de Bremen (1982) e obras iniciais em pedra na Alemanha como Der Steinsetzer (1989), a monografia acompanha a fixação permanente em Sintra a partir de 1993.',
        ],
        largeHeading: 'Entre Sintra, Porto e Berlim',
        largeHeadingText:
          'Juntamente com monólitos exteriores e obras em madeira documentadas, a publicação examina marcos interdisciplinares decisivos — incluindo a bolsa da Fundação Calouste Gulbenkian em Berlim (2004), o Mestrado em Arte Multimédia na FBAUP (2008) e a coprodução Habitat no Radialsystem V em Berlim (2010).',
        subHeading: 'Trinta e cinco anos de prática técnico-poética',
        subHeadingText:
          'Trazendo o arquivo até obras recentes como Abrigo I e II (2019), O Bosque (Trindade) (2019) e Livros (2021), os ensaios de Gisela Rosenthal e demais autores enquadram a investigação duradoura de Schnüttgen sobre matéria, memória e lugar.',
        details: [
          'TEXTOS: GISELA ROSENTHAL E AUTORES CONVIDADOS',
          'COBERTURA: ARQUIVO & EXPOSIÇÕES 1986–2021',
          'FORMATO: MONOGRAFIA DOCUMENTAL DE OBRA',
        ],
      },
      de: {
        date: '1986–2021',
        title: 'Volker Schnüttgen: experiências técnico-poéticas de um escultor, obra (1986–2021)',
        subtitle:
          'Umfassende Monografie mit kritischen Texten von Gisela Rosenthal und weiteren Autoren über fünfunddreißig Jahre bildhauerischer und räumlicher Arbeit.',
        creditLabel: 'TEXTE VON',
        creditValue: 'GISELA ROSENTHAL & AUTOREN',
        secondaryLabel: 'ARCHIVZEITRAUM',
        secondaryValue: '1986 — 2021',
        introParagraphs: [
          'Volker Schnüttgen: experiências técnico-poéticas de um escultor, obra (1986–2021) versammelt fünfunddreißig Jahre Bildhauerei, Installationen im öffentlichen Raum, kollaborative Performances und Arbeiten in den neuen Medien in einem kritischen Gesamtband.',
          'Ausgehend von seiner Ausbildung in Bildhauerei und Grafik an der Hochschule für Künste Bremen (1982) und frühen deutschen Steinarbeiten wie Der Steinsetzer (1989) verfolgt die Monografie seinen dauerhaften Umzug nach Sintra im Jahr 1993.',
        ],
        largeHeading: 'Zwischen Sintra, Porto und Berlin',
        largeHeadingText:
          'Neben dokumentierten Monolithen und Holzarbeiten beleuchtet die Publikation zentrale interdisziplinäre Stationen – darunter das Stipendium der Stiftung Calouste Gulbenkian in Berlin (2004), den Master in Medienkunst an der FBAUP (2008) sowie die Berliner Koproduktion Habitat im Radialsystem V (2010).',
        subHeading: 'Fünfunddreißig Jahre technisch-poetischer Praxis',
        subHeadingText:
          'Bis hin zu jüngeren Werken wie Abrigo I e II (2019), O Bosque (Trindade) (2019) und Livros (2021) zeichnen die Essays von Gisela Rosenthal und Mitautoren Schnüttgens beständige Auseinandersetzung mit Materie, Erinnerung und Ort nach.',
        details: [
          'TEXTE: GISELA ROSENTHAL & WEITERE AUTOREN',
          'ZEITRAUM: WERKARCHIV 1986–2021',
          'FORMAT: MONOGRAFISCHE WERKDOKUMENTATION',
        ],
      },
    },
  },
];

export const ELEVATOR_FLOORS: FloorItem[] = [
  {
    id: 'index',
    code: '30',
    label: 'INDEX',
    elevation: '+120.00',
    sectionEyebrow: 'INDEX',
    theme: 'light',
  },
  {
    id: 'projects',
    code: '24',
    label: 'PORTFOLIO',
    elevation: '+96.00',
    sectionEyebrow: 'SELECTED WORKS',
    theme: 'light',
  },
  {
    id: 'practice',
    code: 'M',
    label: 'PRACTICE',
    elevation: '+4.20',
    sectionEyebrow: 'AREAS OF PRACTICE',
    theme: 'light',
  },
  {
    id: 'studio',
    code: '00',
    label: 'BIOGRAPHY',
    elevation: '±0.00',
    sectionEyebrow: 'BIOGRAPHY & STUDIO',
    theme: 'dark',
  },
  {
    id: 'journal',
    code: 'B1',
    label: 'JOURNAL',
    elevation: '-3.60',
    sectionEyebrow: 'EXHIBITIONS & PUBLICATIONS',
    theme: 'light',
  },
  {
    id: 'contact',
    code: 'B2',
    label: 'CONTACT',
    elevation: '-7.20',
    sectionEyebrow: 'CONTACT & REPRESENTATION',
    theme: 'light',
  },
];

export const HERO_ELEVATION_TICKS = [
  '+120.00',
  '+100.00',
  '+80.00',
  '+60.00',
  '+40.00',
  '+20.00',
];
