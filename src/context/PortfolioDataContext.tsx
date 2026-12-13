import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  type JournalEntry,
  type PortfolioCategoryItem,
  type ProjectItem,
} from '../data/formtectureData';
import {
  createEmptySiteContent,
  type SiteContent,
} from '../data/siteContent';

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
}

interface PortfolioDataContextValue extends PortfolioPayload {
  loading: boolean;
  loadedOnce: boolean;
  error: string | null;
  refreshPortfolio: () => Promise<void>;
}

const EMPTY_PAYLOAD: PortfolioPayload = {
  heroImage: '',
  heroImages: [],
  practiceImage: '',
  modelImage: '',
  categories: [],
  projects: [],
  journalEntries: [],
  siteContent: createEmptySiteContent(),
  staticCodePurged: true,
};

const PortfolioDataContext = createContext<PortfolioDataContextValue>({
  ...EMPTY_PAYLOAD,
  loading: true,
  loadedOnce: false,
  error: null,
  refreshPortfolio: async () => {},
});

export function PortfolioDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [data, setData] = useState<PortfolioPayload>(EMPTY_PAYLOAD);
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/portfolio', { cache: 'no-store' });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error || `Unable to load database content (${res.status}).`);
        return;
      }
      const json = (await res.json()) as Partial<PortfolioPayload>;
      const resolvedHeroImages = Array.isArray(json.heroImages)
        ? json.heroImages.filter(
            (u): u is string => typeof u === 'string' && u.trim().length > 0,
          )
        : [];
      const fallbackSingleHero =
        typeof json.heroImage === 'string' ? json.heroImage.trim() : '';
      const heroImage = resolvedHeroImages[0] ?? fallbackSingleHero;

      setData({
        heroImage,
        heroImages: resolvedHeroImages,
        practiceImage:
          typeof json.practiceImage === 'string' ? json.practiceImage : '',
        modelImage:
          typeof json.modelImage === 'string' ? json.modelImage : '',
        categories: Array.isArray(json.categories) ? json.categories : [],
        projects: Array.isArray(json.projects) ? json.projects : [],
        journalEntries: Array.isArray(json.journalEntries)
          ? json.journalEntries
          : [],
        siteContent:
          json.siteContent && typeof json.siteContent === 'object'
            ? json.siteContent
            : createEmptySiteContent(),
        staticCodePurged: true,
      });
      setError(null);
    } catch {
      setError('Network error loading portfolio from database.');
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
