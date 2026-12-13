import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type {
  JournalEntry,
  PortfolioCategoryItem,
  ProjectItem,
} from '../data/formtectureData';
import {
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

interface RefreshOptions {
  silent?: boolean;
}

interface PortfolioDataContextValue extends PortfolioPayload {
  loading: boolean;
  loadedOnce: boolean;
  error: string | null;
  refreshPortfolio: (options?: RefreshOptions) => Promise<PortfolioPayload | null>;
}

const INITIAL_PAYLOAD: PortfolioPayload = {
  heroImage: '',
  heroImages: [],
  practiceImage: '',
  modelImage: '',
  categories: [],
  projects: [],
  journalEntries: [],
  siteContent: createEmptySiteContent(),
  staticCodePurged: true,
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

  const refreshPortfolio = useCallback(
    async (options?: RefreshOptions): Promise<PortfolioPayload | null> => {
      if (!options?.silent) {
        setLoading(true);
      }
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
          staticCodePurged: Boolean(json.staticCodePurged ?? true),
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
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    void refreshPortfolio();
  }, [refreshPortfolio]);

  useEffect(() => {
    let lastAutoRefreshAt = Date.now();
    const handleFocusOrVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastAutoRefreshAt < 15000) return;
      lastAutoRefreshAt = now;
      void refreshPortfolio({ silent: true });
    };

    document.addEventListener('visibilitychange', handleFocusOrVisible);
    window.addEventListener('focus', handleFocusOrVisible);
    return () => {
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      window.removeEventListener('focus', handleFocusOrVisible);
    };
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
