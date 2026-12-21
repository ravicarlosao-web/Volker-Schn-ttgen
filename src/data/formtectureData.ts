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
  detailImage?: string;
  detailImageOrientation?: CoverImageOrientation;
  gallery: string[];
  closingImages?: string[];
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

export function parseProjectIndexValue(raw: string | undefined): number {
  if (!raw) return Number.POSITIVE_INFINITY;
  const match = raw.trim().match(/\d+(?:[.,]\d+)?/);
  if (!match) return Number.POSITIVE_INFINITY;
  const parsed = Number.parseFloat(match[0].replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY;
}

export function compareProjectsByIndex(a: ProjectItem, b: ProjectItem): number {
  const numA = parseProjectIndexValue(a.floor);
  const numB = parseProjectIndexValue(b.floor);
  if (numA !== numB) {
    return numA - numB;
  }
  const floorCmp = (a.floor ?? '').localeCompare(b.floor ?? '', undefined, {
    numeric: true,
    sensitivity: 'base',
  });
  if (floorCmp !== 0) return floorCmp;
  return 0;
}

export function sortProjectsByIndex<T extends ProjectItem>(
  items: T[],
  categoryOrder?: string[],
): T[] {
  const rankMap =
    categoryOrder && categoryOrder.length > 0
      ? new Map(categoryOrder.map((id, index) => [id, index]))
      : null;

  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      if (rankMap) {
        const catA = a.item.portfolioCategory ?? '';
        const catB = b.item.portfolioCategory ?? '';
        if (catA !== catB) {
          const rankA = rankMap.get(catA) ?? Number.POSITIVE_INFINITY;
          const rankB = rankMap.get(catB) ?? Number.POSITIVE_INFINITY;
          if (rankA !== rankB) return rankA - rankB;
          return catA.localeCompare(catB, undefined, { sensitivity: 'base' });
        }
      }
      return compareProjectsByIndex(a.item, b.item) || a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

export function getNextProjectIndexLabel(
  items: ProjectItem[],
  categoryId?: string,
): string {
  const scoped = categoryId
    ? items.filter((item) => item.portfolioCategory === categoryId)
    : items;
  let maxVal = 0;
  for (const item of scoped) {
    const num = parseProjectIndexValue(item.floor);
    if (Number.isFinite(num) && num > maxVal) {
      maxVal = Math.floor(num);
    }
  }
  return String(maxVal + 1).padStart(2, '0');
}

