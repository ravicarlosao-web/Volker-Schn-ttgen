import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  sortProjectsByIndex,
  type JournalEntry,
  type PortfolioCategoryItem,
  type ProjectItem,
} from '../data/formtectureData';
import {
  createEmptySiteContent,
  type SiteContent,
} from '../data/siteContent';

export interface TursoMetaInfo {
  scheme: string;
  tokenConfigured: boolean;
  urlFingerprint: string | null;
  hostFingerprint: string | null;
  rejectionReason?: string | null;
}

export interface PortfolioDataMeta {
  source: 'turso' | 'sqlite' | 'memory' | 'fallback';
  dbConnected: boolean;
  tursoConfigured: boolean;
  tursoMeta?: TursoMetaInfo;
  tablesPresent: number;
  schemaTables?: string[];
  counts?: {
    siteSettings: number;
    heroImages: number;
    categories: number;
    projects: number;
    journalEntries: number;
  };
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
    schemaTables: [],
    counts: {
      siteSettings: 0,
      heroImages: 0,
      categories: 0,
      projects: 0,
      journalEntries: 0,
    },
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

function normalizeClientAssetUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let trimmed = raw.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return '';
  if (/^http:\/\/res\.cloudinary\.com\//i.test(trimmed)) {
    trimmed = `https://${trimmed.slice(7)}`;
  }
  return trimmed;
}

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
      const maxAttempts = options?.silent ? 1 : 3;
      let lastError = 'Network error loading portfolio from database.';

      try {
        for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 12000);
          try {
            const res = await fetch(`/api/portfolio?_ts=${Date.now()}`, {
              cache: 'no-store',
              signal: controller.signal,
              headers: {
                'Cache-Control': 'no-cache',
              },
            });
            window.clearTimeout(timeoutId);
            if (!res.ok) {
              const body = (await res.json().catch(() => ({}))) as {
                error?: string;
                tursoMeta?: TursoMetaInfo;
              };
              lastError = body.error || `Unable to load database content (${res.status}).`;
              if (res.status >= 500 && attempt < maxAttempts) {
                await new Promise((r) => setTimeout(r, 350 * attempt));
                continue;
              }
              if (body.tursoMeta) {
                setData((prev) => ({
                  ...prev,
                  dataMeta: {
                    ...prev.dataMeta,
                    tursoMeta: body.tursoMeta,
                  },
                }));
              }
              setError(lastError);
              return null;
            }
            const json = (await res.json()) as Partial<PortfolioPayload>;
            const validHeroImages = Array.isArray(json.heroImages)
              ? json.heroImages.map(normalizeClientAssetUrl).filter(Boolean)
              : [];
            const fallbackSingleHero = normalizeClientAssetUrl(json.heroImage);
            const resolvedHeroImages =
              validHeroImages.length > 0
                ? validHeroImages
                : fallbackSingleHero
                  ? [fallbackSingleHero]
                  : [];
            const heroImage = resolvedHeroImages[0] ?? '';

            const normalizedCategories = Array.isArray(json.categories)
              ? json.categories.map((cat) => ({
                  ...cat,
                  image: normalizeClientAssetUrl(cat.image),
                }))
              : [];

            const normalizedProjects = Array.isArray(json.projects)
              ? sortProjectsByIndex(
                  json.projects.map((p) => ({
                    ...p,
                    image: normalizeClientAssetUrl(p.image),
                    gallery: Array.isArray(p.gallery)
                      ? p.gallery.map(normalizeClientAssetUrl).filter(Boolean)
                      : [],
                    ...(Array.isArray(p.closingImages)
                      ? {
                          closingImages: p.closingImages
                            .map(normalizeClientAssetUrl)
                            .filter(Boolean)
                            .slice(0, 2),
                        }
                      : {}),
                  })),
                  normalizedCategories.map((c) => c.id),
                )
              : [];

            const normalizedJournal = Array.isArray(json.journalEntries)
              ? json.journalEntries.map((j) => ({
                  ...j,
                  image: normalizeClientAssetUrl(j.image),
                  gallery: Array.isArray(j.gallery)
                    ? j.gallery.map(normalizeClientAssetUrl).filter(Boolean)
                    : [],
                }))
              : [];

            const nextPayload: PortfolioPayload = {
              heroImage,
              heroImages: resolvedHeroImages,
              practiceImage: normalizeClientAssetUrl(json.practiceImage),
              modelImage: normalizeClientAssetUrl(json.modelImage),
              categories: normalizedCategories,
              projects: normalizedProjects,
              journalEntries: normalizedJournal,
              siteContent:
                json.siteContent && typeof json.siteContent === 'object'
                  ? json.siteContent
                  : createEmptySiteContent(),
              staticCodePurged: Boolean(json.staticCodePurged ?? true),
              dataMeta:
                json.dataMeta && typeof json.dataMeta === 'object'
                  ? {
                      source: json.dataMeta.source ?? 'turso',
                      dbConnected: Boolean(json.dataMeta.dbConnected),
                      tursoConfigured: Boolean(json.dataMeta.tursoConfigured),
                      tursoMeta: json.dataMeta.tursoMeta,
                      tablesPresent: Number(json.dataMeta.tablesPresent ?? 0),
                      schemaTables: Array.isArray(json.dataMeta.schemaTables)
                        ? json.dataMeta.schemaTables
                        : [],
                      counts: json.dataMeta.counts,
                      fetchedAt: String(json.dataMeta.fetchedAt ?? new Date().toISOString()),
                    }
                  : {
                      source: 'turso',
                      dbConnected: true,
                      tursoConfigured: false,
                      tablesPresent: 0,
                      schemaTables: [],
                      fetchedAt: new Date().toISOString(),
                    },
            };

            setData(nextPayload);
            setError(null);
            return nextPayload;
          } catch (fetchErr) {
            window.clearTimeout(timeoutId);
            lastError =
              fetchErr instanceof Error && fetchErr.name === 'AbortError'
                ? 'Timed out waiting for database response (/api/portfolio).'
                : 'Network error loading portfolio from database.';
            if (attempt < maxAttempts) {
              await new Promise((r) => setTimeout(r, 350 * attempt));
              continue;
            }
          }
        }
        setError(lastError);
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
