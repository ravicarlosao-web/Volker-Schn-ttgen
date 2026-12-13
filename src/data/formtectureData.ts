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

export const HERO_IMAGES: string[] = [
  '/assets/aistudio/slider_01_95d9ad15.jpg',
  '/assets/aistudio/slider_02_8fd2adff.jpg',
  '/assets/aistudio/slider_03_3c3f44fb.jpg',
  '/assets/aistudio/slider_04_4f53d0ea.jpg',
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
    image: '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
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
    image: '/src/assets/images/color_work_trilogia_1795365610557.jpg',
    imageOrientation: 'horizontal',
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
    image: '/assets/aistudio/image_e7ea2586.png',
    imageOrientation: 'vertical',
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
    id: 'livros',
    floor: '24',
    title: 'Livros',
    location: 'SINTRA, PT',
    year: '2021',
    typology: 'INSTALLATION',
    portfolioCategory: 'WOOD',
    categoryLine: 'SCULPTURE · CARVED OAK & INSTALLATION',
    medium: 'Solid oak timber',
    context: 'Gallery / Installation · 2021',
    lead: 'Solid oak timber volumes where trunks and planks take the archaic form of codices—standing closed or lying open in silent dialogue with room light.',
    image: '/src/assets/images/color_work_livros_1795365610125.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_work_livros_1795365610125.jpg',
      '/src/assets/images/work_livros_2021_1795365187360.jpg',
      '/assets/aistudio/image_f7f5a308.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Massive trunks and blocks of seasoned oak retaining natural grain, radial splits, and saw kerfs that register material density.',
      },
      {
        label: 'Form',
        text: 'Upright monoliths and open floor folios articulate mass, pause, and minimal geometry without surface ornament.',
      },
      {
        label: 'Context',
        text: 'Completed in Sintra in 2021 and documented in the monograph obra (1986–2021), turning the sculptural archive into a silent library of matter.',
      },
    ],
    featured: true,
  },
  {
    id: 'abrigo-i-ii',
    floor: '23',
    title: 'Abrigo I e II',
    location: 'CASCAIS / SINTRA, PT',
    year: '2019',
    typology: 'INSTALLATION',
    portfolioCategory: 'STONE',
    categoryLine: 'INSTALLATION · STONE & OAK',
    medium: 'Dressed granite and oak beams',
    context: 'Centro Cultural de Cascais · 2019',
    lead: 'Two dolmen-like shelters in stone and oak that bring tectonic gravity into human scale as spaces of refuge and threshold.',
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
        text: 'Rough granite roof slabs rest purely by gravity on dark adzed oak beams and upright quarry-split stone piers.',
      },
      {
        label: 'Form',
        text: 'Archaic geometry of flat lintel and pitched gable evokes megalithic dolmens alongside elementary rural vernacular shelters.',
      },
      {
        label: 'Context',
        text: 'Presented in museum space as the core anchor of Schnüttgen’s inquiry into shelter, place, and territorial memory.',
      },
    ],
    featured: true,
  },
  {
    id: 'o-bosque-trindade',
    floor: '22',
    title: 'O Bosque (Trindade)',
    location: 'PORTO / SINTRA, PT',
    year: '2019',
    typology: 'INSTALLATION',
    portfolioCategory: 'WOOD',
    categoryLine: 'SPATIAL INSTALLATION · OAK COLUMNS',
    medium: 'Ensemble of vertical oak pillars',
    context: 'Porto / Sintra · 2019',
    lead: 'An architectural forest of incised oak columns that transforms the exhibition hall into a rhythmic territory of shadow, interval, and slow traversal.',
    image: '/src/assets/images/color_work_bosque_1795365610346.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_work_bosque_1795365610346.jpg',
      '/src/assets/images/work_o_bosque_trindade_1795365187864.jpg',
      '/assets/aistudio/slider_01_95d9ad15.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Solid rectangular oak timbers bearing rhythmic chisel incisions, fluted recesses, and natural seasoning checks.',
      },
      {
        label: 'Form',
        text: 'Spaced colonnades generate shifting visual corridors that realign continuously as visitors move through the ensemble.',
      },
      {
        label: 'Context',
        text: 'Seminal 2019 installation extending standalone timber sculpture into an interior spatial landscape.',
      },
    ],
    featured: true,
  },
  {
    id: 'trilogia-carvalho',
    floor: '21',
    title: 'Trilogia Carvalho',
    location: 'SINTRA, PT',
    year: '2018',
    typology: 'SITE & PUBLIC',
    portfolioCategory: 'WOOD',
    categoryLine: 'SCULPTURE · OUTDOOR THREE-PART ENSEMBLE',
    medium: 'Three carved oak trunks',
    context: 'Sintra · 2018',
    lead: 'Three monumental carved and incised oak trunks positioned in triangular dialogue between historic stone courtyards and the Sintra hills.',
    image: '/src/assets/images/color_work_trilogia_1795365610557.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_work_trilogia_1795365610557.jpg',
      '/src/assets/images/work_trilogia_carvalho_1795365187400.jpg',
      '/assets/aistudio/image_f7f5a308.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Dense Portuguese oak left to weather outdoors so bark stripping, knots, and radial fissures age naturally.',
      },
      {
        label: 'Form',
        text: 'Deep horizontal cuts, helical twists, and geometric notched recesses give each trunk an unmistakable bodily stance.',
      },
      {
        label: 'Context',
        text: 'Installed in historic granite courtyards in Portugal in direct visual conversation with the Atlantic hills of Sintra.',
      },
    ],
    featured: true,
  },
  {
    id: 'habitat-radialsystem',
    floor: '20',
    title: 'Habitat (Radialsystem V)',
    location: 'BERLIN, DE',
    year: '2010',
    typology: 'INSTALLATION',
    portfolioCategory: 'MEDIA / INSTALLATION',
    categoryLine: 'INSTALLATION & PERFORMANCE · TIMBER & SOUND',
    medium: 'Modular timber lattice, choreography, and soundscape',
    context: 'Radialsystem V, Berlin · 2010',
    lead: 'Cross-disciplinary co-production with dance collective LaborGras at Radialsystem V, Berlin, uniting a habitable timber structure with movement and sound.',
    image: '/src/assets/images/color_work_habitat_1795365610197.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_work_habitat_1795365610197.jpg',
      '/src/assets/images/work_habitat_radialsystem_1795365186947.jpg',
      '/assets/aistudio/image_e7ea2586.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Triangulated timber planks and structural frames assemble into a walkable terrain of ramps, thresholds, and acoustic cavities.',
      },
      {
        label: 'Form',
        text: 'Performative architecture where each angled beam carries both structural tension and the choreographic trajectories of the performers.',
      },
      {
        label: 'Context',
        text: 'Produced in 2010 at Radialsystem V with support from the Capital Berlin Cultural Fund in collaboration with LaborGras.',
      },
    ],
    featured: true,
  },
  {
    id: 'portal-dolmen',
    floor: '19',
    title: 'Portal & Dolmen Geometry',
    location: 'SINTRA / CASCAIS, PT',
    year: '2020',
    typology: 'SCULPTURE',
    portfolioCategory: 'STONE',
    categoryLine: 'SCULPTURE · STONE & CHARRED OAK MONOLITH',
    medium: 'Granite piers and carved oak lintel',
    context: 'Sintra / Cascais · 2020',
    lead: 'Vertical trilithon portal where two cleft granite piers support a charred oak lintel, framing an essential threshold between mass and light.',
    image: '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
    imageOrientation: 'vertical',
    gallery: [
      '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
      '/src/assets/images/hero_monolith_oak_stone_1795365187030.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Direct material tension between split grey granite, rough-dressed stone blocks, and deeply notched blackened oak.',
      },
      {
        label: 'Form',
        text: 'Stripped trilithic composition reduced to vertical lift, horizontal lintel bearing, and central spatial aperture.',
      },
      {
        label: 'Context',
        text: 'Developed within the exhibition cycle connecting megalithic sign systems with contemporary architectural space in Sintra.',
      },
    ],
    featured: false,
  },
  {
    id: 'stepped-granite-study',
    floor: '18',
    title: 'Incised Granite Monolith',
    location: 'SINTRA, PT',
    year: '2017',
    typology: 'SCULPTURE',
    portfolioCategory: 'STONE',
    categoryLine: 'SCULPTURE · GEOMETRIC RELIEF GRANITE',
    medium: 'Carved and sawn grey granite',
    context: 'Sintra · 2017',
    lead: 'Compact granite block cut with orthogonal steps and recessed chambers that catch and measure daylight across its mineral surfaces.',
    image: '/assets/aistudio/image_24aab1ca.png',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/image_24aab1ca.png',
      '/assets/aistudio/slider_02_8fd2adff.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Tight-grained Portuguese granite pairing razor-sharp sawn planes with raw quarry-split flank faces.',
      },
      {
        label: 'Form',
        text: 'Orthogonal subtractions transform a solid cube into a quiet architectural citadel of stepped shadows and crisp edges.',
      },
      {
        label: 'Context',
        text: 'Carved at the Sintra studio as part of ongoing research uniting sculptural monoliths and spatial proportion.',
      },
    ],
    featured: false,
  },
  {
    id: 'twin-basalt-threshold',
    floor: '17',
    title: 'Twin Basalt Threshold',
    location: 'COLARES, SINTRA, PT',
    year: '2016',
    typology: 'SCULPTURE',
    portfolioCategory: 'STONE',
    categoryLine: 'SCULPTURE · PAIRED DARK STONE MONOLITHS',
    medium: 'Dressed dark basalt and granite',
    context: 'Colares, Sintra · 2016',
    lead: 'Two strictly proportioned dark stone monoliths held inches apart so a narrow cruciform slit of light activates the interior gap.',
    image: '/assets/aistudio/slider_02_8fd2adff.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/slider_02_8fd2adff.jpg',
      '/assets/aistudio/image_24aab1ca.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'High-density dark stone worked to calm matte planes with subtly chamfered arrises.',
      },
      {
        label: 'Form',
        text: 'The narrow void between the two slabs functions as an active drawing line cutting vertically and horizontally across the mass.',
      },
      {
        label: 'Context',
        text: 'Representative work from the minimalist Sintra stone series focused on interval and equilibrium.',
      },
    ],
    featured: false,
  },
  {
    id: 'interlocking-limestone',
    floor: '16',
    title: 'Interlocking Limestone Volume',
    location: 'PERO PINHEIRO, SINTRA, PT',
    year: '2015',
    typology: 'SCULPTURE',
    portfolioCategory: 'STONE',
    categoryLine: 'SCULPTURE · INTERLOCKED STONE BLOCKS',
    medium: 'Carved pale limestone',
    context: 'Pero Pinheiro, Sintra · 2015',
    lead: 'Mortarless interlocking blocks of pale limestone bound solely by geometric cutting, resting in tense gravity balance.',
    image: '/assets/aistudio/slider_03_3c3f44fb.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/slider_03_3c3f44fb.jpg',
      '/assets/aistudio/slider_02_8fd2adff.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Fine-grained pale Sintra limestone alternating smooth satin tool finishes with raw split grain.',
      },
      {
        label: 'Form',
        text: 'Interleaved volumes enclose a dark interior threshold through pure dry-joint geometry.',
      },
      {
        label: 'Context',
        text: 'Created in dialogue with the stone quarries and masonry workshops of Pero Pinheiro near Sintra.',
      },
    ],
    featured: false,
  },
  {
    id: 'folded-steel-horizon',
    floor: '15',
    title: 'Folded Steel Horizon',
    location: 'ATTENDORN / SINTRA',
    year: '2018',
    typology: 'SITE & PUBLIC',
    portfolioCategory: 'STEEL',
    categoryLine: 'SCULPTURE · BRUSHED STAINLESS STEEL OUTDOORS',
    medium: 'Folded brushed stainless steel sheet',
    context: 'Open Space / Germany & Portugal · 2018',
    lead: 'Taut folded planes of brushed stainless steel capture diffused daylight and cut an incisive geometric horizon across open terrain.',
    image: '/assets/aistudio/slider_04_4f53d0ea.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/slider_04_4f53d0ea.jpg',
      '/assets/aistudio/image_12ed1e67.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Heavy-gauge stainless steel finished with directional brushing that softens glare into quiet tonal gradients.',
      },
      {
        label: 'Form',
        text: 'A continuous sheet bent into two rising cantilever vectors grounded without an external pedestal.',
      },
      {
        label: 'Context',
        text: 'Engineered for open public landscapes, balancing razor-thin sheet edges against structural permanence.',
      },
    ],
    featured: false,
  },
  {
    id: 'angular-stainless-study',
    floor: '14',
    title: 'Angular Steel Cantilever',
    location: 'BERLIN / SINTRA',
    year: '2016',
    typology: 'SITE & PUBLIC',
    portfolioCategory: 'STEEL',
    categoryLine: 'SCULPTURE · ARTICULATED STEEL PLANES',
    medium: 'Folded stainless steel',
    context: 'Berlin / Sintra · 2016',
    lead: 'Outdoor steel composition whose closed dihedral folds cast deep interior shadows that shift dramatically as the viewer walks around the piece.',
    image: '/assets/aistudio/image_12ed1e67.png',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/image_12ed1e67.png',
      '/assets/aistudio/slider_04_4f53d0ea.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Matte-brushed structural steel planes highlighting every crease and welded seam as a graphic line.',
      },
      {
        label: 'Form',
        text: 'Angular facets fold inward to form a self-supporting spatial vessel open toward the sky.',
      },
      {
        label: 'Context',
        text: 'Part of Volker Schnüttgen’s ongoing investigation of folded metal forms across Germany and Portugal.',
      },
    ],
    featured: false,
  },
  {
    id: 'split-oak-plinth',
    floor: '13',
    title: 'Split Oak Monograph Study',
    location: 'SINTRA, PT',
    year: '2017',
    typology: 'SCULPTURE',
    portfolioCategory: 'WOOD',
    categoryLine: 'SCULPTURE · CARVED OAK TIMBER',
    medium: 'Solid oak log on split timber plinth',
    context: 'Sintra · 2017',
    lead: 'A heavy oak section scored with deep longitudinal grooves rests poised across a split two-part plinth carved from the same timber.',
    image: '/assets/aistudio/image_f7f5a308.png',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/image_f7f5a308.png',
      '/src/assets/images/practice_sculptor_tools_stone_1795365187131.jpg',
      '/src/assets/images/color_practice_studio_1795365610802.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Air-dried solid oak timber cut along growth tension lines to preserve the raw expressive character of end-grain and bark.',
      },
      {
        label: 'Form',
        text: 'Immediate interplay between the organic mass of the horizontal trunk and the orthogonal split geometry of its base.',
      },
      {
        label: 'Context',
        text: 'Key studio piece uniting engraving discipline, incision, and volumetric balance in Sintra.',
      },
    ],
    featured: false,
  },
  {
    id: 'fluted-oak-column',
    floor: '12',
    title: 'Fluted Oak Column',
    location: 'SINTRA / BREMEN',
    year: '2014',
    typology: 'SCULPTURE',
    portfolioCategory: 'WOOD',
    categoryLine: 'SCULPTURE · CARVED OAK MONOLITH',
    medium: 'Oak carved with gouge and adze',
    context: 'Sintra / Bremen · 2014',
    lead: 'Standing oak trunk carved with rhythmic vertical flutes and pierced through its axis by a tall slit of ambient light.',
    image: '/assets/aistudio/slider_01_95d9ad15.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/assets/aistudio/slider_01_95d9ad15.jpg',
      '/assets/aistudio/image_f7f5a308.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Single monumental section of seasoned oak hand-worked with vertical channels catching sidelight.',
      },
      {
        label: 'Form',
        text: 'Vertical stele profile divided along its spine by an aperture that draws background space into the core of the sculpture.',
      },
      {
        label: 'Context',
        text: 'Bridges his early training in engraving and sculpture at the Bremen University of Arts with his mature Sintra timber works.',
      },
    ],
    featured: false,
  },
  {
    id: 'studio-maquettes-series',
    floor: '11',
    title: 'Sintra Spatial Maquettes',
    location: 'SINTRA, PT',
    year: '2013',
    typology: 'SERIES',
    portfolioCategory: 'STONE',
    categoryLine: 'SERIES · STONE & OAK STUDIES',
    medium: 'Stone, oak wood, and scale models',
    context: 'Sintra Studio · 2013',
    lead: 'Family of small-scale models in granite, limestone, and oak arranged across the Sintra studio table to test proportion, locking joints, and cadence.',
    image: '/src/assets/images/color_studio_sintra_1795365610011.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/color_studio_sintra_1795365610011.jpg',
      '/src/assets/images/studio_sintra_archive_1795365186953.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Direct studio fragments carved in the exact granite, limestone, and oak used in monumental works.',
      },
      {
        label: 'Form',
        text: 'Intimate lexicon of arches, stepped cubes, towers, and archaic silhouettes lined up for spatial comparison.',
      },
      {
        label: 'Context',
        text: 'Living research archive maintained at the Sintra workshop—matrix of many public and gallery installations.',
      },
    ],
    featured: false,
  },
  {
    id: 'window-threshold-berlin',
    floor: '10',
    title: 'Frame & Choreographic Aperture',
    location: 'BERLIN, DE',
    year: '2011',
    typology: 'INSTALLATION',
    portfolioCategory: 'MEDIA / INSTALLATION',
    categoryLine: 'MEDIA / INSTALLATION · SCULPTURE & BODY',
    medium: 'Monumental carved oak aperture and live performance',
    context: 'Berlin · 2011',
    lead: 'A rectangular aperture carved directly through a massive oak block frames dancers in motion as a living optical image inside solid timber.',
    image: '/assets/aistudio/image_e7ea2586.png',
    imageOrientation: 'vertical',
    gallery: [
      '/assets/aistudio/image_e7ea2586.png',
      '/src/assets/images/color_work_habitat_1795365610197.jpg',
      '/src/assets/images/work_habitat_radialsystem_1795365186947.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Thick carved oak timber preserving chainsaw and chisel hatching across its broad architectural face.',
      },
      {
        label: 'Form',
        text: 'The carved opening functions simultaneously as window frame, optical screen, and spatial passage.',
      },
      {
        label: 'Context',
        text: 'Performative extension of the Berlin collaboration with LaborGras bridging static mass and moving bodies.',
      },
    ],
    featured: false,
  },
  {
    id: 'calouste-gulbenkian-study',
    floor: '09',
    title: 'Berlin Spatial Sound & Object Study',
    location: 'BERLIN, DE',
    year: '2004',
    typology: 'INSTALLATION',
    portfolioCategory: 'MEDIA / INSTALLATION',
    categoryLine: 'MEDIA / INSTALLATION · SOUND & OBJECT',
    medium: 'Interactive spatial installation and audio architecture',
    context: 'Calouste Gulbenkian Foundation Grant, Berlin · 2004',
    lead: 'Time-based media study created in Berlin uniting structural timber framing, spatial sensing, and acoustic resonance shaped by visitor movement.',
    image: '/src/assets/images/work_habitat_radialsystem_1795365186947.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/work_habitat_radialsystem_1795365186947.jpg',
      '/assets/aistudio/image_e7ea2586.png',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Structural wood trusses integrated with discrete spatial transducers and room-scaled acoustic projections.',
      },
      {
        label: 'Form',
        text: 'An open architectural environment in which footsteps and proximity continuously retune silence and resonance.',
      },
      {
        label: 'Context',
        text: 'Produced during Schnüttgen’s 2004 Calouste Gulbenkian Foundation scholarship in Berlin ahead of his 2008 Master Degree in Media Art at FBAUP.',
      },
    ],
    featured: false,
  },
  {
    id: 'der-steinsetzer',
    floor: '08',
    title: 'Der Steinsetzer',
    location: 'ATTENDORN / BREMEN, DE',
    year: '1989',
    typology: 'SCULPTURE',
    portfolioCategory: 'STONE',
    categoryLine: 'EARLY WORK · STONE SCULPTURE',
    medium: 'Hand-carved natural stone',
    context: 'Germany · 1989',
    lead: 'Landmark early German stone sculpture establishing Schnüttgen’s enduring inquiry into mineral weight, geometric placement, and site memory.',
    image: '/src/assets/images/work_abrigo_i_ii_1795365187336.jpg',
    imageOrientation: 'horizontal',
    gallery: [
      '/src/assets/images/work_abrigo_i_ii_1795365187336.jpg',
      '/assets/aistudio/slider_02_8fd2adff.jpg',
    ],
    steps: [
      {
        label: 'Material',
        text: 'Dense quarried stone shaped with hand chisels and mallet to foreground elementary mass and surface grain.',
      },
      {
        label: 'Form',
        text: 'Grounded, austere posture treating the physical act of setting stone on earth as a lasting sculptural sign.',
      },
      {
        label: 'Context',
        text: 'Executed in Germany in 1989 following his Bremen University of Arts studies, four years before relocating permanently to Sintra.',
      },
    ],
    featured: false,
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
      '/src/assets/images/color_hero_oak_stone_1795365610296.jpg',
      '/src/assets/images/color_work_bosque_1795365610346.jpg',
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
      'Venue: Centro Cultural de Cascais, Portugal',
      'Curation: Helena Mendes Pereira (zet gallery)',
      'Materials: Oak wood, granite, basalt, limestone & spatial sound',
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
          'Local: Centro Cultural de Cascais, Portugal',
          'Curadoria: Helena Mendes Pereira (zet gallery)',
          'Materiais: Carvalho, granito, basalto, calcário e som espacial',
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
          'Ausstellungsort: Centro Cultural de Cascais, Portugal',
          'Kuration: Helena Mendes Pereira (zet gallery)',
          'Materialien: Eichenholz, Granit, Basalt, Kalkstein & Klang',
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
    image: '/src/assets/images/color_work_trilogia_1795365610557.jpg',
    gallery: [
      '/src/assets/images/color_work_trilogia_1795365610557.jpg',
      '/src/assets/images/color_studio_sintra_1795365610011.jpg',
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
      'Curatorial exercise: Helena Mendes Pereira',
      'Artists: Volker Schnüttgen & Domingos Loureiro',
      'Focus: Sculpture, gesture, spatial counterpoint',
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
          'Exercício curatorial: Helena Mendes Pereira',
          'Artistas: Volker Schnüttgen & Domingos Loureiro',
          'Foco: Escultura, gesto, contraponto espacial',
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
          'Kuratorisches Projekt: Helena Mendes Pereira',
          'Künstler: Volker Schnüttgen & Domingos Loureiro',
          'Schwerpunkt: Skulptur, Geste, räumlicher Kontrapunkt',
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
      '/assets/aistudio/image_f7f5a308.png',
      '/src/assets/images/work_livros_2021_1795365187360.jpg',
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
      'Critical essays: Gisela Rosenthal and contributing authors',
      'Period covered: 1986 — 2021 (35 years of work)',
      'Key documented works: Der Steinsetzer, Habitat, Abrigo I e II, O Bosque, Livros',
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
          'Ensaios críticos: Gisela Rosenthal e autores convidados',
          'Período documentado: 1986 — 2021 (35 anos de obra)',
          'Obras principais: Der Steinsetzer, Habitat, Abrigo I e II, O Bosque, Livros',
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
          'Kritische Texte: Gisela Rosenthal und Mitautoren',
          'Dokumentierter Zeitraum: 1986 — 2021 (35 Werkjahre)',
          'Schlüsselwerke: Der Steinsetzer, Habitat, Abrigo I e II, O Bosque, Livros',
        ],
      },
    },
  },
];
