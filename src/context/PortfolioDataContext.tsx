import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  HERO_IMAGE,
  HERO_IMAGES,
  JOURNAL_ENTRIES,
  MODEL_IMAGE,
  PORTFOLIO_CATEGORIES,
  PRACTICE_IMAGE,
  PROJECTS,
  type JournalEntry,
  type PortfolioCategoryItem,
  type ProjectItem,
} from '../data/formtectureData';
import {
  createDefaultSiteContent,
  createEmptySiteContent,
  type SiteContent,
} from '../data/siteContent';

export interface PortfolioDataMeta {
  source: 'turso' | 'sqlite' | 'memory' | 'fallback';
  dbConnected: boolean;
  tursoConfigured: boolean;
  tablesPresent: number;
  fetchedAt: string;
}

export interface PortfolioPayload {
  heroImage: string;
  heroImages: string[];
  practiceImage: string;
  modelImage: string;
  categories: PortfolioCategoryItem[];
  projects: ProjectItem[];
  journalEntries: JournalEntry[];
  siteContent: SiteContent;
  staticCodePurged: boolean;
  dataMeta: PortfolioDataMeta;
}

interface PortfolioDataContextValue extends PortfolioPayload {
  loading: boolean;
  loadedOnce: boolean;
  error: string | null;
  refreshPortfolio: () => Promise<PortfolioPayload | null>;
}

const INITIAL_PAYLOAD: PortfolioPayload = {
  heroImage: HERO_IMAGE,
  heroImages: HERO_IMAGES,
  practiceImage: PRACTICE_IMAGE,
  modelImage: MODEL_IMAGE,
  categories: PORTFOLIO_CATEGORIES,
  projects: PROJECTS,
  journalEntries: JOURNAL_ENTRIES,
  siteContent: createDefaultSiteContent(),
  staticCodePurged: false,
  dataMeta: {
    source: 'fallback',
    dbConnected: false,
    tursoConfigured: false,
    tablesPresent: 0,
    fetchedAt: '',
  },
};

const PortfolioDataContext = createContext<PortfolioDataContextValue>({
  ...INITIAL_PAYLOAD,
  loading: false,
  loadedOnce: false,
  error: null,
  refreshPortfolio: async () => null,
});

export function PortfolioDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [data, setData] = useState<PortfolioPayload>(INITIAL_PAYLOAD);
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshPortfolio = useCallback(async (): Promise<PortfolioPayload | null> => {
    setLoading(true);
    try {
      const res = await fetch(`/api/portfolio?_ts=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
        },
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error || `Unable to load database content (${res.status}).`);
        return null;
      }
      const json = (await res.json()) as Partial<PortfolioPayload>;
      const validHeroImages = Array.isArray(json.heroImages)
        ? json.heroImages
            .filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
            .map((u) => u.trim())
        : [];
      const fallbackSingleHero =
        typeof json.heroImage === 'string' ? json.heroImage.trim() : '';
      const resolvedHeroImages =
        validHeroImages.length > 0
          ? validHeroImages
          : fallbackSingleHero
            ? [fallbackSingleHero]
            : [];
      const heroImage = resolvedHeroImages[0] ?? '';

      const nextPayload: PortfolioPayload = {
        heroImage,
        heroImages: resolvedHeroImages,
        practiceImage:
          typeof json.practiceImage === 'string' ? json.practiceImage.trim() : '',
        modelImage:
          typeof json.modelImage === 'string' ? json.modelImage.trim() : '',
        categories: Array.isArray(json.categories) ? json.categories : [],
        projects: Array.isArray(json.projects) ? json.projects : [],
        journalEntries: Array.isArray(json.journalEntries)
          ? json.journalEntries
          : [],
        siteContent:
          json.siteContent && typeof json.siteContent === 'object'
            ? json.siteContent
            : createEmptySiteContent(),
        staticCodePurged: Boolean(json.staticCodePurged),
        dataMeta:
          json.dataMeta && typeof json.dataMeta === 'object'
            ? {
                source: json.dataMeta.source ?? 'sqlite',
                dbConnected: Boolean(json.dataMeta.dbConnected),
                tursoConfigured: Boolean(json.dataMeta.tursoConfigured),
                tablesPresent: Number(json.dataMeta.tablesPresent ?? 0),
                fetchedAt: String(json.dataMeta.fetchedAt ?? new Date().toISOString()),
              }
            : {
                source: 'sqlite',
                dbConnected: true,
                tursoConfigured: false,
                tablesPresent: 0,
                fetchedAt: new Date().toISOString(),
              },
      };

      setData(nextPayload);
      setError(null);
      return nextPayload;
    } catch {
      setError('Network error loading portfolio from database.');
      return null;
    } finally {
      setLoadedOnce(true);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPortfolio();
  }, [refreshPortfolio]);

  return (
    <PortfolioDataContext.Provider
      value={{
        ...data,
        loading,
        loadedOnce,
        error,
        refreshPortfolio,
      }}
    >
      {children}
    </PortfolioDataContext.Provider>
  );
}

export function usePortfolioData(): PortfolioDataContextValue {
  return useContext(PortfolioDataContext);
}
