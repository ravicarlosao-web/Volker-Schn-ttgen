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
  staticCodePurged: false,
};

const PortfolioDataContext = createContext<PortfolioDataContextValue>({
  ...EMPTY_PAYLOAD,
  loading: true,
  loadedOnce: false,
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

  const refreshPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/portfolio', { cache: 'no-store' });
      if (!res.ok) return;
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
        staticCodePurged: Boolean(json.staticCodePurged),
      });
      setLoadedOnce(true);
    } catch {
      // Keep current DB state cleanly if API is temporarily unavailable
    } finally {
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
