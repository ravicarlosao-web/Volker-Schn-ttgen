import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  CloudUpload,
  Database,
  ImagePlus,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import type {
  CategoryTranslation,
  ContentLocale,
  EnquiryItem,
  JournalEntry,
  JournalTranslation,
  PortfolioCategoryItem,
  ProjectItem,
  ProjectTranslation,
} from '../data/formtectureData';
import {
  createEmptySiteContent,
  extractYouTubeVideoId,
  type SiteContent,
  type SiteDisciplineItem,
  type SiteStatItem,
} from '../data/siteContent';

interface AdminPageProps {
  onExit: () => void;
}

type ContentLang = 'en' | ContentLocale;

type AdminTab =
  | 'hero'
  | 'categories'
  | 'works'
  | 'journal'
  | 'enquiries'
  | 'sync';

interface AuthStatusResponse {
  adminEnabled?: boolean;
  disabledReason?: string | null;
  needsSetup: boolean;
}

interface AdminSyncStats {
  totalImages: number;
  cloudinaryImages: number;
  remainingLocalAssets: number;
  syncedPercent: number;
  readyToMigrate: boolean;
  fullySynchronized: boolean;
}

interface AdminStorageCounts {
  siteImages: number;
  categories: number;
  projects: number;
  journal: number;
}

interface StaticSeedSummary {
  staticCodePurged: boolean;
  categoriesStaticCount: number;
  projectsStaticCount: number;
  journalStaticCount: number;
  siteSettingsStaticCount: number;
  totalStaticRecords: number;
}

interface AdminStorageState {
  tursoCloud: boolean;
  persistenceEnabled: boolean;
  cloudinaryConfigured: boolean;
  staticCodePurged: boolean;
  staticSeedSummary: StaticSeedSummary;
  sync: AdminSyncStats;
  counts: AdminStorageCounts;
}

interface DatabaseTableEntry {
  name: string;
  exists: boolean;
  rowCount: number;
}

interface DatabaseVerificationReport {
  ok: boolean;
  status: 'SYNCHRONIZED' | 'PARTIAL_MEDIA' | 'EMPTY_OR_DROPPED';
  checkedAt: string;
  tursoCloud: boolean;
  persistenceEnabled: boolean;
  cloudinaryConfigured: boolean;
  allContentTablesExist: boolean;
  hasContent: boolean;
  tables: DatabaseTableEntry[];
  summary: {
    heroSlides: number;
    hasPracticeImage: boolean;
    hasSiteContent: boolean;
    categories: number;
    projects: number;
    journal: number;
    enquiries: number;
  };
  sync: AdminSyncStats;
}

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  onUploadFile: (file: File) => Promise<string | null>;
  cloudinaryConfigured: boolean;
  previewAspect?: string;
  allowClear?: boolean;
}

function ImageField({
  label,
  value,
  onChange,
  onUploadFile,
  cloudinaryConfigured,
  previewAspect = 'aspect-[16/10]',
  allowClear = false,
}: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  useEffect(() => {
    setPreviewError(false);
  }, [value]);

  const processFile = async (file: File | undefined) => {
    if (!file || isUploading) return;
    setIsUploading(true);
    try {
      const url = await onUploadFile(file);
      if (url) onChange(url);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    await processFile(file);
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    await processFile(file);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#595959]">
          {label}
        </span>
        {value && allowClear && (
          <button
            type="button"
            disabled={isUploading}
            onClick={() => onChange('')}
            className="font-mono text-[10px] tracking-[0.12em] uppercase text-red-700 hover:underline cursor-pointer disabled:opacity-50"
          >
            REMOVE
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="space-y-2.5">
          <div
            className={`w-full ${previewAspect} max-h-[240px] bg-black/5 border border-black/20 overflow-hidden`}
          >
            {previewError ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#fafafa]">
                <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-red-700">
                  IMAGE PREVIEW UNAVAILABLE
                </span>
                <span className="mt-1 font-mono text-[9px] text-[#666666] break-all line-clamp-2">
                  {value}
                </span>
              </div>
            ) : (
              <img
                src={value}
                alt={label}
                onError={() => setPreviewError(true)}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          {cloudinaryConfigured && (
            <div className="space-y-2">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="w-full inline-flex items-center justify-center gap-2 border border-black/30 px-3 py-2.5 font-mono text-[10px] tracking-[0.12em] uppercase text-black hover:bg-black hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>
                  {isUploading ? 'UPLOADING IMAGE...' : 'REPLACE PHOTO (CLOUDINARY)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput((prev) => !prev)}
                className="font-mono text-[9px] tracking-[0.12em] uppercase text-[#595959] hover:text-black underline cursor-pointer"
              >
                {showUrlInput ? 'HIDE IMAGE URL' : 'VIEW / PASTE IMAGE URL'}
              </button>
              {showUrlInput && (
                <input
                  type="text"
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full bg-white border border-black/20 px-2.5 py-1.5 font-mono text-[10px] text-black focus:border-black focus:outline-none"
                />
              )}
            </div>
          )}
        </div>
      ) : cloudinaryConfigured ? (
        <div className="space-y-2">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="w-full min-h-[132px] border border-dashed border-black/35 hover:border-black bg-[#fafafa] hover:bg-black/[0.03] px-4 py-6 flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-5 h-5 text-black/70" strokeWidth={1.5} />
            <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-black">
              {isUploading
                ? 'UPLOADING IMAGE...'
                : 'SELECT OR DROP IMAGE (CLOUDINARY)'}
            </span>
            <span className="font-mono text-[9px] tracking-[0.08em] uppercase text-[#666666]">
              JPG, PNG, WEBP OR GIF · MAX 5MB
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowUrlInput((prev) => !prev)}
            className="font-mono text-[9px] tracking-[0.12em] uppercase text-[#595959] hover:text-black underline cursor-pointer"
          >
            {showUrlInput ? 'HIDE URL INPUT' : 'OR PASTE HTTPS / CLOUDINARY URL'}
          </button>
          {showUrlInput && (
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
              className="w-full bg-white border border-black/20 px-2.5 py-1.5 font-mono text-[10px] text-black focus:border-black focus:outline-none"
            />
          )}
        </div>
      ) : null}

      {!cloudinaryConfigured && (
        <div className="border border-black/15 bg-[#fafafa] p-3 space-y-2">
          <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#595959]">
            DIRECT IMAGE URL (HTTPS OR /assets/...)
          </span>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://... or /assets/..."
            className="w-full bg-white border border-black/20 px-2.5 py-1.5 font-mono text-[10px] text-black focus:border-black focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}

function LanguageTabs({
  value,
  onChange,
  hasPt,
  hasDe,
}: {
  value: ContentLang;
  onChange: (lang: ContentLang) => void;
  hasPt: boolean;
  hasDe: boolean;
}) {
  const tabs: Array<{
    id: ContentLang;
    label: string;
    status: string;
  }> = [
    { id: 'en', label: 'EN · ENGLISH', status: 'PRIMARY' },
    { id: 'pt', label: 'PT · PORTUGUÊS', status: hasPt ? 'SET' : 'EMPTY' },
    { id: 'de', label: 'DE · DEUTSCH', status: hasDe ? 'SET' : 'EMPTY' },
  ];

  return (
    <div className="space-y-2 border border-black/15 bg-[#fafafa] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[9px] tracking-[0.16em] uppercase text-[#595959]">
          TEXT LANGUAGE / IDIOMA DO TEXTO
        </span>
        <span className="font-mono text-[9px] tracking-[0.1em] uppercase text-[#666666]">
          SAVED TOGETHER TO DATABASE
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {tabs.map((tab) => {
          const active = value === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`px-3 py-2 border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-black border-black/25 hover:border-black'
              }`}
            >
              <span className="block font-mono text-[10px] tracking-[0.12em] uppercase">
                {tab.label}
              </span>
              <span
                className={`block font-mono text-[9px] tracking-[0.1em] uppercase mt-0.5 ${
                  active ? 'text-white/70' : 'text-[#666666]'
                }`}
              >
                {tab.status}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const EMPTY_CATEGORY: PortfolioCategoryItem = {
  id: '',
  code: '05',
  title: '',
  categoryLine: '',
  metaLine: '',
  image: '',
  imageOrientation: 'vertical',
  translations: {},
};

function createEmptyProject(defaultCategory: string): ProjectItem {
  return {
    id: '',
    floor: '18',
    title: '',
    location: 'SINTRA, PT',
    year: String(new Date().getFullYear()),
    typology: 'SCULPTURE',
    portfolioCategory: defaultCategory || 'STONE',
    categoryLine: 'SCULPTURE · TERRITORIAL MATERIALITY',
    medium: 'OAK WOOD · STONE',
    context: 'SINTRA STUDIO',
    lead: '',
    image: '',
    imageOrientation: 'horizontal',
    gallery: [],
    steps: [
      { label: 'Material', text: '' },
      { label: 'Form', text: '' },
      { label: 'Context', text: '' },
    ],
    featured: true,
    translations: {},
  };
}

const EMPTY_JOURNAL: JournalEntry = {
  id: '',
  date: 'EXHIBITION · 2026',
  category: 'EXHIBITION',
  title: '',
  subtitle: '',
  image: '',
  gallery: [],
  creditLabel: '',
  creditValue: '',
  secondaryLabel: '',
  secondaryValue: '',
  introParagraphs: [],
  largeHeading: '',
  largeHeadingText: '',
  subHeading: '',
  subHeadingText: '',
  details: [],
  featured: true,
  translations: {},
};

function hasCategoryLocale(cat: PortfolioCategoryItem, loc: ContentLocale): boolean {
  const t = cat.translations?.[loc];
  return Boolean(
    t && (t.title?.trim() || t.categoryLine?.trim() || t.metaLine?.trim()),
  );
}

function hasWorkLocale(work: ProjectItem, loc: ContentLocale): boolean {
  const t = work.translations?.[loc];
  return Boolean(
    t &&
      (t.title?.trim() ||
        t.categoryLine?.trim() ||
        t.medium?.trim() ||
        t.context?.trim() ||
        t.lead?.trim() ||
        t.steps?.some((s) => Boolean(s.text?.trim()))),
  );
}

function hasJournalLocale(entry: JournalEntry, loc: ContentLocale): boolean {
  const t = entry.translations?.[loc];
  return Boolean(
    t &&
      (t.date?.trim() ||
        t.title?.trim() ||
        t.subtitle?.trim() ||
        t.creditLabel?.trim() ||
        t.creditValue?.trim() ||
        t.secondaryLabel?.trim() ||
        t.secondaryValue?.trim() ||
        t.largeHeading?.trim() ||
        t.largeHeadingText?.trim() ||
        t.subHeading?.trim() ||
        t.subHeadingText?.trim() ||
        (t.introParagraphs && t.introParagraphs.some((p) => Boolean(p.trim()))) ||
        (t.details && t.details.some((d) => Boolean(d.trim())))),
  );
}

export function AdminPage({ onExit }: AdminPageProps) {
  const {
    heroImages: liveHeroImages,
    practiceImage: livePracticeImage,
    categories,
    projects,
    journalEntries,
    siteContent: liveSiteContent,
    staticCodePurged: liveStaticCodePurged,
    dataMeta: liveDataMeta,
    error: portfolioError,
    loading: portfolioLoading,
    loadedOnce: portfolioLoadedOnce,
    refreshPortfolio,
  } = usePortfolioData();

  // Bearer token held strictly in React state (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [adminStorage, setAdminStorage] = useState<AdminStorageState>({
    tursoCloud: false,
    persistenceEnabled: true,
    cloudinaryConfigured: false,
    staticCodePurged: false,
    staticSeedSummary: {
      staticCodePurged: false,
      categoriesStaticCount: 0,
      projectsStaticCount: 0,
      journalStaticCount: 0,
      siteSettingsStaticCount: 0,
      totalStaticRecords: 0,
    },
    sync: {
      totalImages: 0,
      cloudinaryImages: 0,
      remainingLocalAssets: 0,
      syncedPercent: 0,
      readyToMigrate: false,
      fullySynchronized: false,
    },
    counts: {
      siteImages: 0,
      categories: 0,
      projects: 0,
      journal: 0,
    },
  });
  const [migrating, setMigrating] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState<{
    total: number;
    completed: number;
    failed: number;
    currentLabel: string;
  } | null>(null);
  const [lastMigrationSummary, setLastMigrationSummary] = useState<string | null>(
    null,
  );
  const [syncingDatabase, setSyncingDatabase] = useState(false);
  const [autoSyncingAll, setAutoSyncingAll] = useState(false);
  const [autoSyncStepLabel, setAutoSyncStepLabel] = useState<string | null>(null);
  const [purgingStatic, setPurgingStatic] = useState(false);
  const [lastDbSyncSummary, setLastDbSyncSummary] = useState<string | null>(
    null,
  );
  const [lastPurgeSummary, setLastPurgeSummary] = useState<string | null>(null);
  const [verifyingDb, setVerifyingDb] = useState(false);
  const [verifyReport, setVerifyReport] =
    useState<DatabaseVerificationReport | null>(null);
  const [wipingDb, setWipingDb] = useState(false);
  const [confirmWipeOpen, setConfirmWipeOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Login / First-run setup form
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Navigation & feedback
  const [activeTab, setActiveTab] = useState<AdminTab>('enquiries');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<{
    type: 'category' | 'work' | 'journal' | 'enquiry';
    id: string;
  } | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  // Editor refs for scroll-into-view when selecting Edit
  const categoryFormRef = useRef<HTMLFormElement | null>(null);
  const workFormRef = useRef<HTMLFormElement | null>(null);
  const journalFormRef = useRef<HTMLFormElement | null>(null);
  const sessionUploadedUrlsRef = useRef<Set<string>>(new Set());

  // Hero & Site images + SiteContent state (dirty-tracked so background refreshes never discard unsaved uploads/edits)
  const [heroDrafts, setHeroDraftsState] = useState<string[]>(liveHeroImages);
  const [heroDirty, setHeroDirty] = useState(false);
  const setHeroDrafts = useCallback(
    (updater: React.SetStateAction<string[]>) => {
      setHeroDirty(true);
      setHeroDraftsState(updater);
    },
    [],
  );

  const [practiceDraft, setPracticeDraftState] = useState(livePracticeImage);
  const [practiceDirty, setPracticeDirty] = useState(false);
  const setPracticeDraft = useCallback(
    (updater: React.SetStateAction<string>) => {
      setPracticeDirty(true);
      setPracticeDraftState(updater);
    },
    [],
  );

  const [heroSaving, setHeroSaving] = useState(false);
  const [activeUploadsCount, setActiveUploadsCount] = useState(0);
  const isAnyUploading = activeUploadsCount > 0;

  const [siteContentDraft, setSiteContentDraftState] = useState<SiteContent>(
    () => liveSiteContent ?? createEmptySiteContent(),
  );
  const [siteContentDirty, setSiteContentDirty] = useState(false);
  const setSiteContentDraft = useCallback(
    (updater: React.SetStateAction<SiteContent>) => {
      setSiteContentDirty(true);
      setSiteContentDraftState(updater);
    },
    [],
  );

  const [siteContentLang, setSiteContentLang] = useState<ContentLang>('en');
  const [siteContentSaving, setSiteContentSaving] = useState(false);

  // Category state
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [categoryLang, setCategoryLang] = useState<ContentLang>('en');
  const [categoryDraft, setCategoryDraft] = useState<PortfolioCategoryItem>(EMPTY_CATEGORY);
  const [categorySaving, setCategorySaving] = useState(false);

  // Works state
  const [worksSearch, setWorksSearch] = useState('');
  const [editingWorkId, setEditingWorkId] = useState<string | null>(null);
  const [workLang, setWorkLang] = useState<ContentLang>('en');
  const [workDraft, setWorkDraft] = useState<ProjectItem>(() =>
    createEmptyProject(categories[0]?.id ?? 'STONE'),
  );
  const [workSaving, setWorkSaving] = useState(false);
  const [workBatchUploadTotal, setWorkBatchUploadTotal] = useState(0);
  const workGalleryMultiInputRef = useRef<HTMLInputElement | null>(null);

  // Journal state
  const [editingJournalId, setEditingJournalId] = useState<string | null>(null);
  const [journalLang, setJournalLang] = useState<ContentLang>('en');
  const [journalDraft, setJournalDraft] = useState<JournalEntry>(EMPTY_JOURNAL);
  const [introText, setIntroText] = useState('');
  const [detailsText, setDetailsText] = useState('');
  const [journalIntroLangText, setJournalIntroLangText] = useState<
    Record<ContentLocale, string>
  >({ pt: '', de: '' });
  const [journalDetailsLangText, setJournalDetailsLangText] = useState<
    Record<ContentLocale, string>
  >({ pt: '', de: '' });
  const [journalSaving, setJournalSaving] = useState(false);

  // Enquiries state
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [enquiriesLoading, setEnquiriesLoading] = useState(false);
  const [enquiryFilter, setEnquiryFilter] = useState<'ALL' | 'NEW' | 'READ' | 'ARCHIVED'>('ALL');

  const notify = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    if (!portfolioLoadedOnce || heroDirty) return;
    setHeroDraftsState(liveHeroImages);
  }, [liveHeroImages, portfolioLoadedOnce, heroDirty]);

  useEffect(() => {
    if (!portfolioLoadedOnce || practiceDirty) return;
    setPracticeDraftState(livePracticeImage);
  }, [livePracticeImage, portfolioLoadedOnce, practiceDirty]);

  useEffect(() => {
    if (!portfolioLoadedOnce || siteContentDirty) return;
    setSiteContentDraftState(liveSiteContent ?? createEmptySiteContent());
  }, [liveSiteContent, portfolioLoadedOnce, siteContentDirty]);

  useEffect(() => {
    if (
      !editingWorkId &&
      categories.length > 0 &&
      !categories.some((c) => c.id === workDraft.portfolioCategory)
    ) {
      setWorkDraft((prev) => ({
        ...prev,
        portfolioCategory: categories[0].id,
      }));
    }
  }, [editingWorkId, categories, workDraft.portfolioCategory]);

  useEffect(() => {
    setConfirmDeleteTarget(null);
  }, [activeTab]);

  const loadAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth/status');
      if (res.ok) {
        const json = (await res.json()) as AuthStatusResponse;
        setAuthStatus(json);
      }
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  const adminFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      if (!token) throw new Error('Not authenticated');
      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${token}`);
      if (
        init.body &&
        !(init.body instanceof FormData) &&
        !headers.has('Content-Type')
      ) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        notify('err', 'Session expired. Please sign in again.');
      }
      return res;
    },
    [token, notify],
  );

  const cleanupUnusedSessionUploads = useCallback(
    async (candidateUrls: string[]) => {
      if (!token) return;
      const unique = Array.from(
        new Set(
          candidateUrls
            .map((u) => u.trim())
            .filter((u) => u && sessionUploadedUrlsRef.current.has(u)),
        ),
      );
      if (unique.length === 0) return;
      for (const url of unique) {
        sessionUploadedUrlsRef.current.delete(url);
      }
      try {
        await adminFetch('/api/admin/upload/cleanup', {
          method: 'POST',
          body: JSON.stringify({ urls: unique.slice(0, 30) }),
        });
      } catch {
        // Silent background cleanup — DB-active URLs are always protected on server
      }
    },
    [token, adminFetch],
  );

  const discardReplacedSessionUrl = useCallback(
    (oldUrl: string | undefined, nextUrl?: string) => {
      const trimmedOld = (oldUrl ?? '').trim();
      const trimmedNext = (nextUrl ?? '').trim();
      if (!trimmedOld || trimmedOld === trimmedNext) return;
      if (sessionUploadedUrlsRef.current.has(trimmedOld)) {
        void cleanupUnusedSessionUploads([trimmedOld]);
      }
    },
    [cleanupUnusedSessionUploads],
  );

  const refreshAdminStatus = useCallback(async () => {
    if (!token) return true;
    try {
      const statusRes = await adminFetch('/api/admin/status');
      if (statusRes.ok) {
        const statusJson = (await statusRes.json()) as Partial<AdminStorageState>;
        const canPersist = statusJson.persistenceEnabled ?? true;
        setAdminStorage((prev) => ({
          tursoCloud: Boolean(statusJson.tursoCloud),
          persistenceEnabled: canPersist,
          cloudinaryConfigured: Boolean(statusJson.cloudinaryConfigured),
          staticCodePurged: Boolean(statusJson.staticCodePurged),
          staticSeedSummary: statusJson.staticSeedSummary ?? prev.staticSeedSummary,
          sync: statusJson.sync ?? prev.sync,
          counts: statusJson.counts ?? prev.counts,
        }));
        return canPersist;
      }
    } catch {
      // Keep prior status cleanly
    }
    return true;
  }, [token, adminFetch]);

  const fetchAdminStatusAndEnquiries = useCallback(async () => {
    if (!token) return;
    setEnquiriesLoading(true);
    try {
      const canPersist = await refreshAdminStatus();

      if (!canPersist) {
        setEnquiries([]);
        return;
      }

      const res = await adminFetch('/api/admin/enquiries');
      if (res.ok) {
        const json = (await res.json()) as { enquiries?: EnquiryItem[] };
        setEnquiries(Array.isArray(json.enquiries) ? json.enquiries : []);
      } else if (res.status === 503) {
        setEnquiries([]);
      }
    } catch {
      notify('err', 'Unable to load contact enquiries.');
    } finally {
      setEnquiriesLoading(false);
    }
  }, [token, adminFetch, refreshAdminStatus, notify]);

  const fetchEnquiries = fetchAdminStatusAndEnquiries;

  useEffect(() => {
    if (!token) return;
    void fetchAdminStatusAndEnquiries();
  }, [token, fetchAdminStatusAndEnquiries]);

  const handleUploadImage = useCallback(
    async (
      file: File,
      options?: { silent?: boolean },
    ): Promise<string | null> => {
      if (!token) return null;

      const allowedTypes = new Set([
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
      ]);
      if (!allowedTypes.has(file.type)) {
        notify(
          'err',
          'Unsupported file format. Please upload JPEG, PNG, WEBP, or GIF.',
        );
        return null;
      }

      if (file.size > 5 * 1024 * 1024) {
        notify('err', 'File upload rejected (5MB max).');
        return null;
      }

      setActiveUploadsCount((c) => c + 1);
      try {
        // 1. Request signed Cloudinary upload parameters from our server
        const signRes = await adminFetch('/api/admin/upload/sign', {
          method: 'POST',
        });
        const signBody = (await signRes.json().catch(() => ({}))) as {
          signature?: string;
          timestamp?: number;
          folder?: string;
          allowed_formats?: string;
          api_key?: string;
          cloud_name?: string;
          error?: string;
        };

        if (
          !signRes.ok ||
          !signBody.signature ||
          !signBody.timestamp ||
          !signBody.api_key ||
          !signBody.cloud_name
        ) {
          notify('err', signBody.error || 'Cloudinary upload is not configured.');
          return null;
        }

        // 2. Upload directly from browser to Cloudinary (bypasses serverless body limit)
        const cloudFormData = new FormData();
        cloudFormData.append('file', file);
        cloudFormData.append('api_key', signBody.api_key);
        cloudFormData.append('timestamp', String(signBody.timestamp));
        cloudFormData.append('signature', signBody.signature);
        if (signBody.folder) {
          cloudFormData.append('folder', signBody.folder);
        }
        if (signBody.allowed_formats) {
          cloudFormData.append('allowed_formats', signBody.allowed_formats);
        }

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(signBody.cloud_name)}/image/upload`,
          {
            method: 'POST',
            body: cloudFormData,
          },
        );
        const cloudBody = (await cloudRes.json().catch(() => ({}))) as {
          secure_url?: string;
          error?: { message?: string };
        };

        if (!cloudRes.ok || !cloudBody.secure_url) {
          notify(
            'err',
            cloudBody.error?.message || 'Cloudinary upload failed.',
          );
          return null;
        }

        // 3. Confirm & verify uploaded URL against configured cloud name on server
        const verifyRes = await adminFetch('/api/admin/upload/verify', {
          method: 'POST',
          body: JSON.stringify({ url: cloudBody.secure_url }),
        });
        const verifyBody = (await verifyRes.json().catch(() => ({}))) as {
          url?: string;
          error?: string;
        };

        if (!verifyRes.ok || !verifyBody.url) {
          notify('err', verifyBody.error || 'Could not verify uploaded asset.');
          return null;
        }

        sessionUploadedUrlsRef.current.add(verifyBody.url);
        if (!options?.silent) {
          notify('ok', 'Image uploaded to Cloudinary.');
        }
        return verifyBody.url;
      } catch {
        notify('err', 'Network error uploading image.');
        return null;
      } finally {
        setActiveUploadsCount((c) => Math.max(0, c - 1));
      }
    },
    [token, adminFetch, notify],
  );

  const handleBatchUploadWorkGallery = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setWorkBatchUploadTotal(files.length);
      const uploadedUrls: string[] = [];
      try {
        const BATCH_SIZE = 3;
        for (let i = 0; i < files.length; i += BATCH_SIZE) {
          const chunk = files.slice(i, i + BATCH_SIZE);
          const results = await Promise.all(
            chunk.map((f) => handleUploadImage(f, { silent: true })),
          );
          for (const url of results) {
            if (url) uploadedUrls.push(url);
          }
        }

        if (uploadedUrls.length > 0) {
          setWorkDraft((d) => ({
            ...d,
            gallery: [...d.gallery.filter((u) => Boolean(u.trim())), ...uploadedUrls],
          }));
          notify(
            'ok',
            `Added ${uploadedUrls.length} gallery photograph${uploadedUrls.length === 1 ? '' : 's'}.`,
          );
        }
      } finally {
        setWorkBatchUploadTotal(0);
      }
    },
    [handleUploadImage, notify],
  );

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.trim().length < 8) {
      setAuthError('Password must have at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
      };
      if (!res.ok || !body.token) {
        setAuthError(body.error || 'Unable to initialize admin credentials.');
        return;
      }
      setToken(body.token);
      setPassword('');
      setConfirmPassword('');
      await loadAuthStatus();
    } catch {
      setAuthError('Connection error.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!password.trim()) {
      setAuthError('Enter your admin password.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
      };
      if (!res.ok || !body.token) {
        setAuthError(body.error || 'Invalid credentials.');
        return;
      }
      setToken(body.token);
      setPassword('');
    } catch {
      setAuthError('Connection error.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // --- Save & Delete Handlers ---

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioLoadedOnce || portfolioLoading) {
      notify('err', 'Still loading site images from database. Please try again.');
      return;
    }
    if (isAnyUploading) {
      notify('err', 'Please wait for active image uploads to finish before saving.');
      return;
    }

    const validHeroImages = heroDrafts.map((u) => u.trim()).filter(Boolean);
    const trimmedPractice = practiceDraft.trim();

    setHeroSaving(true);
    try {
      const res = await adminFetch('/api/admin/hero', {
        method: 'PUT',
        body: JSON.stringify({
          heroImage: validHeroImages[0] ?? '',
          heroImages: validHeroImages,
          allowEmptyHero: validHeroImages.length === 0,
          practiceImage: trimmedPractice,
          allowEmptyPractice: trimmedPractice === '',
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        cloudinaryDeleted?: number;
        heroImages?: string[];
        practiceImage?: string;
      };
      if (!res.ok) {
        notify('err', body.error || 'Unable to update site images.');
        return;
      }
      for (const savedUrl of validHeroImages) {
        sessionUploadedUrlsRef.current.delete(savedUrl);
      }
      if (trimmedPractice) {
        sessionUploadedUrlsRef.current.delete(trimmedPractice);
      }
      setHeroDraftsState(
        Array.isArray(body.heroImages) ? body.heroImages : validHeroImages,
      );
      if (body.practiceImage !== undefined) {
        setPracticeDraftState(body.practiceImage);
      }
      setHeroDirty(false);
      setPracticeDirty(false);
      await Promise.all([refreshPortfolio(), refreshAdminStatus()]);
      const deletedCount = Number(body.cloudinaryDeleted || 0);
      notify(
        'ok',
        deletedCount > 0
          ? `Site images saved to DB (${deletedCount} old photo${deletedCount === 1 ? '' : 's'} removed from Cloudinary).`
          : 'Hero slideshow and studio images saved to database.',
      );
    } catch {
      notify('err', 'Network error saving site images.');
    } finally {
      setHeroSaving(false);
    }
  };

  const handleSaveSiteContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portfolioLoadedOnce || portfolioLoading) {
      notify('err', 'Still loading studio texts from database. Please try again.');
      return;
    }

    const trimmedEmail = siteContentDraft.contactEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      notify('err', 'Please provide a valid contact email address.');
      return;
    }

    const rawVideo = siteContentDraft.biographyVideoId.trim();
    const extractedVideo = rawVideo ? extractYouTubeVideoId(rawVideo) : '';
    if (rawVideo && !extractedVideo) {
      notify('err', 'Enter a valid 11-character YouTube video ID or YouTube URL.');
      return;
    }

    setSiteContentSaving(true);
    try {
      const payload: SiteContent = {
        ...siteContentDraft,
        biographyVideoId: extractedVideo,
        contactEmail: trimmedEmail,
      };
      const res = await adminFetch('/api/admin/site-content', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        siteContent?: SiteContent;
      };
      if (!res.ok) {
        notify('err', body.error || 'Unable to update studio texts & biography.');
        return;
      }
      const savedContent = body.siteContent ?? payload;
      setSiteContentDraftState(savedContent);
      setSiteContentDirty(false);
      await Promise.all([refreshPortfolio(), refreshAdminStatus()]);
      notify('ok', 'Hero, studio texts, disciplines, biography, and contact saved to database.');
    } catch {
      notify('err', 'Network error saving studio copy.');
    } finally {
      setSiteContentSaving(false);
    }
  };

  const startEditCategory = (cat: PortfolioCategoryItem) => {
    setConfirmDeleteTarget(null);
    setEditingCategoryId(cat.id);
    setCategoryLang('en');

    const translations: Partial<Record<ContentLocale, CategoryTranslation>> = {
      ...(cat.translations?.pt ? { pt: { ...cat.translations.pt } } : {}),
      ...(cat.translations?.de ? { de: { ...cat.translations.de } } : {}),
    };

    setCategoryDraft({
      ...cat,
      imageOrientation:
        cat.imageOrientation === 'horizontal' ? 'horizontal' : 'vertical',
      translations,
    });
    window.requestAnimationFrame(() => {
      categoryFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  };

  const resetCategoryForm = () => {
    if (categoryDraft.image) {
      void cleanupUnusedSessionUploads([categoryDraft.image]);
    }
    setEditingCategoryId(null);
    setCategoryLang('en');
    const nextCode = String(categories.length + 1).padStart(2, '0');
    setCategoryDraft({ ...EMPTY_CATEGORY, code: nextCode, translations: {} });
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryDraft.code.trim()) {
      setCategoryLang('en');
      notify('err', 'Category index code is required.');
      return;
    }
    if (!categoryDraft.title.trim() || !categoryDraft.categoryLine.trim()) {
      setCategoryLang('en');
      notify('err', 'English (primary) category title and subtitle are required.');
      return;
    }
    if (!categoryDraft.image.trim()) {
      notify('err', 'Please upload a category thumbnail image.');
      return;
    }

    const cleanedTranslations: Partial<Record<ContentLocale, CategoryTranslation>> = {};
    for (const loc of ['pt', 'de'] as const) {
      const src = categoryDraft.translations?.[loc];
      if (!src) continue;
      const obj: CategoryTranslation = {};
      if (src.title?.trim()) obj.title = src.title.trim();
      if (src.categoryLine?.trim()) obj.categoryLine = src.categoryLine.trim();
      if (src.metaLine?.trim()) obj.metaLine = src.metaLine.trim();
      if (Object.keys(obj).length > 0) {
        cleanedTranslations[loc] = obj;
      }
    }

    setCategorySaving(true);
    try {
      const isEdit = editingCategoryId !== null;
      const endpoint = isEdit
        ? `/api/admin/categories?id=${encodeURIComponent(editingCategoryId)}`
        : '/api/admin/categories';
      const res = await adminFetch(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...categoryDraft,
          imageOrientation:
            categoryDraft.imageOrientation === 'horizontal'
              ? 'horizontal'
              : 'vertical',
          ...(isEdit ? { id: editingCategoryId } : {}),
          translations:
            Object.keys(cleanedTranslations).length > 0
              ? cleanedTranslations
              : undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        cloudinaryDeleted?: number;
      };
      if (!res.ok) {
        notify('err', body.error || 'Unable to save category.');
        return;
      }
      sessionUploadedUrlsRef.current.delete(categoryDraft.image.trim());
      await refreshPortfolio();
      await refreshAdminStatus();
      resetCategoryForm();
      const deletedCount = Number(body.cloudinaryDeleted || 0);
      notify(
        'ok',
        isEdit
          ? deletedCount > 0
            ? `Category updated (${deletedCount} old photo removed from Cloudinary).`
            : 'Category updated (EN / PT / DE).'
          : 'Category created (EN / PT / DE).',
      );
    } catch {
      notify('err', 'Network error saving category.');
    } finally {
      setCategorySaving(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const key = `category:${id}`;
    setDeletingKey(key);
    try {
      const res = await adminFetch(
        `/api/admin/categories?id=${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      );
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        reassignedCount?: number;
        reassignedTo?: string | null;
        cloudinaryDeleted?: number;
      };
      if (!res.ok) {
        notify('err', body.error || 'Unable to delete category.');
        if (res.status === 404) {
          await refreshPortfolio();
        }
        return;
      }
      setConfirmDeleteTarget(null);
      if (editingCategoryId === id) resetCategoryForm();
      await refreshPortfolio();
      await refreshAdminStatus();
      const movedCount = Number(body.reassignedCount || 0);
      const deletedCount = Number(body.cloudinaryDeleted || 0);
      const cloudinarySuffix =
        deletedCount > 0
          ? ` (${deletedCount} photo${deletedCount === 1 ? '' : 's'} removed from Cloudinary)`
          : '';
      notify(
        'ok',
        movedCount > 0 && body.reassignedTo
          ? `Category deleted (moved ${movedCount} work${movedCount === 1 ? '' : 's'} to ${body.reassignedTo})${cloudinarySuffix}.`
          : `Category deleted${cloudinarySuffix}.`,
      );
    } catch {
      notify('err', 'Network error deleting category.');
    } finally {
      setDeletingKey(null);
    }
  };

  const startEditWork = (work: ProjectItem) => {
    setConfirmDeleteTarget(null);
    setEditingWorkId(work.id);
    setWorkLang('en');

    const buildWorkLoc = (
      existing: ProjectTranslation | undefined,
    ): ProjectTranslation | undefined => {
      if (!existing) return undefined;
      const baseSteps = existing.steps;
      return {
        title: existing.title ?? '',
        categoryLine: existing.categoryLine ?? '',
        medium: existing.medium ?? '',
        context: existing.context ?? '',
        lead: existing.lead ?? '',
        steps: baseSteps
          ? [
              { label: baseSteps[0]?.label ?? 'Material', text: baseSteps[0]?.text ?? '' },
              { label: baseSteps[1]?.label ?? 'Form', text: baseSteps[1]?.text ?? '' },
              { label: baseSteps[2]?.label ?? 'Context', text: baseSteps[2]?.text ?? '' },
            ]
          : undefined,
      };
    };

    const ptBuilt = buildWorkLoc(work.translations?.pt);
    const deBuilt = buildWorkLoc(work.translations?.de);
    const translations: Partial<Record<ContentLocale, ProjectTranslation>> = {
      ...(ptBuilt ? { pt: ptBuilt } : {}),
      ...(deBuilt ? { de: deBuilt } : {}),
    };

    setWorkDraft({
      ...work,
      imageOrientation:
        work.imageOrientation === 'vertical' ? 'vertical' : 'horizontal',
      gallery: Array.isArray(work.gallery) ? [...work.gallery] : [],
      steps: [
        { label: work.steps?.[0]?.label ?? 'Material', text: work.steps?.[0]?.text ?? '' },
        { label: work.steps?.[1]?.label ?? 'Form', text: work.steps?.[1]?.text ?? '' },
        { label: work.steps?.[2]?.label ?? 'Context', text: work.steps?.[2]?.text ?? '' },
      ],
      translations,
    });
    window.requestAnimationFrame(() => {
      workFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  };

  const resetWorkForm = () => {
    const candidateUrls = [workDraft.image, ...(workDraft.gallery ?? [])].filter(
      Boolean,
    );
    if (candidateUrls.length > 0) {
      void cleanupUnusedSessionUploads(candidateUrls);
    }
    setEditingWorkId(null);
    setWorkLang('en');
    const nextFloor = String(projects.length + 1).padStart(2, '0');
    setWorkDraft({
      ...createEmptyProject(categories[0]?.id ?? 'STONE'),
      floor: nextFloor,
    });
  };

  const handleSaveWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workDraft.title.trim() || !workDraft.year.trim() || !workDraft.lead.trim()) {
      setWorkLang('en');
      notify('err', 'English (primary) title, year, and lead description are required.');
      return;
    }
    if (!workDraft.image.trim()) {
      notify('err', 'Please upload the primary artwork image.');
      return;
    }

    const cleanedTranslations: Partial<Record<ContentLocale, ProjectTranslation>> = {};
    for (const loc of ['pt', 'de'] as const) {
      const src = workDraft.translations?.[loc];
      if (!src) continue;
      const obj: ProjectTranslation = {};
      if (src.title?.trim()) obj.title = src.title.trim();
      if (src.categoryLine?.trim()) obj.categoryLine = src.categoryLine.trim();
      if (src.medium?.trim()) obj.medium = src.medium.trim();
      if (src.context?.trim()) obj.context = src.context.trim();
      if (src.lead?.trim()) obj.lead = src.lead.trim();
      if (src.steps && src.steps.some((s) => Boolean(s.text?.trim()))) {
        obj.steps = [
          {
            label: src.steps[0]?.label?.trim() || (loc === 'pt' ? 'Matéria' : 'Material'),
            text: src.steps[0]?.text?.trim() || '',
          },
          {
            label: src.steps[1]?.label?.trim() || (loc === 'pt' ? 'Forma' : 'Form'),
            text: src.steps[1]?.text?.trim() || '',
          },
          {
            label: src.steps[2]?.label?.trim() || (loc === 'pt' ? 'Contexto' : 'Kontext'),
            text: src.steps[2]?.text?.trim() || '',
          },
        ];
      }
      if (Object.keys(obj).length > 0) {
        cleanedTranslations[loc] = obj;
      }
    }

    setWorkSaving(true);
    try {
      const isEdit = editingWorkId !== null;
      const endpoint = isEdit
        ? `/api/admin/projects/${encodeURIComponent(editingWorkId)}`
        : '/api/admin/projects';
      const cleanedGallery = (workDraft.gallery ?? [])
        .map((url) => url.trim())
        .filter(Boolean);
      const payload = {
        ...workDraft,
        imageOrientation:
          workDraft.imageOrientation === 'vertical' ? 'vertical' : 'horizontal',
        gallery: cleanedGallery,
        translations:
          Object.keys(cleanedTranslations).length > 0
            ? cleanedTranslations
            : undefined,
      };
      const res = await adminFetch(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        cloudinaryDeleted?: number;
      };
      if (!res.ok) {
        notify('err', body.error || 'Unable to save artwork.');
        return;
      }
      sessionUploadedUrlsRef.current.delete(workDraft.image.trim());
      for (const galleryUrl of cleanedGallery) {
        sessionUploadedUrlsRef.current.delete(galleryUrl);
      }
      await refreshPortfolio();
      await refreshAdminStatus();
      resetWorkForm();
      const deletedCount = Number(body.cloudinaryDeleted || 0);
      notify(
        'ok',
        isEdit
          ? deletedCount > 0
            ? `Artwork updated (${deletedCount} old photo${deletedCount === 1 ? '' : 's'} removed from Cloudinary).`
            : 'Artwork updated (EN / PT / DE).'
          : 'Artwork published (EN / PT / DE).',
      );
    } catch {
      notify('err', 'Network error saving artwork.');
    } finally {
      setWorkSaving(false);
    }
  };

  const handleDeleteWork = async (id: string) => {
    const key = `work:${id}`;
    setDeletingKey(key);
    try {
      const res = await adminFetch(
        `/api/admin/projects/${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      );
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        cloudinaryDeleted?: number;
      };
      if (!res.ok) {
        notify('err', body.error || 'Unable to delete artwork.');
        if (res.status === 404) {
          await refreshPortfolio();
        }
        return;
      }
      setConfirmDeleteTarget(null);
      if (editingWorkId === id) resetWorkForm();
      await refreshPortfolio();
      await refreshAdminStatus();
      const deletedCount = Number(body.cloudinaryDeleted || 0);
      notify(
        'ok',
        deletedCount > 0
          ? `Artwork removed (${deletedCount} photo${deletedCount === 1 ? '' : 's'} deleted from Cloudinary).`
          : 'Artwork removed.',
      );
    } catch {
      notify('err', 'Network error deleting artwork.');
    } finally {
      setDeletingKey(null);
    }
  };

  const startEditJournal = (entry: JournalEntry) => {
    setConfirmDeleteTarget(null);
    setEditingJournalId(entry.id);
    setJournalLang('en');

    const buildJournalLoc = (
      existing: JournalTranslation | undefined,
    ): JournalTranslation | undefined => {
      if (!existing) return undefined;
      return {
        date: existing.date ?? '',
        title: existing.title ?? '',
        subtitle: existing.subtitle ?? '',
        creditLabel: existing.creditLabel ?? '',
        creditValue: existing.creditValue ?? '',
        secondaryLabel: existing.secondaryLabel ?? '',
        secondaryValue: existing.secondaryValue ?? '',
        introParagraphs: existing.introParagraphs ?? [],
        largeHeading: existing.largeHeading ?? '',
        largeHeadingText: existing.largeHeadingText ?? '',
        subHeading: existing.subHeading ?? '',
        subHeadingText: existing.subHeadingText ?? '',
        details: existing.details ?? [],
      };
    };

    const ptLoc = buildJournalLoc(entry.translations?.pt);
    const deLoc = buildJournalLoc(entry.translations?.de);
    const translations: Partial<Record<ContentLocale, JournalTranslation>> = {
      ...(ptLoc ? { pt: ptLoc } : {}),
      ...(deLoc ? { de: deLoc } : {}),
    };

    setJournalDraft({
      ...entry,
      gallery: Array.isArray(entry.gallery) ? [...entry.gallery] : [],
      translations,
    });
    setIntroText(entry.introParagraphs.join('\n\n'));
    setDetailsText(entry.details.join('\n'));
    setJournalIntroLangText({
      pt: (ptLoc?.introParagraphs ?? []).join('\n\n'),
      de: (deLoc?.introParagraphs ?? []).join('\n\n'),
    });
    setJournalDetailsLangText({
      pt: (ptLoc?.details ?? []).join('\n'),
      de: (deLoc?.details ?? []).join('\n'),
    });
    window.requestAnimationFrame(() => {
      journalFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  };

  const resetJournalForm = () => {
    const candidateUrls = [
      journalDraft.image,
      ...(journalDraft.gallery ?? []),
    ].filter(Boolean);
    if (candidateUrls.length > 0) {
      void cleanupUnusedSessionUploads(candidateUrls);
    }
    setEditingJournalId(null);
    setJournalLang('en');
    setJournalDraft({ ...EMPTY_JOURNAL, translations: {} });
    setIntroText('');
    setDetailsText('');
    setJournalIntroLangText({ pt: '', de: '' });
    setJournalDetailsLangText({ pt: '', de: '' });
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !journalDraft.date.trim() ||
      !journalDraft.title.trim() ||
      !journalDraft.subtitle.trim()
    ) {
      setJournalLang('en');
      notify('err', 'English (primary) date/venue tag, title, and subtitle are required.');
      return;
    }
    if (!journalDraft.image.trim()) {
      notify('err', 'Please upload a cover photograph for this entry.');
      return;
    }

    const cleanedTranslations: Partial<Record<ContentLocale, JournalTranslation>> = {};
    for (const loc of ['pt', 'de'] as const) {
      const src = journalDraft.translations?.[loc];
      const paragraphs = journalIntroLangText[loc]
        .split(/\n{2,}/)
        .map((s) => s.trim())
        .filter(Boolean);
      const detailsLoc = journalDetailsLangText[loc]
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const obj: JournalTranslation = {};
      if (src?.date?.trim()) obj.date = src.date.trim();
      if (src?.title?.trim()) obj.title = src.title.trim();
      if (src?.subtitle?.trim()) obj.subtitle = src.subtitle.trim();
      if (src?.creditLabel?.trim()) obj.creditLabel = src.creditLabel.trim();
      if (src?.creditValue?.trim()) obj.creditValue = src.creditValue.trim();
      if (src?.secondaryLabel?.trim()) obj.secondaryLabel = src.secondaryLabel.trim();
      if (src?.secondaryValue?.trim()) obj.secondaryValue = src.secondaryValue.trim();
      if (paragraphs.length > 0) obj.introParagraphs = paragraphs;
      if (src?.largeHeading?.trim()) obj.largeHeading = src.largeHeading.trim();
      if (src?.largeHeadingText?.trim()) {
        obj.largeHeadingText = src.largeHeadingText.trim();
      }
      if (src?.subHeading?.trim()) obj.subHeading = src.subHeading.trim();
      if (src?.subHeadingText?.trim()) obj.subHeadingText = src.subHeadingText.trim();
      if (detailsLoc.length > 0) obj.details = detailsLoc;

      if (Object.keys(obj).length > 0) {
        cleanedTranslations[loc] = obj;
      }
    }

    setJournalSaving(true);
    try {
      const isEdit = editingJournalId !== null;
      const endpoint = isEdit
        ? `/api/admin/journal/${encodeURIComponent(editingJournalId)}`
        : '/api/admin/journal';
      const introParagraphs = introText
        .split(/\n{2,}/)
        .map((s) => s.trim())
        .filter(Boolean);
      const details = detailsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const cleanedGallery = (journalDraft.gallery ?? [])
        .map((url) => url.trim())
        .filter(Boolean);

      const payload: JournalEntry = {
        ...journalDraft,
        gallery: cleanedGallery,
        introParagraphs,
        details,
        translations:
          Object.keys(cleanedTranslations).length > 0
            ? cleanedTranslations
            : undefined,
      };

      const res = await adminFetch(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        cloudinaryDeleted?: number;
      };
      if (!res.ok) {
        notify('err', body.error || 'Unable to save journal entry.');
        return;
      }
      sessionUploadedUrlsRef.current.delete(journalDraft.image.trim());
      for (const galleryUrl of cleanedGallery) {
        sessionUploadedUrlsRef.current.delete(galleryUrl);
      }
      await refreshPortfolio();
      await refreshAdminStatus();
      resetJournalForm();
      const deletedCount = Number(body.cloudinaryDeleted || 0);
      notify(
        'ok',
        isEdit
          ? deletedCount > 0
            ? `Journal entry updated (${deletedCount} old photo${deletedCount === 1 ? '' : 's'} removed from Cloudinary).`
            : 'Journal entry updated (EN / PT / DE).'
          : 'Journal entry published (EN / PT / DE).',
      );
    } catch {
      notify('err', 'Network error saving journal entry.');
    } finally {
      setJournalSaving(false);
    }
  };

  const handleDeleteJournal = async (id: string) => {
    const key = `journal:${id}`;
    setDeletingKey(key);
    try {
      const res = await adminFetch(
        `/api/admin/journal/${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      );
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        cloudinaryDeleted?: number;
      };
      if (!res.ok) {
        notify('err', body.error || 'Unable to delete journal entry.');
        if (res.status === 404) {
          await refreshPortfolio();
        }
        return;
      }
      setConfirmDeleteTarget(null);
      if (editingJournalId === id) resetJournalForm();
      await refreshPortfolio();
      await refreshAdminStatus();
      const deletedCount = Number(body.cloudinaryDeleted || 0);
      notify(
        'ok',
        deletedCount > 0
          ? `Journal entry deleted (${deletedCount} photo${deletedCount === 1 ? '' : 's'} removed from Cloudinary).`
          : 'Journal entry deleted.',
      );
    } catch {
      notify('err', 'Network error deleting journal entry.');
    } finally {
      setDeletingKey(null);
    }
  };

  const handleUpdateEnquiryStatus = async (
    id: string,
    status: EnquiryItem['status'],
  ) => {
    try {
      const res = await adminFetch(
        `/api/admin/enquiries/${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
      );
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        notify('err', body.error || 'Unable to update status.');
        return;
      }
      setEnquiries((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
    } catch {
      notify('err', 'Network error updating enquiry status.');
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    const key = `enquiry:${id}`;
    setDeletingKey(key);
    try {
      const res = await adminFetch(
        `/api/admin/enquiries/${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      );
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        notify('err', body.error || 'Unable to delete enquiry.');
        return;
      }
      setConfirmDeleteTarget(null);
      setEnquiries((prev) => prev.filter((item) => item.id !== id));
      await refreshAdminStatus();
      notify('ok', 'Enquiry deleted.');
    } catch {
      notify('err', 'Network error deleting enquiry.');
    } finally {
      setDeletingKey(null);
    }
  };

  const uploadBuiltInAssetForMigration = async (
    assetUrl: string,
  ): Promise<string> => {
    const assetRes = await fetch(assetUrl);
    if (!assetRes.ok) {
      throw new Error(`Unable to load built-in asset (${assetRes.status})`);
    }
    const blob = await assetRes.blob();
    if (blob.type && !blob.type.startsWith('image/')) {
      throw new Error(`Asset is not an image (${blob.type}): ${assetUrl}`);
    }
    if (!blob.size || blob.size > 10 * 1024 * 1024) {
      throw new Error('Asset size exceeds upload ceiling.');
    }

    const signRes = await adminFetch('/api/admin/upload/sign', {
      method: 'POST',
      body: JSON.stringify({ assetUrl }),
    });
    const signBody = (await signRes.json().catch(() => ({}))) as {
      signature?: string;
      timestamp?: number;
      folder?: string;
      allowed_formats?: string;
      api_key?: string;
      cloud_name?: string;
      public_id?: string;
      overwrite?: string;
      unique_filename?: string;
      error?: string;
    };
    if (
      !signRes.ok ||
      !signBody.signature ||
      !signBody.timestamp ||
      !signBody.api_key ||
      !signBody.cloud_name
    ) {
      throw new Error(signBody.error || 'Unable to sign Cloudinary upload.');
    }

    const fileName = assetUrl.split('/').pop() || 'studio-asset.jpg';
    const formData = new FormData();
    formData.append('file', blob, fileName);
    formData.append('api_key', signBody.api_key);
    formData.append('timestamp', String(signBody.timestamp));
    formData.append('signature', signBody.signature);
    if (signBody.folder) formData.append('folder', signBody.folder);
    if (signBody.allowed_formats) {
      formData.append('allowed_formats', signBody.allowed_formats);
    }
    if (signBody.public_id) formData.append('public_id', signBody.public_id);
    if (signBody.overwrite !== undefined) {
      formData.append('overwrite', signBody.overwrite);
    }
    if (signBody.unique_filename !== undefined) {
      formData.append('unique_filename', signBody.unique_filename);
    }

    const cloudRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signBody.cloud_name)}/image/upload`,
      {
        method: 'POST',
        body: formData,
      },
    );
    const cloudBody = (await cloudRes.json().catch(() => ({}))) as {
      secure_url?: string;
      error?: { message?: string };
    };
    if (!cloudRes.ok || !cloudBody.secure_url) {
      throw new Error(
        cloudBody.error?.message || 'Cloudinary rejected uploaded asset.',
      );
    }
    return cloudBody.secure_url;
  };

  const handleMigrateToCloud = async () => {
    if (
      !adminStorage.persistenceEnabled ||
      !adminStorage.cloudinaryConfigured ||
      migrating
    ) {
      return;
    }

    setMigrating(true);
    setMigrationProgress({
      total: 0,
      completed: 0,
      failed: 0,
      currentLabel: 'Inspecting database assets...',
    });

    try {
      const planRes = await adminFetch('/api/admin/migrate/plan', {
        method: 'POST',
      });
      const planBody = (await planRes.json().catch(() => ({}))) as {
        ok?: boolean;
        pendingAssets?: Array<{
          url: string;
          kind: 'builtin' | 'external';
          slug: string;
        }>;
        sync?: AdminSyncStats;
        error?: string;
      };

      if (!planRes.ok || !planBody.ok) {
        notify(
          'err',
          planBody.error ||
            'Unable to prepare migration. Verify database and Cloudinary configuration.',
        );
        return;
      }

      const pendingAssets = Array.isArray(planBody.pendingAssets)
        ? planBody.pendingAssets
        : [];

      if (pendingAssets.length === 0) {
        const percent = planBody.sync?.syncedPercent ?? 100;
        setAdminStorage((prev) => ({
          ...prev,
          sync: planBody.sync ?? prev.sync,
        }));
        setLastMigrationSummary(
          `All images are already on Cloudinary (${percent}%). Database verified and synchronized.`,
        );
        await Promise.all([refreshPortfolio(), fetchAdminStatusAndEnquiries()]);
        notify('ok', 'All media assets are already hosted on Cloudinary CDN.');
        return;
      }

      const total = pendingAssets.length;
      let uploadedTotal = 0;
      const failedItems: Array<{ url: string; reason: string }> = [];
      let latestSync: AdminSyncStats | undefined = planBody.sync;
      let latestCounts: AdminStorageCounts | undefined;

      setMigrationProgress({
        total,
        completed: 0,
        failed: 0,
        currentLabel: `Migrating 0 / ${total} assets to Cloudinary...`,
      });

      const BATCH_SIZE = 3;
      for (let i = 0; i < total; i += BATCH_SIZE) {
        const chunk = pendingAssets.slice(i, i + BATCH_SIZE);
        const directBuiltIns = chunk.filter((item) => item.kind === 'builtin');
        const serverBatchUrls: string[] = chunk
          .filter((item) => item.kind !== 'builtin')
          .map((item) => item.url);

        if (directBuiltIns.length > 0) {
          const directResults = await Promise.allSettled(
            directBuiltIns.map(async (item) => {
              const secureUrl = await uploadBuiltInAssetForMigration(item.url);
              return { srcUrl: item.url, secureUrl };
            }),
          );

          const urlMap: Record<string, string> = {};
          for (let j = 0; j < directResults.length; j += 1) {
            const r = directResults[j];
            if (r.status === 'fulfilled') {
              urlMap[r.value.srcUrl] = r.value.secureUrl;
            } else {
              // Fall back to server batch upload if direct browser upload fails
              serverBatchUrls.push(directBuiltIns[j].url);
            }
          }

          const mappedCount = Object.keys(urlMap).length;
          if (mappedCount > 0) {
            const commitRes = await adminFetch('/api/admin/migrate/commit', {
              method: 'POST',
              body: JSON.stringify({ urlMap }),
            });
            const commitBody = (await commitRes.json().catch(() => ({}))) as {
              ok?: boolean;
              sync?: AdminSyncStats;
              counts?: AdminStorageCounts;
              error?: string;
            };
            if (!commitRes.ok || !commitBody.ok) {
              throw new Error(
                commitBody.error ||
                  'Failed to commit migrated Cloudinary URLs to database.',
              );
            }
            uploadedTotal += mappedCount;
            if (commitBody.sync) latestSync = commitBody.sync;
            if (commitBody.counts) latestCounts = commitBody.counts;
          }
        }

        if (serverBatchUrls.length > 0) {
          const batchRes = await adminFetch('/api/admin/migrate/batch', {
            method: 'POST',
            body: JSON.stringify({ urls: serverBatchUrls.slice(0, 3) }),
          });
          const batchBody = (await batchRes.json().catch(() => ({}))) as {
            ok?: boolean;
            imagesUploaded?: number;
            failed?: Array<{ url: string; reason: string }>;
            sync?: AdminSyncStats;
            counts?: AdminStorageCounts;
            error?: string;
          };
          if (!batchRes.ok || !batchBody.ok) {
            for (const u of serverBatchUrls) {
              failedItems.push({
                url: u,
                reason: batchBody.error || 'Server batch upload failed',
              });
            }
          } else {
            uploadedTotal += batchBody.imagesUploaded ?? 0;
            if (Array.isArray(batchBody.failed)) {
              failedItems.push(...batchBody.failed);
            }
            if (batchBody.sync) latestSync = batchBody.sync;
            if (batchBody.counts) latestCounts = batchBody.counts;
          }
        }

        if (latestSync || latestCounts) {
          setAdminStorage((prev) => ({
            ...prev,
            sync: latestSync ?? prev.sync,
            counts: latestCounts ?? prev.counts,
          }));
        }

        const processedSoFar = Math.min(total, i + chunk.length);
        setMigrationProgress({
          total,
          completed: uploadedTotal,
          failed: failedItems.length,
          currentLabel: `Migrated ${uploadedTotal} / ${total} assets (${Math.round((processedSoFar / total) * 100)}%)...`,
        });
      }

      const percent = latestSync?.syncedPercent ?? 100;
      if (failedItems.length > 0) {
        const firstErr = `${failedItems[0].url}: ${failedItems[0].reason}`;
        setLastMigrationSummary(
          `Migrated ${uploadedTotal} asset(s) to Cloudinary & DB (${percent}%). ${failedItems.length} failed (${firstErr}).`,
        );
        notify(
          'err',
          `Migrated ${uploadedTotal} asset(s), but ${failedItems.length} failed. Retry to finish remaining assets.`,
        );
      } else {
        setLastMigrationSummary(
          `Migrated ${uploadedTotal} asset(s) to Cloudinary & synchronized all records to ${adminStorage.tursoCloud ? 'Turso Cloud' : 'Database'} (${percent}%).`,
        );
        notify(
          'ok',
          `Cloud migration complete (${percent}% · ${uploadedTotal} asset${uploadedTotal === 1 ? '' : 's'} saved to Cloudinary & DB).`,
        );
      }

      await Promise.all([refreshPortfolio(), fetchAdminStatusAndEnquiries()]);
    } catch (err) {
      notify(
        'err',
        err instanceof Error
          ? err.message
          : 'Network error while migrating content to cloud.',
      );
    } finally {
      setMigrationProgress(null);
      setMigrating(false);
    }
  };

  const handleSyncDatabase = async (): Promise<boolean> => {
    if (!adminStorage.persistenceEnabled || syncingDatabase) return false;
    setSyncingDatabase(true);
    try {
      const res = await adminFetch('/api/admin/sync-database', {
        method: 'POST',
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        syncedCount?: number;
        restoredCount?: number;
        synced?: {
          categories: number;
          projects: number;
          journal: number;
          siteSettings: number;
        };
        restoredFromEmpty?: {
          categories: number;
          projects: number;
          journal: number;
          siteSettings: number;
        };
        totals?: {
          categories: number;
          projects: number;
          journal: number;
        };
        staticSeedSummary?: StaticSeedSummary;
        sync?: AdminSyncStats;
        verification?: DatabaseVerificationReport;
        counts?: AdminStorageCounts;
        error?: string;
      };

      if (!res.ok || !body.ok) {
        notify('err', body.error || 'Unable to synchronize database.');
        return false;
      }

      setEditingCategoryId(null);
      setEditingWorkId(null);
      setEditingJournalId(null);
      resetCategoryForm();
      resetWorkForm();
      resetJournalForm();

      if (body.verification) {
        setVerifyReport(body.verification);
      }

      setAdminStorage((prev) => ({
        ...prev,
        staticCodePurged: true,
        staticSeedSummary:
          body.staticSeedSummary ?? {
            staticCodePurged: true,
            categoriesStaticCount: 0,
            projectsStaticCount: 0,
            journalStaticCount: 0,
            siteSettingsStaticCount: 0,
            totalStaticRecords: 0,
          },
        sync: body.sync ?? prev.sync,
        counts: body.counts ?? prev.counts,
      }));

      const catsTotal = body.totals?.categories ?? body.counts?.categories ?? 0;
      const worksTotal = body.totals?.projects ?? body.counts?.projects ?? 0;
      const journalTotal = body.totals?.journal ?? body.counts?.journal ?? 0;
      const restoredTotal = body.restoredCount ?? 0;
      const syncedTotal = body.syncedCount ?? 0;

      const summary =
        restoredTotal > 0
          ? `Sincronização concluída: ${restoredTotal} registo(s) gravado(s) no banco (${catsTotal} categorias, ${worksTotal} obras, ${journalTotal} entradas no jornal). Modo 100% Banco de Dados ativo.`
          : syncedTotal > 0
            ? `Sincronização concluída: ${syncedTotal} registo(s) promovido(s) e guardado(s) no banco (${catsTotal} categorias, ${worksTotal} obras, ${journalTotal} entradas no jornal). Modo 100% Banco de Dados ativo.`
            : `Tabelas inicializadas e sincronizadas (${catsTotal} categorias, ${worksTotal} obras, ${journalTotal} entradas no jornal). Modo 100% Banco de Dados ativo.`;

      setLastDbSyncSummary(summary);
      await Promise.all([refreshPortfolio(), fetchAdminStatusAndEnquiries()]);
      notify('ok', 'Banco de dados verificado e sincronizado.');
      return true;
    } catch {
      notify('err', 'Network error synchronizing with database.');
      return false;
    } finally {
      setSyncingDatabase(false);
    }
  };

  const handlePurgeStaticContent = async () => {
    if (!adminStorage.persistenceEnabled || purgingStatic) return;
    setPurgingStatic(true);
    try {
      const res = await adminFetch('/api/admin/purge-static', {
        method: 'POST',
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        purgedCount?: number;
        categoriesRemaining?: number;
        projectsRemaining?: number;
        journalRemaining?: number;
        staticSeedSummary?: StaticSeedSummary;
        sync?: AdminSyncStats;
        verification?: DatabaseVerificationReport;
        counts?: AdminStorageCounts;
        error?: string;
      };

      if (!res.ok || !body.ok) {
        notify('err', body.error || 'Não foi possível limpar os dados demonstrativos.');
        return;
      }

      if (body.verification) {
        setVerifyReport(body.verification);
      }

      setAdminStorage((prev) => ({
        ...prev,
        staticCodePurged: true,
        staticSeedSummary: body.staticSeedSummary ?? prev.staticSeedSummary,
        sync: body.sync ?? prev.sync,
        counts: body.counts ?? prev.counts,
      }));

      const purged = body.purgedCount ?? 0;
      const remCats = body.categoriesRemaining ?? body.counts?.categories ?? 0;
      const remWorks = body.projectsRemaining ?? body.counts?.projects ?? 0;
      const remJournal = body.journalRemaining ?? body.counts?.journal ?? 0;
      setLastPurgeSummary(
        `Limpeza concluída: ${purged} registo(s) demonstrativo(s) removido(s). Ativos no banco & frontend: ${remCats} categorias, ${remWorks} obras, ${remJournal} entradas no jornal.`,
      );
      await Promise.all([refreshPortfolio(), fetchAdminStatusAndEnquiries()]);
      notify('ok', 'Dados demonstrativos limpos; conteúdo do banco mantido no site público.');
    } catch {
      notify('err', 'Erro de rede ao limpar dados demonstrativos.');
    } finally {
      setPurgingStatic(false);
    }
  };

  const handleAutoFullSync = async () => {
    if (!adminStorage.persistenceEnabled || autoSyncingAll || migrating || syncingDatabase || wipingDb) {
      return;
    }
    setAutoSyncingAll(true);
    try {
      setAutoSyncStepLabel('1/4 · A inicializar tabelas e puxar registos do Turso...');
      const dbOk = await handleSyncDatabase();
      if (!dbOk) return;

      if (adminStorage.cloudinaryConfigured) {
        setAutoSyncStepLabel('2/4 · A migrar e sincronizar imagens com o Cloudinary CDN...');
        await handleMigrateToCloud();
      }

      setAutoSyncStepLabel('3/4 · A auditar tabelas no banco e integridade dos URLs...');
      await handleVerifyDatabase({ silent: true });

      setAutoSyncStepLabel('4/4 · A atualizar leitura real do frontend visitante...');
      const livePayload = await refreshPortfolio();
      await fetchAdminStatusAndEnquiries();

      if (livePayload) {
        notify(
          'ok',
          `Sincronização automática concluída (${livePayload.categories.length} categorias, ${livePayload.projects.length} obras, ${livePayload.journalEntries.length} jornal via ${livePayload.dataMeta.source.toUpperCase()}).`,
        );
      }
    } finally {
      setAutoSyncStepLabel(null);
      setAutoSyncingAll(false);
    }
  };

  const applyVerificationReport = useCallback(
    (report: DatabaseVerificationReport) => {
      setVerifyReport(report);
      setAdminStorage((prev) => ({
        ...prev,
        tursoCloud: report.tursoCloud,
        persistenceEnabled: report.persistenceEnabled,
        cloudinaryConfigured: report.cloudinaryConfigured,
        sync: report.sync,
        counts: {
          siteImages:
            report.summary.heroSlides + (report.summary.hasPracticeImage ? 1 : 0),
          categories: report.summary.categories,
          projects: report.summary.projects,
          journal: report.summary.journal,
        },
      }));
    },
    [],
  );

  const handleVerifyDatabase = useCallback(
    async (options?: { silent?: boolean }): Promise<DatabaseVerificationReport | null> => {
      if (!token) return null;
      setVerifyingDb(true);
      try {
        const res = await adminFetch('/api/admin/database/verify', {
          method: 'POST',
        });
        const body = (await res.json().catch(() => ({}))) as Partial<
          DatabaseVerificationReport & { error?: string }
        >;
        if (!res.ok || !body.ok || !Array.isArray(body.tables)) {
          if (!options?.silent) {
            notify(
              'err',
              body.error || 'Não foi possível verificar as tabelas e o storage.',
            );
          }
          return null;
        }
        const report = body as DatabaseVerificationReport;
        applyVerificationReport(report);
        if (!options?.silent) {
          if (report.status === 'SYNCHRONIZED') {
            notify(
              'ok',
              'Tabelas e storage verificados: tudo 100% sincronizado.',
            );
          } else if (report.status === 'PARTIAL_MEDIA') {
            notify(
              'ok',
              `Tabelas ativas, com ${report.sync.remainingLocalAssets} imagem(ns) ainda por enviar para o Cloudinary.`,
            );
          } else {
            notify(
              'err',
              'Banco vazio ou tabelas eliminadas. Inicialize as tabelas e adicione conteúdo no painel.',
            );
          }
        }
        return report;
      } catch {
        if (!options?.silent) {
          notify('err', 'Erro de rede ao verificar tabelas e storage.');
        }
        return null;
      } finally {
        setVerifyingDb(false);
      }
    },
    [token, adminFetch, applyVerificationReport, notify],
  );

  useEffect(() => {
    if (
      token &&
      activeTab === 'sync' &&
      !verifyReport &&
      !verifyingDb &&
      !wipingDb
    ) {
      void handleVerifyDatabase({ silent: true });
    }
  }, [
    token,
    activeTab,
    verifyReport,
    verifyingDb,
    wipingDb,
    handleVerifyDatabase,
  ]);

  const handleWipeDatabase = async () => {
    if (!adminStorage.persistenceEnabled || wipingDb) return;
    setWipingDb(true);
    try {
      const res = await adminFetch('/api/admin/database/wipe', {
        method: 'POST',
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        verification?: DatabaseVerificationReport;
        error?: string;
      };
      if (!res.ok || !body.ok || !body.verification) {
        notify(
          'err',
          body.error || 'Não foi possível eliminar o conteúdo e as tabelas.',
        );
        return;
      }

      setConfirmWipeOpen(false);
      setEditingCategoryId(null);
      setEditingWorkId(null);
      setEditingJournalId(null);
      resetCategoryForm();
      resetWorkForm();
      resetJournalForm();
      setEnquiries([]);
      setHeroDirty(false);
      setPracticeDirty(false);
      setSiteContentDirty(false);
      setLastDbSyncSummary(
        'Todo o conteúdo e todas as tabelas foram eliminados do banco de dados. Clique no Passo 3 para recriar as tabelas vazias e inserir o conteúdo real no painel.',
      );
      setLastMigrationSummary(null);
      applyVerificationReport(body.verification);
      await refreshPortfolio();
      notify(
        'ok',
        'Conteúdo e tabelas eliminados com sucesso.',
      );
    } catch {
      notify('err', 'Erro de rede ao eliminar conteúdo e tabelas.');
    } finally {
      setWipingDb(false);
    }
  };

  const tursoCloud = adminStorage.tursoCloud;
  const persistenceEnabled = adminStorage.persistenceEnabled;
  const cloudinaryConfigured = adminStorage.cloudinaryConfigured;
  const syncStats = adminStorage.sync;
  const canMigrate = persistenceEnabled && cloudinaryConfigured && !migrating;
  const unreadCount = enquiries.filter((e) => e.status === 'NEW').length;

  const filteredWorks = projects.filter((p) => {
    const q = worksSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.portfolioCategory.toLowerCase().includes(q) ||
      p.year.toLowerCase().includes(q)
    );
  });

  const filteredEnquiries = enquiries.filter((item) =>
    enquiryFilter === 'ALL' ? true : item.status === enquiryFilter,
  );

  // --- Unauthenticated Gate ---
  if (!token) {
    const adminEnabled = authStatus?.adminEnabled ?? true;
    const disabledReason = authStatus?.disabledReason ?? null;
    const needsSetup = adminEnabled && (authStatus?.needsSetup ?? false);

    return (
      <div className="min-h-screen bg-white text-black px-5 sm:px-8 py-10 flex flex-col justify-between">
        <div className="max-w-[1320px] w-full mx-auto flex items-center justify-between pb-6 border-b border-black/15">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] uppercase text-black hover:opacity-60 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>VOLKER SCHNÜTTGEN · PUBLIC SITE</span>
          </button>

          <div className="hidden sm:flex items-center gap-5 font-mono text-[10px] tracking-[0.12em] uppercase text-[#595959]">
            <span>RESTRICTED ACCESS</span>
          </div>
        </div>

        <div className="max-w-[460px] w-full mx-auto my-16 border border-black/20 p-8 sm:p-10 bg-white">
          <div className="flex items-center justify-between pb-6 border-b border-black/15">
            <div>
              <span className="block font-mono text-[10px] tracking-[0.16em] uppercase text-[#666666]">
                STUDIO ARCHIVE MANAGEMENT
              </span>
              <h1 className="mt-2 text-[28px] font-normal tracking-[-0.02em] text-black">
                {!adminEnabled
                  ? 'Admin Disabled'
                  : needsSetup
                    ? 'Initialize Studio Admin'
                    : 'Admin Sign In'}
              </h1>
            </div>
            <Lock className="w-5 h-5 text-black/70" strokeWidth={1.5} />
          </div>

          {authLoading ? (
            <p className="py-10 font-mono text-[11px] tracking-[0.12em] uppercase text-[#666666]">
              CHECKING STUDIO SECURITY...
            </p>
          ) : !adminEnabled ? (
            <div className="mt-6 space-y-5">
              <p className="text-[14px] leading-[1.6] text-[#404040]">
                {disabledReason ||
                  'Admin authentication is disabled until required server environment variables are configured.'}
              </p>
              <div className="border border-black/15 bg-[#fafafa] px-4 py-3.5 font-mono text-[10px] tracking-[0.08em] uppercase text-[#595959] space-y-1.5">
                <div>PUBLIC PORTFOLIO: ACTIVE (READ-ONLY)</div>
                <div>
                  REQUIRED ENV: SESSION_SECRET &amp; ADMIN_PASSCODE
                </div>
              </div>
              <button
                type="button"
                onClick={onExit}
                className="w-full inline-flex items-center justify-between border border-black px-5 py-3.5 font-mono text-[11px] tracking-[0.14em] uppercase bg-black text-white hover:bg-black/85 transition-colors cursor-pointer"
              >
                <span>RETURN TO PUBLIC SITE</span>
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          ) : needsSetup ? (
            <form onSubmit={handleSetupAdmin} className="mt-6 space-y-6">
              <p className="text-[14px] leading-[1.6] text-[#404040]">
                Create your master admin password to claim this studio console.
                Once set, the password protects Journal publishing, Portfolio works,
                Categories, Hero imagery, and the Contact inbox.
              </p>

              <div>
                <label
                  htmlFor="setup-password"
                  className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666] mb-1.5"
                >
                  NEW ADMIN PASSWORD (MIN 8 CHARS)
                </label>
                <input
                  id="setup-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent border-b border-black/30 focus:border-black py-2.5 text-[15px] text-black focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="setup-confirm"
                  className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666] mb-1.5"
                >
                  CONFIRM PASSWORD
                </label>
                <input
                  id="setup-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-transparent border-b border-black/30 focus:border-black py-2.5 text-[15px] text-black focus:outline-none"
                />
              </div>

              {authError && (
                <p className="font-mono text-[11px] text-red-700 border border-red-300 bg-red-50 px-3 py-2.5">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-between border border-black px-5 py-3.5 font-mono text-[11px] tracking-[0.14em] uppercase bg-black text-white hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>{authSubmitting ? 'INITIALIZING...' : 'CLAIM ADMIN ACCESS'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-6">
              <p className="text-[14px] leading-[1.6] text-[#404040]">
                Enter the studio admin password to manage works, categories,
                journal entries, Hero imagery, and incoming enquiries.
              </p>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666] mb-1.5"
                >
                  ADMIN PASSWORD
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent border-b border-black/30 focus:border-black py-2.5 text-[15px] text-black focus:outline-none"
                />
              </div>

              {authError && (
                <p className="font-mono text-[11px] text-red-700 border border-red-300 bg-red-50 px-3 py-2.5">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-between border border-black px-5 py-3.5 font-mono text-[11px] tracking-[0.14em] uppercase bg-black text-white hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>{authSubmitting ? 'SIGNING IN...' : 'ENTER STUDIO ADMIN'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </form>
          )}
        </div>

        <div className="max-w-[1320px] w-full mx-auto pt-6 border-t border-black/15 flex flex-wrap justify-between gap-4 font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666]">
          <span>VOLKER SCHNÜTTGEN ARCHIVE SYSTEM</span>
          <span>PRIVATE ACCESS</span>
        </div>
      </div>
    );
  }

  // --- Authenticated Studio Console ---
  const adminNavItems: Array<{
    id: AdminTab;
    code: string;
    label: string;
    meta: string;
  }> = [
    {
      id: 'enquiries',
      code: '01',
      label: 'CONTACT INBOX',
      meta: unreadCount > 0 ? `${unreadCount} NEW` : String(enquiries.length),
    },
    {
      id: 'hero',
      code: '02',
      label: 'SITE & TEXTS',
      meta: String(
        liveHeroImages.filter(Boolean).length + (livePracticeImage ? 1 : 0),
      ).padStart(2, '0'),
    },
    {
      id: 'categories',
      code: '03',
      label: 'CATEGORIES',
      meta: String(categories.length).padStart(2, '0'),
    },
    {
      id: 'works',
      code: '04',
      label: 'WORKS / OBRAS',
      meta: String(projects.length).padStart(2, '0'),
    },
    {
      id: 'journal',
      code: '05',
      label: 'JOURNAL',
      meta: String(journalEntries.length).padStart(2, '0'),
    },
    {
      id: 'sync',
      code: '06',
      label: 'DB SYNC',
      meta: persistenceEnabled ? 'DB OK' : 'OFFLINE',
    },
  ];

  const activeNavItem =
    adminNavItems.find((item) => item.id === activeTab) ?? adminNavItems[0];

  return (
    <div className="min-h-screen bg-white text-black">
      {/* Desktop Fixed Left Lateral Admin Sidebar */}
      <aside
        aria-label="Admin section navigation"
        className="hidden md:flex fixed left-0 top-0 bottom-0 z-40 w-[264px] lg:w-[280px] bg-white border-r border-black/15 flex-col justify-between select-none"
      >
        <div>
          {/* Brand & Back to Site */}
          <div className="px-6 pt-7 pb-6 border-b border-black/15">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[20px] font-semibold tracking-tight text-black">
                VS.
              </span>
              <span className="font-mono text-[9px] tracking-[0.16em] uppercase text-[#666666]">
                ADMIN CONSOLE
              </span>
            </div>
            <h1 className="mt-3 text-[16px] font-normal tracking-[-0.015em] text-black leading-snug">
              Volker Schnüttgen Archive
            </h1>
            <button
              type="button"
              onClick={onExit}
              className="mt-5 w-full inline-flex items-center justify-between border border-black/25 px-3.5 py-2.5 font-mono text-[10px] tracking-[0.14em] uppercase text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
            >
              <span>BACK TO SITE</span>
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>

          {/* Vertical Navigation Menu */}
          <nav className="border-b border-black/15">
            {adminNavItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full border-t border-black/15 px-6 py-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-black text-white'
                      : 'bg-white text-black hover:bg-black/[0.04]'
                  }`}
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span
                      className={`font-mono text-[11px] tracking-[0.08em] tabular-nums ${
                        active ? 'text-[#B3B3B3]' : 'text-[#666666]'
                      }`}
                    >
                      {tab.code}
                    </span>
                    <span className="font-mono text-[11px] tracking-[0.12em] uppercase truncate">
                      {tab.label}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[10px] tracking-[0.08em] tabular-nums shrink-0 ${
                      active ? 'text-white' : 'text-[#595959]'
                    }`}
                  >
                    {tab.meta}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Storage Status & Session Controls */}
        <div className="p-6 border-t border-black/15 space-y-4">
          <div className="space-y-1.5 font-mono text-[10px] tracking-[0.1em] uppercase">
            <div className="flex items-center justify-between text-[#595959]">
              <span>DB</span>
              <span className="text-black">
                {tursoCloud
                  ? 'TURSO CLOUD'
                  : persistenceEnabled
                    ? 'LOCAL SQLITE'
                    : 'READ-ONLY SEED'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#595959]">
              <span>MEDIA</span>
              <span className="text-black">
                {cloudinaryConfigured ? 'CLOUDINARY OK' : 'MISSING'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('sync');
                void refreshPortfolio();
                void fetchEnquiries();
              }}
              className="inline-flex items-center justify-center gap-1.5 border border-black/25 py-2.5 font-mono text-[10px] tracking-[0.12em] uppercase text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
              <span>SYNC DB</span>
            </button>
            <button
              type="button"
              onClick={() => setToken(null)}
              className="inline-flex items-center justify-center gap-1.5 border border-black bg-black text-white py-2.5 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black/80 transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3" strokeWidth={1.5} />
              <span>SIGN OUT</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header + Nav */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-black/15 px-4 py-3 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 border border-black/25 px-2.5 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-black cursor-pointer"
          >
            <ArrowLeft className="w-3 h-3" strokeWidth={1.5} />
            <span>SITE</span>
          </button>
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-black">
            STUDIO ADMIN
          </span>
          <button
            type="button"
            onClick={() => setToken(null)}
            className="inline-flex items-center gap-1 border border-black bg-black text-white px-2.5 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase cursor-pointer"
          >
            <LogOut className="w-3 h-3" strokeWidth={1.5} />
            <span>OUT</span>
          </button>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto pb-0.5">
          {adminNavItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase border whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-black border-black/25'
                }`}
              >
                {tab.label} ({tab.meta})
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area Offset by Left Lateral Sidebar */}
      <div className="md:pl-[264px] lg:pl-[280px]">
        {/* Desktop Active Section Eyebrow Header */}
        <div className="hidden md:flex items-center justify-between px-8 lg:px-12 py-5 border-b border-black/15 bg-white sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[11px] tracking-[0.12em] text-[#666666] tabular-nums">
              {activeNavItem.code}
            </span>
            <span className="text-black/20">/</span>
            <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-black">
              {activeNavItem.label}
            </span>
          </div>
          <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666]">
            {tursoCloud
              ? 'TURSO CLOUD'
              : persistenceEnabled
                ? 'LOCAL SQLITE'
                : 'READ-ONLY SEED'}{' '}
            ·{' '}
            {cloudinaryConfigured ? 'CLOUDINARY READY' : 'CLOUDINARY MISSING'}
          </span>
        </div>

        {/* Integration Notice if Turso or Cloudinary not yet configured */}
        {(!tursoCloud || !cloudinaryConfigured) && (
          <div className="max-w-[1260px] mx-auto px-5 sm:px-8 lg:px-12 mt-6">
            <div className="border border-black/25 bg-[#fafafa] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="text-[13px] leading-[1.5] text-[#262626]">
                <strong className="font-mono text-[10px] tracking-[0.12em] uppercase mr-2">
                  STORAGE MODE:
                </strong>
                {!tursoCloud &&
                  (persistenceEnabled
                    ? 'Saving all edits to local SQLite (local-studio.db). Configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to sync with Turso Cloud. '
                    : 'Running on read-only seed data until TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are configured. ')}
                {!cloudinaryConfigured &&
                  'Use direct HTTPS URLs or studio /assets paths for images, or configure CLOUDINARY_* for drag-and-drop uploads.'}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('sync')}
                className="border border-black/30 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-black hover:bg-black hover:text-white transition-colors cursor-pointer shrink-0"
              >
                OPEN DB SYNC
              </button>
            </div>
          </div>
        )}

        {/* Toast Feedback */}
        {toast && (
          <div className="max-w-[1260px] mx-auto px-5 sm:px-8 lg:px-12 mt-4">
            <div
              className={`px-4 py-3 border font-mono text-[11px] tracking-[0.08em] uppercase flex items-center justify-between ${
                toast.type === 'ok'
                  ? 'border-black bg-black text-white'
                  : 'border-red-500 bg-red-50 text-red-800'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="underline cursor-pointer"
              >
                CLOSE
              </button>
            </div>
          </div>
        )}

        <main className="max-w-[1260px] mx-auto px-5 sm:px-8 lg:px-12 py-10">
        {/* ================= TAB 1: ENQUIRIES ================= */}
        {activeTab === 'enquiries' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-black/20">
              <div>
                <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                  CONTACT FORM SUBMISSIONS
                </span>
                <h2 className="mt-1 text-[30px] font-normal tracking-[-0.02em]">
                  Enquiries Inbox
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['ALL', 'NEW', 'READ', 'ARCHIVED'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setEnquiryFilter(status)}
                    className={`px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] uppercase border cursor-pointer ${
                      enquiryFilter === status
                        ? 'bg-black text-white border-black'
                        : 'border-black/25 text-black hover:border-black'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {enquiriesLoading ? (
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#666666]">
                LOADING ENQUIRIES...
              </p>
            ) : filteredEnquiries.length === 0 ? (
              <div className="border border-black/15 p-10 text-center">
                <p className="text-[16px] text-[#595959]">
                  No contact submissions match this filter yet. Enquiries sent
                  through the Contact page will appear here immediately.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5">
                {filteredEnquiries.map((item) => (
                  <article
                    key={item.id}
                    className="border border-black/20 p-6 bg-white space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-black/10">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span
                            className={`px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase border ${
                              item.status === 'NEW'
                                ? 'bg-black text-white border-black'
                                : 'bg-white text-[#595959] border-black/25'
                            }`}
                          >
                            {item.status}
                          </span>
                          <span className="font-mono text-[11px] tracking-[0.08em] uppercase text-[#595959]">
                            {item.subject}
                            {item.scope ? ` · ${item.scope}` : ''}
                          </span>
                        </div>
                        <h3 className="mt-2 text-[20px] font-normal text-black">
                          {item.name}{' '}
                          <span className="text-[#595959] text-[15px]">
                            ({item.email})
                          </span>
                        </h3>
                        {(item.organisation || item.location) && (
                          <p className="mt-1 font-mono text-[11px] tracking-[0.08em] uppercase text-[#666666]">
                            {[item.organisation, item.location]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="text-right font-mono text-[10px] tracking-[0.1em] uppercase text-[#666666]">
                        {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </div>

                    <p className="text-[15px] leading-[1.65] text-[#1a1a1a] whitespace-pre-wrap">
                      {item.message}
                    </p>

                    <div className="pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2">
                        {item.status !== 'READ' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateEnquiryStatus(item.id, 'READ')
                            }
                            className="inline-flex items-center gap-1.5 border border-black/30 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>MARK READ</span>
                          </button>
                        )}
                        {item.status !== 'ARCHIVED' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateEnquiryStatus(item.id, 'ARCHIVED')
                            }
                            className="border border-black/25 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-[#404040] hover:border-black cursor-pointer"
                          >
                            ARCHIVE
                          </button>
                        )}
                        {item.status !== 'NEW' && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateEnquiryStatus(item.id, 'NEW')
                            }
                            className="border border-black/25 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-[#404040] hover:border-black cursor-pointer"
                          >
                            REOPEN NEW
                          </button>
                        )}
                      </div>

                      {confirmDeleteTarget?.type === 'enquiry' &&
                      confirmDeleteTarget.id === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingKey === `enquiry:${item.id}`}
                            onClick={() => void handleDeleteEnquiry(item.id)}
                            className="border border-red-700 bg-red-700 text-white px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-red-800 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {deletingKey === `enquiry:${item.id}`
                              ? 'DELETING...'
                              : 'CONFIRM DELETE'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingKey === `enquiry:${item.id}`}
                            onClick={() => setConfirmDeleteTarget(null)}
                            className="border border-black/25 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-black hover:border-black cursor-pointer disabled:opacity-50"
                          >
                            CANCEL
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteTarget({
                              type: 'enquiry',
                              id: item.id,
                            })
                          }
                          className="inline-flex items-center gap-1.5 border border-black/25 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-red-700 hover:bg-red-700 hover:text-white hover:border-red-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>DELETE</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================= TAB 2: HERO, SITE IMAGES & EDITORIAL TEXTS ================= */}
        {activeTab === 'hero' && (
          <section className="max-w-[960px] space-y-10">
            <div className="pb-5 border-b border-black/20">
              <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                LANDING OPENING, STUDIO TEXTS &amp; BIOGRAPHY (DATABASE)
              </span>
              <h2 className="mt-1 text-[30px] font-normal tracking-[-0.02em]">
                Hero Images &amp; Site Content
              </h2>
            </div>

            <form
              onSubmit={handleSaveHero}
              className="space-y-8 border border-black/20 p-6 sm:p-8"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                      FLUID CROSSFADE SEQUENCE ({heroDrafts.length} SLIDE{heroDrafts.length === 1 ? '' : 'S'})
                    </span>
                    <p className="mt-1 text-[13px] text-[#595959]">
                      Images fade smoothly in sequence across the landing Hero frame.
                    </p>
                  </div>
                  {heroDrafts.length < 8 && (
                    <button
                      type="button"
                      onClick={() => setHeroDrafts((prev) => [...prev, ''])}
                      className="inline-flex items-center gap-1.5 border border-black px-3 py-2 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>ADD SLIDE</span>
                    </button>
                  )}
                </div>

                {heroDrafts.length === 0 ? (
                  <div className="border border-dashed border-black/25 p-5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#666666]">
                    No Hero slides configured in database. Click ADD SLIDE to add photographs.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {heroDrafts.map((slideUrl, idx) => (
                      <div
                        key={`hero-slide-${idx}`}
                        className="border border-black/15 p-4 bg-[#fafafa] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/10">
                          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-black font-medium">
                            HERO SLIDE {String(idx + 1).padStart(2, '0')}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setHeroDrafts((prev) => {
                                  if (idx === 0) return prev;
                                  const next = [...prev];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  return next;
                                })
                              }
                              aria-label={`Move slide ${idx + 1} earlier`}
                              className="p-1.5 border border-black/20 bg-white hover:border-black disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === heroDrafts.length - 1}
                              onClick={() =>
                                setHeroDrafts((prev) => {
                                  if (idx >= prev.length - 1) return prev;
                                  const next = [...prev];
                                  [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                  return next;
                                })
                              }
                              aria-label={`Move slide ${idx + 1} later`}
                              className="p-1.5 border border-black/20 bg-white hover:border-black disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                discardReplacedSessionUrl(slideUrl);
                                setHeroDrafts((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              aria-label={`Remove slide ${idx + 1}`}
                              className="p-1.5 border border-black/20 bg-white text-red-700 hover:border-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <ImageField
                          label={`SLIDE ${String(idx + 1).padStart(2, '0')} IMAGE`}
                          value={slideUrl}
                          onChange={(val) => {
                            discardReplacedSessionUrl(slideUrl, val);
                            setHeroDrafts((prev) => {
                              const next = [...prev];
                              next[idx] = val;
                              return next;
                            });
                          }}
                          onUploadFile={handleUploadImage}
                          cloudinaryConfigured={cloudinaryConfigured}
                          previewAspect="aspect-[16/10]"
                          allowClear
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-black/15">
                <ImageField
                  label="PRACTICE SECTION PHOTOGRAPH (OPTIONAL)"
                  value={practiceDraft}
                  onChange={(val) => {
                    discardReplacedSessionUrl(practiceDraft, val);
                    setPracticeDraft(val);
                  }}
                  onUploadFile={handleUploadImage}
                  cloudinaryConfigured={cloudinaryConfigured}
                  previewAspect="aspect-[4/4]"
                  allowClear
                />
                <div className="border border-black/15 bg-[#fafafa] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#595959]">
                      BIOGRAPHY / STUDIO VISUAL
                    </span>
                    <h3 className="text-[16px] font-normal text-black">
                      Studio Documentary Video
                    </h3>
                    <p className="text-[13px] leading-[1.6] text-[#404040]">
                      Configure the Biography YouTube documentary video ID and timestamp in the
                      Site Content section below.
                    </p>
                  </div>
                  <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666]">
                    ACTIVE ON PUBLIC SITE · BIOGRAPHY SECTION
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-black/15">
                <button
                  type="button"
                  onClick={() => {
                    void cleanupUnusedSessionUploads([...heroDrafts, practiceDraft]);
                    setHeroDraftsState(liveHeroImages);
                    setHeroDirty(false);
                    setPracticeDraftState(livePracticeImage);
                    setPracticeDirty(false);
                  }}
                  className="border border-black/25 px-4 py-3 font-mono text-[10px] tracking-[0.12em] uppercase text-black hover:border-black cursor-pointer"
                >
                  REVERT IMAGES
                </button>
                <button
                  type="submit"
                  disabled={heroSaving || isAnyUploading || !portfolioLoadedOnce}
                  className="inline-flex items-center gap-3 border border-black bg-black text-white px-6 py-3 font-mono text-[10px] tracking-[0.14em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>
                    {isAnyUploading
                      ? 'UPLOADING IMAGE...'
                      : heroSaving
                        ? 'SAVING...'
                        : 'UPDATE SITE IMAGES'}
                  </span>
                </button>
              </div>
            </form>

            {/* Studio Texts, Disciplines, Biography & Contact (Database) */}
            <form
              noValidate
              onSubmit={handleSaveSiteContent}
              className="space-y-8 border border-black/20 p-6 sm:p-8 bg-white"
            >
              <div className="pb-4 border-b border-black/15 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    HERO COPY, PRACTICE DISCIPLINES, BIOGRAPHY &amp; CONTACT
                  </span>
                  <h3 className="mt-1 text-[24px] font-normal tracking-[-0.02em]">
                    Studio Editorial Content (Database)
                  </h3>
                </div>
                <span
                  className={`px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border ${
                    siteContentDirty
                      ? 'border-black bg-black text-white'
                      : 'border-black/20 text-[#595959]'
                  }`}
                >
                  {siteContentDirty ? 'UNSAVED CHANGES' : 'SAVED IN DATABASE'}
                </span>
              </div>

              <LanguageTabs
                value={siteContentLang}
                onChange={setSiteContentLang}
                hasPt={Boolean(
                  siteContentDraft.heroRole.pt.trim() ||
                    siteContentDraft.biographyStatement.pt.trim() ||
                    siteContentDraft.practiceSubtitle.pt.trim(),
                )}
                hasDe={Boolean(
                  siteContentDraft.heroRole.de.trim() ||
                    siteContentDraft.biographyStatement.de.trim() ||
                    siteContentDraft.practiceSubtitle.de.trim(),
                )}
              />

              {/* Hero Header Texts */}
              <div className="space-y-4 pt-2 border-t border-black/10">
                <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#595959]">
                  01 · HERO HEADER ({siteContentLang.toUpperCase()})
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      WORDMARK (ALL LANGUAGES)
                    </label>
                    <input
                      type="text"
                      value={siteContentDraft.heroWordmark}
                      onChange={(e) =>
                        setSiteContentDraft((s) => ({
                          ...s,
                          heroWordmark: e.target.value,
                        }))
                      }
                      placeholder="VOLKER SCHNÜTTGEN"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      ARTIST ROLE ({siteContentLang.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      value={siteContentDraft.heroRole[siteContentLang]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSiteContentDraft((s) => ({
                          ...s,
                          heroRole: { ...s.heroRole, [siteContentLang]: val },
                        }));
                      }}
                      placeholder="SCULPTOR · NEW MEDIA ARTIST"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      ORIGIN / STUDIO ({siteContentLang.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      value={siteContentDraft.heroOrigin[siteContentLang]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSiteContentDraft((s) => ({
                          ...s,
                          heroOrigin: { ...s.heroOrigin, [siteContentLang]: val },
                        }));
                      }}
                      placeholder="ATTENDORN, 1961 / SINTRA, PORTUGAL"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Practice Section */}
              <div className="space-y-4 pt-5 border-t border-black/15">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#595959]">
                      02 · PRACTICE &amp; DISCIPLINES ({siteContentLang.toUpperCase()})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteContentDraft((s) => {
                        const nextCode = `M.${String(
                          s.practiceDisciplines.length + 1,
                        ).padStart(2, '0')}`;
                        const nextItem: SiteDisciplineItem = {
                          id: `discipline-${Date.now().toString(36)}`,
                          code: nextCode,
                          title: { en: '', pt: '', de: '' },
                          description: { en: '', pt: '', de: '' },
                          tags: { en: [], pt: [], de: [] },
                        };
                        return {
                          ...s,
                          practiceDisciplines: [...s.practiceDisciplines, nextItem],
                        };
                      })
                    }
                    className="inline-flex items-center gap-1.5 border border-black px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>ADD DISCIPLINE</span>
                  </button>
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    PRACTICE SUBTITLE ({siteContentLang.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={siteContentDraft.practiceSubtitle[siteContentLang]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSiteContentDraft((s) => ({
                        ...s,
                        practiceSubtitle: {
                          ...s.practiceSubtitle,
                          [siteContentLang]: val,
                        },
                      }));
                    }}
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  />
                </div>

                {siteContentDraft.practiceDisciplines.length === 0 ? (
                  <div className="border border-dashed border-black/20 p-4 font-mono text-[11px] uppercase tracking-[0.08em] text-[#666666]">
                    No Practice disciplines saved in database.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {siteContentDraft.practiceDisciplines.map((disc, idx) => (
                      <div
                        key={disc.id || `disc-${idx}`}
                        className="border border-black/15 bg-[#fafafa] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/10">
                          <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-black">
                            DISCIPLINE {String(idx + 1).padStart(2, '0')} · {disc.code || 'M'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSiteContentDraft((s) => ({
                                ...s,
                                practiceDisciplines: s.practiceDisciplines.filter(
                                  (_, i) => i !== idx,
                                ),
                              }))
                            }
                            className="inline-flex items-center gap-1 font-mono text-[9px] tracking-[0.1em] uppercase text-red-700 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>REMOVE</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                          <div>
                            <label className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                              CODE
                            </label>
                            <input
                              type="text"
                              value={disc.code}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSiteContentDraft((s) => ({
                                  ...s,
                                  practiceDisciplines: s.practiceDisciplines.map(
                                    (item, i) => (i === idx ? { ...item, code: val } : item),
                                  ),
                                }));
                              }}
                              className="w-full bg-white border-b border-black/25 focus:border-black px-2 py-1.5 text-[13px] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                              TITLE ({siteContentLang.toUpperCase()})
                            </label>
                            <input
                              type="text"
                              value={disc.title[siteContentLang]}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSiteContentDraft((s) => ({
                                  ...s,
                                  practiceDisciplines: s.practiceDisciplines.map(
                                    (item, i) =>
                                      i === idx
                                        ? {
                                            ...item,
                                            title: {
                                              ...item.title,
                                              [siteContentLang]: val,
                                            },
                                          }
                                        : item,
                                  ),
                                }));
                              }}
                              className="w-full bg-white border-b border-black/25 focus:border-black px-2 py-1.5 text-[13px] focus:outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                            DESCRIPTION ({siteContentLang.toUpperCase()})
                          </label>
                          <textarea
                            rows={2}
                            value={disc.description[siteContentLang]}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSiteContentDraft((s) => ({
                                ...s,
                                practiceDisciplines: s.practiceDisciplines.map(
                                  (item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          description: {
                                            ...item.description,
                                            [siteContentLang]: val,
                                          },
                                        }
                                      : item,
                                ),
                              }));
                            }}
                            className="w-full bg-white border-b border-black/25 focus:border-black px-2 py-1.5 text-[13px] focus:outline-none resize-y"
                          />
                        </div>
                        <div>
                          <label className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                            TAGS ({siteContentLang.toUpperCase()} — COMMA SEPARATED)
                          </label>
                          <input
                            type="text"
                            value={(disc.tags[siteContentLang] ?? []).join(', ')}
                            onChange={(e) => {
                              const parsed = e.target.value
                                .split(',')
                                .map((t) => t.trim())
                                .filter(Boolean);
                              setSiteContentDraft((s) => ({
                                ...s,
                                practiceDisciplines: s.practiceDisciplines.map(
                                  (item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          tags: {
                                            ...item.tags,
                                            [siteContentLang]: parsed,
                                          },
                                        }
                                      : item,
                                ),
                              }));
                            }}
                            placeholder="OAK WOOD, STONE, ARCHAIC FORM"
                            className="w-full bg-white border-b border-black/25 focus:border-black px-2 py-1.5 text-[12px] font-mono uppercase focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Biography Section */}
              <div className="space-y-4 pt-5 border-t border-black/15">
                <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#595959]">
                  03 · BIOGRAPHY &amp; DOCUMENTARY VIDEO ({siteContentLang.toUpperCase()})
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      BIOGRAPHY SUBTITLE ({siteContentLang.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      value={siteContentDraft.biographySubtitle[siteContentLang]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSiteContentDraft((s) => ({
                          ...s,
                          biographySubtitle: {
                            ...s.biographySubtitle,
                            [siteContentLang]: val,
                          },
                        }));
                      }}
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      YOUTUBE VIDEO URL OR ID
                    </label>
                    <input
                      type="text"
                      value={siteContentDraft.biographyVideoId}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const extracted = extractYouTubeVideoId(raw);
                        setSiteContentDraft((s) => ({
                          ...s,
                          biographyVideoId: extracted || raw,
                        }));
                      }}
                      placeholder="aLr3nrqZ9jE or https://youtu.be/..."
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] font-mono focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      VIDEO START (SECONDS)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={86400}
                      value={siteContentDraft.biographyVideoStart}
                      onChange={(e) =>
                        setSiteContentDraft((s) => ({
                          ...s,
                          biographyVideoStart: Math.max(
                            0,
                            Number.parseInt(e.target.value || '0', 10) || 0,
                          ),
                        }))
                      }
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    BIOGRAPHY STATEMENT ({siteContentLang.toUpperCase()})
                  </label>
                  <textarea
                    rows={4}
                    value={siteContentDraft.biographyStatement[siteContentLang]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSiteContentDraft((s) => ({
                        ...s,
                        biographyStatement: {
                          ...s.biographyStatement,
                          [siteContentLang]: val,
                        },
                      }));
                    }}
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    VIDEO CAPTION ({siteContentLang.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={siteContentDraft.biographyCaption[siteContentLang]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSiteContentDraft((s) => ({
                        ...s,
                        biographyCaption: {
                          ...s.biographyCaption,
                          [siteContentLang]: val,
                        },
                      }));
                    }}
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] font-mono uppercase focus:outline-none"
                  />
                </div>

                {/* Biography Stats */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666]">
                      MILESTONE STATS ({siteContentDraft.biographyStats.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSiteContentDraft((s) => {
                          const nextStat: SiteStatItem = {
                            value: '2026',
                            label: { en: '', pt: '', de: '' },
                          };
                          return {
                            ...s,
                            biographyStats: [...s.biographyStats, nextStat],
                          };
                        })
                      }
                      className="inline-flex items-center gap-1 border border-black px-2.5 py-1 font-mono text-[9px] tracking-[0.12em] uppercase hover:bg-black hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>ADD STAT</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {siteContentDraft.biographyStats.map((stat, idx) => (
                      <div
                        key={`bio-stat-${idx}`}
                        className="border border-black/15 bg-[#fafafa] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                            STAT {String(idx + 1).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSiteContentDraft((s) => ({
                                ...s,
                                biographyStats: s.biographyStats.filter((_, i) => i !== idx),
                              }))
                            }
                            className="font-mono text-[9px] uppercase text-red-700 hover:underline cursor-pointer"
                          >
                            REMOVE
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={stat.value}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSiteContentDraft((s) => ({
                                ...s,
                                biographyStats: s.biographyStats.map((item, i) =>
                                  i === idx ? { ...item, value: val } : item,
                                ),
                              }));
                            }}
                            placeholder="1961"
                            className="bg-white border-b border-black/25 focus:border-black px-2 py-1 text-[13px] font-mono focus:outline-none"
                          />
                          <input
                            type="text"
                            value={stat.label[siteContentLang]}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSiteContentDraft((s) => ({
                                ...s,
                                biographyStats: s.biographyStats.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...item,
                                        label: {
                                          ...item.label,
                                          [siteContentLang]: val,
                                        },
                                      }
                                    : item,
                                ),
                              }));
                            }}
                            placeholder={`Label (${siteContentLang.toUpperCase()})`}
                            className="col-span-2 bg-white border-b border-black/25 focus:border-black px-2 py-1 text-[12px] focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Contact Info */}
              <div className="space-y-4 pt-5 border-t border-black/15">
                <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#595959]">
                  04 · CONTACT FOOTER DETAILS
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      DIRECT STUDIO EMAIL
                    </label>
                    <input
                      type="email"
                      value={siteContentDraft.contactEmail}
                      onChange={(e) =>
                        setSiteContentDraft((s) => ({
                          ...s,
                          contactEmail: e.target.value,
                        }))
                      }
                      placeholder="mail@volker-schnuettgen.com"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      STUDIO LABEL
                    </label>
                    <input
                      type="text"
                      value={siteContentDraft.contactStudioName}
                      onChange={(e) =>
                        setSiteContentDraft((s) => ({
                          ...s,
                          contactStudioName: e.target.value,
                        }))
                      }
                      placeholder="[STUDIO]"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      STUDIO LOCATION
                    </label>
                    <input
                      type="text"
                      value={siteContentDraft.contactStudioLocation}
                      onChange={(e) =>
                        setSiteContentDraft((s) => ({
                          ...s,
                          contactStudioLocation: e.target.value,
                        }))
                      }
                      placeholder="Sintra, Portugal"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-black/15">
                <button
                  type="button"
                  onClick={() => {
                    setSiteContentDraftState(liveSiteContent ?? createEmptySiteContent());
                    setSiteContentDirty(false);
                  }}
                  className="border border-black/25 px-4 py-3 font-mono text-[10px] tracking-[0.12em] uppercase text-black hover:border-black cursor-pointer"
                >
                  REVERT TEXTS
                </button>
                <button
                  type="submit"
                  disabled={siteContentSaving || !portfolioLoadedOnce}
                  className="inline-flex items-center gap-3 border border-black bg-black text-white px-6 py-3 font-mono text-[10px] tracking-[0.14em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>
                    {siteContentSaving ? 'SAVING TO DATABASE...' : 'SAVE SITE CONTENT'}
                  </span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* ================= TAB 3: CATEGORIES ================= */}
        {activeTab === 'categories' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* List */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-end justify-between pb-4 border-b border-black/20">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    PORTFOLIO TAXONOMY
                  </span>
                  <h2 className="mt-1 text-[28px] font-normal tracking-[-0.02em]">
                    Categories ({categories.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="inline-flex items-center gap-1.5 border border-black px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>NEW CATEGORY</span>
                </button>
              </div>

              <div className="space-y-3">
                {categories.map((cat) => {
                  const isConfirming =
                    confirmDeleteTarget?.type === 'category' &&
                    confirmDeleteTarget.id === cat.id;
                  const isDeleting = deletingKey === `category:${cat.id}`;
                  const linkedWorksCount = projects.filter(
                    (p) => p.portfolioCategory === cat.id,
                  ).length;

                  return (
                    <div
                      key={cat.id}
                      className={`border p-4 flex items-center gap-4 ${
                        editingCategoryId === cat.id
                          ? 'border-black bg-[#fafafa]'
                          : 'border-black/20 bg-white'
                      }`}
                    >
                      <img
                        src={cat.image}
                        alt={cat.title}
                        className={
                          cat.imageOrientation === 'horizontal'
                            ? 'w-20 h-12 object-cover border border-black/15 shrink-0'
                            : 'w-14 h-20 object-cover border border-black/15 shrink-0'
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666]">
                          {cat.code} · ID: {cat.id} ·{' '}
                          {cat.imageOrientation === 'horizontal'
                            ? 'HORIZONTAL'
                            : 'VERTICAL'}
                        </span>
                        <h3 className="text-[18px] font-normal text-black truncate">
                          {cat.title}
                        </h3>
                        <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[#595959] truncate">
                          {cat.categoryLine}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] uppercase">
                          <span className="border border-black bg-black text-white px-1.5 py-0.5">
                            EN
                          </span>
                          <span
                            className={`border px-1.5 py-0.5 ${
                              hasCategoryLocale(cat, 'pt')
                                ? 'border-black text-black'
                                : 'border-black/20 text-[#888888]'
                            }`}
                          >
                            PT
                          </span>
                          <span
                            className={`border px-1.5 py-0.5 ${
                              hasCategoryLocale(cat, 'de')
                                ? 'border-black text-black'
                                : 'border-black/20 text-[#888888]'
                            }`}
                          >
                            DE
                          </span>
                        </div>
                        {isConfirming && linkedWorksCount > 0 && (
                          <p className="mt-1 font-mono text-[9px] tracking-[0.08em] uppercase text-red-700">
                            {linkedWorksCount} ARTWORK{linkedWorksCount === 1 ? '' : 'S'} LINKED
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => startEditCategory(cat)}
                          className="border border-black/30 px-3 py-1 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white cursor-pointer disabled:opacity-50"
                        >
                          EDIT
                        </button>
                        {isConfirming ? (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteCategory(cat.id)}
                              className="border border-red-700 bg-red-700 text-white px-2 py-1 font-mono text-[9px] tracking-[0.1em] uppercase hover:bg-red-800 cursor-pointer disabled:opacity-50"
                            >
                              {isDeleting ? '...' : 'CONFIRM'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteTarget(null)}
                              className="border border-black/25 px-2 py-1 font-mono text-[9px] tracking-[0.1em] uppercase text-black hover:border-black cursor-pointer disabled:opacity-50"
                            >
                              NO
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteTarget({
                                type: 'category',
                                id: cat.id,
                              })
                            }
                            className="border border-black/20 px-3 py-1 font-mono text-[10px] tracking-[0.12em] uppercase text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                          >
                            DELETE
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Form */}
            <form
              ref={categoryFormRef}
              onSubmit={handleSaveCategory}
              noValidate
              className="lg:col-span-6 border border-black/20 p-6 sm:p-8 space-y-6 bg-white"
            >
              <div className="flex items-center justify-between pb-4 border-b border-black/15">
                <h3 className="text-[22px] font-normal">
                  {editingCategoryId
                    ? `Edit Category: ${editingCategoryId}`
                    : 'Create New Category'}
                </h3>
                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="font-mono text-[10px] tracking-[0.12em] uppercase underline cursor-pointer"
                  >
                    CANCEL EDIT
                  </button>
                )}
              </div>

              <LanguageTabs
                value={categoryLang}
                onChange={setCategoryLang}
                hasPt={hasCategoryLocale(categoryDraft, 'pt')}
                hasDe={hasCategoryLocale(categoryDraft, 'de')}
              />

              {categoryLang === 'en' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        INDEX CODE *
                      </label>
                      <input
                        type="text"
                        value={categoryDraft.code}
                        onChange={(e) =>
                          setCategoryDraft((d) => ({ ...d, code: e.target.value }))
                        }
                        placeholder="05"
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CATEGORY TITLE (EN) *
                      </label>
                      <input
                        type="text"
                        value={categoryDraft.title}
                        onChange={(e) =>
                          setCategoryDraft((d) => ({ ...d, title: e.target.value }))
                        }
                        placeholder="Bronze"
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                  </div>

                  {!editingCategoryId && (
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CATEGORY KEY (OPTIONAL, AUTO-GENERATED FROM TITLE)
                      </label>
                      <input
                        type="text"
                        value={categoryDraft.id}
                        onChange={(e) =>
                          setCategoryDraft((d) => ({ ...d, id: e.target.value }))
                        }
                        placeholder="BRONZE"
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] uppercase focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      SUBTITLE LINE (EN) *
                    </label>
                    <input
                      type="text"
                      value={categoryDraft.categoryLine}
                      onChange={(e) =>
                        setCategoryDraft((d) => ({
                          ...d,
                          categoryLine: e.target.value,
                        }))
                      }
                      placeholder="CAST METAL · PATINA & WEIGHT"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      META LINE (EN)
                    </label>
                    <input
                      type="text"
                      value={categoryDraft.metaLine}
                      onChange={(e) =>
                        setCategoryDraft((d) => ({ ...d, metaLine: e.target.value }))
                      }
                      placeholder="EDITION · EDITIONED WORKS"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      CATEGORY TITLE ({categoryLang.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      value={categoryDraft.translations?.[categoryLang]?.title ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCategoryDraft((d) => ({
                          ...d,
                          translations: {
                            ...d.translations,
                            [categoryLang]: {
                              ...d.translations?.[categoryLang],
                              title: val,
                            },
                          },
                        }));
                      }}
                      placeholder={
                        categoryDraft.title
                          ? `EN: ${categoryDraft.title}`
                          : categoryLang === 'pt'
                            ? 'Bronze'
                            : 'Bronze'
                      }
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      SUBTITLE LINE ({categoryLang.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      value={
                        categoryDraft.translations?.[categoryLang]?.categoryLine ?? ''
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        setCategoryDraft((d) => ({
                          ...d,
                          translations: {
                            ...d.translations,
                            [categoryLang]: {
                              ...d.translations?.[categoryLang],
                              categoryLine: val,
                            },
                          },
                        }));
                      }}
                      placeholder={
                        categoryDraft.categoryLine
                          ? `EN: ${categoryDraft.categoryLine}`
                          : ''
                      }
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      META LINE ({categoryLang.toUpperCase()})
                    </label>
                    <input
                      type="text"
                      value={categoryDraft.translations?.[categoryLang]?.metaLine ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCategoryDraft((d) => ({
                          ...d,
                          translations: {
                            ...d.translations,
                            [categoryLang]: {
                              ...d.translations?.[categoryLang],
                              metaLine: val,
                            },
                          },
                        }));
                      }}
                      placeholder={
                        categoryDraft.metaLine
                          ? `EN: ${categoryDraft.metaLine}`
                          : ''
                      }
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="space-y-2 pt-2 border-t border-black/15">
                <span className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666]">
                  COVER PHOTO FORMAT *
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        value: 'vertical',
                        label: 'VERTICAL (3:4)',
                        hint: 'Portrait editorial frame',
                      },
                      {
                        value: 'horizontal',
                        label: 'HORIZONTAL (16:10)',
                        hint: 'Compact corner frame beside text',
                      },
                    ] as const
                  ).map((opt) => {
                    const active =
                      (categoryDraft.imageOrientation ?? 'vertical') === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setCategoryDraft((d) => ({
                            ...d,
                            imageOrientation: opt.value,
                          }))
                        }
                        className={`px-3 py-2.5 border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-black border-black/25 hover:border-black'
                        }`}
                      >
                        <span className="block font-mono text-[10px] tracking-[0.12em] uppercase">
                          {opt.label}
                        </span>
                        <span
                          className={`block font-mono text-[9px] tracking-[0.08em] uppercase mt-0.5 ${
                            active ? 'text-white/75' : 'text-[#666666]'
                          }`}
                        >
                          {opt.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <ImageField
                label={
                  categoryDraft.imageOrientation === 'horizontal'
                    ? 'CATEGORY HORIZONTAL COVER (16:10) *'
                    : 'CATEGORY VERTICAL THUMBNAIL (3:4) *'
                }
                value={categoryDraft.image}
                onChange={(url) => {
                  discardReplacedSessionUrl(categoryDraft.image, url);
                  setCategoryDraft((d) => ({ ...d, image: url }));
                }}
                onUploadFile={handleUploadImage}
                cloudinaryConfigured={cloudinaryConfigured}
                previewAspect={
                  categoryDraft.imageOrientation === 'horizontal'
                    ? 'aspect-[16/10] max-w-[280px]'
                    : 'aspect-[3/4] max-w-[180px]'
                }
              />

              <button
                type="submit"
                disabled={categorySaving || isAnyUploading}
                className="w-full border border-black bg-black text-white py-3.5 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isAnyUploading
                  ? 'UPLOADING IMAGE...'
                  : categorySaving
                    ? 'SAVING...'
                    : editingCategoryId
                      ? 'SAVE CATEGORY CHANGES'
                      : 'CREATE CATEGORY'}
              </button>
            </form>
          </section>
        )}

        {/* ================= TAB 4: WORKS / OBRAS ================= */}
        {activeTab === 'works' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Works list */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-end justify-between pb-4 border-b border-black/20">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    CATALOGUE ARCHIVE
                  </span>
                  <h2 className="mt-1 text-[28px] font-normal tracking-[-0.02em]">
                    Artworks ({projects.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={resetWorkForm}
                  className="inline-flex items-center gap-1.5 border border-black px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>NEW WORK</span>
                </button>
              </div>

              <input
                type="text"
                value={worksSearch}
                onChange={(e) => setWorksSearch(e.target.value)}
                placeholder="Filter works by title, category, or year..."
                className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
              />

              <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
                {filteredWorks.map((work) => {
                  const isConfirming =
                    confirmDeleteTarget?.type === 'work' &&
                    confirmDeleteTarget.id === work.id;
                  const isDeleting = deletingKey === `work:${work.id}`;

                  return (
                    <div
                      key={work.id}
                      className={`border p-3.5 flex items-center gap-3.5 ${
                        editingWorkId === work.id
                          ? 'border-black bg-[#fafafa]'
                          : 'border-black/20 bg-white'
                      }`}
                    >
                      <img
                        src={work.image}
                        alt={work.title}
                        className={
                          work.imageOrientation === 'vertical'
                            ? 'w-12 h-16 object-cover border border-black/15 shrink-0'
                            : 'w-16 h-11 object-cover border border-black/15 shrink-0'
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#666666]">
                          {work.floor} · {work.portfolioCategory} · {work.year} ·{' '}
                          {work.imageOrientation === 'vertical'
                            ? 'VERTICAL'
                            : 'HORIZONTAL'}
                          {work.gallery.length > 0
                            ? ` · +${work.gallery.length} PHOTO${work.gallery.length === 1 ? '' : 'S'}`
                            : ''}
                        </span>
                        <h3 className="text-[16px] font-normal text-black truncate">
                          {work.title}
                        </h3>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] uppercase">
                          <span className="border border-black bg-black text-white px-1.5 py-0.5">
                            EN
                          </span>
                          <span
                            className={`border px-1.5 py-0.5 ${
                              hasWorkLocale(work, 'pt')
                                ? 'border-black text-black'
                                : 'border-black/20 text-[#888888]'
                            }`}
                          >
                            PT
                          </span>
                          <span
                            className={`border px-1.5 py-0.5 ${
                              hasWorkLocale(work, 'de')
                                ? 'border-black text-black'
                                : 'border-black/20 text-[#888888]'
                            }`}
                          >
                            DE
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => startEditWork(work)}
                          className="border border-black/30 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] uppercase hover:bg-black hover:text-white cursor-pointer disabled:opacity-50"
                        >
                          EDIT
                        </button>
                        {isConfirming ? (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteWork(work.id)}
                              className="border border-red-700 bg-red-700 text-white px-2 py-1 font-mono text-[9px] tracking-[0.1em] uppercase hover:bg-red-800 cursor-pointer disabled:opacity-50"
                            >
                              {isDeleting ? '...' : 'OK'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteTarget(null)}
                              className="border border-black/25 px-2 py-1 font-mono text-[9px] tracking-[0.1em] uppercase text-black hover:border-black cursor-pointer disabled:opacity-50"
                            >
                              NO
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteTarget({
                                type: 'work',
                                id: work.id,
                              })
                            }
                            className="border border-black/20 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] uppercase text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                          >
                            DEL
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Work editor */}
            <form
              ref={workFormRef}
              onSubmit={handleSaveWork}
              noValidate
              className="lg:col-span-7 border border-black/20 p-6 sm:p-8 space-y-6 bg-white"
            >
              <div className="flex items-center justify-between pb-4 border-b border-black/15">
                <h3 className="text-[22px] font-normal">
                  {editingWorkId ? `Edit Work: ${workDraft.title}` : 'Add New Artwork'}
                </h3>
                {editingWorkId && (
                  <button
                    type="button"
                    onClick={resetWorkForm}
                    className="font-mono text-[10px] tracking-[0.12em] uppercase underline cursor-pointer"
                  >
                    CANCEL EDIT
                  </button>
                )}
              </div>

              <LanguageTabs
                value={workLang}
                onChange={setWorkLang}
                hasPt={hasWorkLocale(workDraft, 'pt')}
                hasDe={hasWorkLocale(workDraft, 'de')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    INDEX NO.
                  </label>
                  <input
                    type="text"
                    value={workDraft.floor}
                    onChange={(e) =>
                      setWorkDraft((d) => ({ ...d, floor: e.target.value }))
                    }
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    {workLang === 'en'
                      ? 'TITLE (EN) *'
                      : `TITLE (${workLang.toUpperCase()} — OPTIONAL IF SAME)`}
                  </label>
                  {workLang === 'en' ? (
                    <input
                      type="text"
                      value={workDraft.title}
                      onChange={(e) =>
                        setWorkDraft((d) => ({ ...d, title: e.target.value }))
                      }
                      placeholder="Sintra Monolith"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  ) : (
                    <input
                      type="text"
                      value={workDraft.translations?.[workLang]?.title ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setWorkDraft((d) => ({
                          ...d,
                          translations: {
                            ...d.translations,
                            [workLang]: {
                              ...d.translations?.[workLang],
                              title: val,
                            },
                          },
                        }));
                      }}
                      placeholder={
                        workDraft.title
                          ? `EN: ${workDraft.title}`
                          : 'Localized title'
                      }
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  )}
                </div>
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    YEAR *
                  </label>
                  <input
                    type="text"
                    value={workDraft.year}
                    onChange={(e) =>
                      setWorkDraft((d) => ({ ...d, year: e.target.value }))
                    }
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    PORTFOLIO CATEGORY *
                  </label>
                  <select
                    value={workDraft.portfolioCategory}
                    onChange={(e) =>
                      setWorkDraft((d) => ({
                        ...d,
                        portfolioCategory: e.target.value,
                      }))
                    }
                    className="w-full bg-transparent border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  >
                    {workDraft.portfolioCategory &&
                      !categories.some(
                        (cat) => cat.id === workDraft.portfolioCategory,
                      ) && (
                        <option value={workDraft.portfolioCategory}>
                          {workDraft.portfolioCategory} (ARCHIVED)
                        </option>
                      )}
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.title} ({cat.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    TYPOLOGY
                  </label>
                  <select
                    value={workDraft.typology}
                    onChange={(e) =>
                      setWorkDraft((d) => ({
                        ...d,
                        typology: e.target.value as ProjectItem['typology'],
                      }))
                    }
                    className="w-full bg-transparent border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  >
                    <option value="SCULPTURE">SCULPTURE</option>
                    <option value="INSTALLATION">INSTALLATION</option>
                    <option value="SITE & PUBLIC">SITE & PUBLIC</option>
                    <option value="SERIES">SERIES</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    LOCATION
                  </label>
                  <input
                    type="text"
                    value={workDraft.location}
                    onChange={(e) =>
                      setWorkDraft((d) => ({ ...d, location: e.target.value }))
                    }
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  />
                </div>
              </div>

              {workLang === 'en' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CATEGORY SUBTITLE (EN)
                      </label>
                      <input
                        type="text"
                        value={workDraft.categoryLine}
                        onChange={(e) =>
                          setWorkDraft((d) => ({
                            ...d,
                            categoryLine: e.target.value,
                          }))
                        }
                        placeholder="SCULPTURE · MATERIALITY"
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        MEDIUM (EN)
                      </label>
                      <input
                        type="text"
                        value={workDraft.medium}
                        onChange={(e) =>
                          setWorkDraft((d) => ({ ...d, medium: e.target.value }))
                        }
                        placeholder="OAK WOOD · STONE"
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CONTEXT / EXHIBITION (EN)
                      </label>
                      <input
                        type="text"
                        value={workDraft.context}
                        onChange={(e) =>
                          setWorkDraft((d) => ({ ...d, context: e.target.value }))
                        }
                        placeholder="SINTRA STUDIO · 2026"
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      LEAD DESCRIPTION (EN) *
                    </label>
                    <textarea
                      rows={3}
                      value={workDraft.lead}
                      onChange={(e) =>
                        setWorkDraft((d) => ({ ...d, lead: e.target.value }))
                      }
                      placeholder="Concise description of the work..."
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CATEGORY SUBTITLE ({workLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={
                          workDraft.translations?.[workLang]?.categoryLine ?? ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setWorkDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [workLang]: {
                                ...d.translations?.[workLang],
                                categoryLine: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          workDraft.categoryLine
                            ? `EN: ${workDraft.categoryLine}`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        MEDIUM ({workLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={workDraft.translations?.[workLang]?.medium ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setWorkDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [workLang]: {
                                ...d.translations?.[workLang],
                                medium: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          workDraft.medium ? `EN: ${workDraft.medium}` : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CONTEXT ({workLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={workDraft.translations?.[workLang]?.context ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setWorkDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [workLang]: {
                                ...d.translations?.[workLang],
                                context: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          workDraft.context ? `EN: ${workDraft.context}` : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      LEAD DESCRIPTION ({workLang.toUpperCase()})
                    </label>
                    <textarea
                      rows={3}
                      value={workDraft.translations?.[workLang]?.lead ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setWorkDraft((d) => ({
                          ...d,
                          translations: {
                            ...d.translations,
                            [workLang]: {
                              ...d.translations?.[workLang],
                              lead: val,
                            },
                          },
                        }));
                      }}
                      placeholder={
                        workDraft.lead ? `EN: ${workDraft.lead}` : ''
                      }
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                    />
                  </div>
                </>
              )}

              <div className="space-y-2.5 pt-2 border-t border-black/15">
                <span className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666]">
                  PRIMARY / INITIAL PHOTO FORMAT *
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      {
                        value: 'horizontal',
                        label: 'HORIZONTAL (16:10)',
                        hint: 'Landscape opening frame when viewing work',
                      },
                      {
                        value: 'vertical',
                        label: 'VERTICAL (3:4)',
                        hint: 'Portrait opening frame for tall sculptures',
                      },
                    ] as const
                  ).map((opt) => {
                    const active =
                      (workDraft.imageOrientation ?? 'horizontal') === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setWorkDraft((d) => ({
                            ...d,
                            imageOrientation: opt.value,
                          }))
                        }
                        className={`px-3 py-2.5 border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-black border-black/25 hover:border-black'
                        }`}
                      >
                        <span className="block font-mono text-[10px] tracking-[0.12em] uppercase">
                          {opt.label}
                        </span>
                        <span
                          className={`block font-mono text-[9px] tracking-[0.08em] uppercase mt-0.5 ${
                            active ? 'text-white/75' : 'text-[#666666]'
                          }`}
                        >
                          {opt.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <ImageField
                label={
                  workDraft.imageOrientation === 'vertical'
                    ? 'PRIMARY / INITIAL ARTWORK PHOTO (VERTICAL 3:4) *'
                    : 'PRIMARY / INITIAL ARTWORK PHOTO (HORIZONTAL 16:10) *'
                }
                value={workDraft.image}
                onChange={(url) => {
                  discardReplacedSessionUrl(workDraft.image, url);
                  setWorkDraft((d) => ({ ...d, image: url }));
                }}
                onUploadFile={handleUploadImage}
                cloudinaryConfigured={cloudinaryConfigured}
                previewAspect={
                  workDraft.imageOrientation === 'vertical'
                    ? 'aspect-[3/4] max-w-[200px]'
                    : 'aspect-[16/10] max-w-[320px]'
                }
              />

              <div className="space-y-4 pt-3 border-t border-black/15">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                      GALLERY PHOTOGRAPHS ({workDraft.gallery.length} · UNLIMITED)
                    </span>
                    <p className="mt-0.5 text-[12px] text-[#595959]">
                      Add as many detail, angle, and exhibition photographs as needed (no limit).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {cloudinaryConfigured && (
                      <>
                        <input
                          ref={workGalleryMultiInputRef}
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              void handleBatchUploadWorkGallery(e.target.files);
                            }
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={workBatchUploadTotal > 0}
                          onClick={() => workGalleryMultiInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 border border-black bg-black text-white px-3 py-2 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {workBatchUploadTotal > 0
                              ? `UPLOADING ${workBatchUploadTotal} PHOTOS...`
                              : 'UPLOAD MULTIPLE PHOTOS'}
                          </span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setWorkDraft((d) => ({
                          ...d,
                          gallery: [...d.gallery, ''],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 border border-black px-3 py-2 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>ADD PHOTO SLOT</span>
                    </button>
                  </div>
                </div>

                {cloudinaryConfigured && (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files?.length) {
                        void handleBatchUploadWorkGallery(e.dataTransfer.files);
                      }
                    }}
                    className="border border-dashed border-black/25 hover:border-black/60 bg-[#fafafa] px-4 py-3 text-center transition-colors"
                  >
                    <span className="font-mono text-[9.5px] tracking-[0.12em] uppercase text-[#595959]">
                      DRAG & DROP MULTIPLE PHOTOS HERE OR CLICK &ldquo;UPLOAD MULTIPLE PHOTOS&rdquo; ABOVE (UNLIMITED)
                    </span>
                  </div>
                )}

                {workDraft.gallery.length === 0 ? (
                  <div className="border border-dashed border-black/20 p-4 text-[12px] text-[#666666] font-mono uppercase tracking-[0.08em]">
                    No additional gallery photos yet — upload multiple files at once or click ADD PHOTO SLOT.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {workDraft.gallery.map((imgUrl, idx) => (
                      <div
                        key={`work-gallery-${idx}`}
                        className="border border-black/15 p-3.5 bg-[#fafafa] space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/10">
                          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-black">
                            PHOTO {String(idx + 1).padStart(2, '0')}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setWorkDraft((d) => {
                                  if (idx === 0) return d;
                                  const next = [...d.gallery];
                                  [next[idx - 1], next[idx]] = [
                                    next[idx],
                                    next[idx - 1],
                                  ];
                                  return { ...d, gallery: next };
                                })
                              }
                              aria-label={`Move gallery photo ${idx + 1} earlier`}
                              className="p-1 border border-black/20 bg-white hover:border-black disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx >= workDraft.gallery.length - 1}
                              onClick={() =>
                                setWorkDraft((d) => {
                                  if (idx >= d.gallery.length - 1) return d;
                                  const next = [...d.gallery];
                                  [next[idx + 1], next[idx]] = [
                                    next[idx],
                                    next[idx + 1],
                                  ];
                                  return { ...d, gallery: next };
                                })
                              }
                              aria-label={`Move gallery photo ${idx + 1} later`}
                              className="p-1 border border-black/20 bg-white hover:border-black disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                discardReplacedSessionUrl(imgUrl);
                                setWorkDraft((d) => ({
                                  ...d,
                                  gallery: d.gallery.filter((_, i) => i !== idx),
                                }));
                              }}
                              aria-label={`Remove gallery photo ${idx + 1}`}
                              className="p-1 border border-black/20 bg-white text-red-700 hover:border-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <ImageField
                          label={`GALLERY PHOTO ${String(idx + 1).padStart(2, '0')}`}
                          value={imgUrl}
                          onChange={(url) => {
                            discardReplacedSessionUrl(imgUrl, url);
                            setWorkDraft((d) => {
                              const next = [...d.gallery];
                              next[idx] = url;
                              return { ...d, gallery: next };
                            });
                          }}
                          onUploadFile={handleUploadImage}
                          cloudinaryConfigured={cloudinaryConfigured}
                          previewAspect="aspect-[4/3]"
                          allowClear
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4 pt-2 border-t border-black/15">
                <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                  NOTES ({workLang.toUpperCase()} · MATERIAL · FORM · CONTEXT)
                </span>
                {([0, 1, 2] as const).map((idx) => {
                  const defaultLocalizedLabel =
                    workLang === 'pt'
                      ? idx === 0
                        ? 'Matéria'
                        : idx === 1
                          ? 'Forma'
                          : 'Contexto'
                      : idx === 0
                        ? 'Material'
                        : idx === 1
                          ? 'Form'
                          : 'Kontext';

                  const currentStep =
                    workLang === 'en'
                      ? workDraft.steps[idx]
                      : (workDraft.translations?.[workLang]?.steps?.[idx] ?? {
                          label: defaultLocalizedLabel,
                          text: '',
                        });

                  return (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={currentStep.label}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (workLang === 'en') {
                            setWorkDraft((d) => {
                              const steps = d.steps.map((s, sIdx) =>
                                sIdx === idx ? { ...s, label: val } : s,
                              ) as ProjectItem['steps'];
                              return { ...d, steps };
                            });
                          } else {
                            setWorkDraft((d) => {
                              const prevLoc = d.translations?.[workLang] ?? {};
                              const prevSteps: ProjectItem['steps'] =
                                prevLoc.steps ?? [
                                  {
                                    label: workLang === 'pt' ? 'Matéria' : 'Material',
                                    text: '',
                                  },
                                  {
                                    label: workLang === 'pt' ? 'Forma' : 'Form',
                                    text: '',
                                  },
                                  {
                                    label:
                                      workLang === 'pt' ? 'Contexto' : 'Kontext',
                                    text: '',
                                  },
                                ];
                              const nextSteps = prevSteps.map((s, sIdx) =>
                                sIdx === idx ? { ...s, label: val } : s,
                              ) as ProjectItem['steps'];
                              return {
                                ...d,
                                translations: {
                                  ...d.translations,
                                  [workLang]: {
                                    ...prevLoc,
                                    steps: nextSteps,
                                  },
                                },
                              };
                            });
                          }
                        }}
                        className="border-b border-black/25 focus:border-black py-1.5 font-mono text-[11px] uppercase focus:outline-none"
                      />
                      <input
                        type="text"
                        value={currentStep.text}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (workLang === 'en') {
                            setWorkDraft((d) => {
                              const steps = d.steps.map((s, sIdx) =>
                                sIdx === idx ? { ...s, text: val } : s,
                              ) as ProjectItem['steps'];
                              return { ...d, steps };
                            });
                          } else {
                            setWorkDraft((d) => {
                              const prevLoc = d.translations?.[workLang] ?? {};
                              const prevSteps: ProjectItem['steps'] =
                                prevLoc.steps ?? [
                                  {
                                    label: workLang === 'pt' ? 'Matéria' : 'Material',
                                    text: '',
                                  },
                                  {
                                    label: workLang === 'pt' ? 'Forma' : 'Form',
                                    text: '',
                                  },
                                  {
                                    label:
                                      workLang === 'pt' ? 'Contexto' : 'Kontext',
                                    text: '',
                                  },
                                ];
                              const nextSteps = prevSteps.map((s, sIdx) =>
                                sIdx === idx ? { ...s, text: val } : s,
                              ) as ProjectItem['steps'];
                              return {
                                ...d,
                                translations: {
                                  ...d.translations,
                                  [workLang]: {
                                    ...prevLoc,
                                    steps: nextSteps,
                                  },
                                },
                              };
                            });
                          }
                        }}
                        placeholder={
                          workLang === 'en'
                            ? 'Optional note about material, form, or context'
                            : workDraft.steps[idx]?.text
                              ? `EN: ${workDraft.steps[idx].text}`
                              : ''
                        }
                        className="sm:col-span-3 border-b border-black/25 focus:border-black py-1.5 text-[13px] focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>

              <label className="inline-flex items-center gap-2.5 font-mono text-[11px] tracking-[0.1em] uppercase cursor-pointer">
                <input
                  type="checkbox"
                  checked={workDraft.featured}
                  onChange={(e) =>
                    setWorkDraft((d) => ({ ...d, featured: e.target.checked }))
                  }
                  className="w-4 h-4 accent-black"
                />
                <span>FEATURED WORK</span>
              </label>

              <button
                type="submit"
                disabled={workSaving || isAnyUploading}
                className="w-full border border-black bg-black text-white py-3.5 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isAnyUploading
                  ? 'UPLOADING IMAGE...'
                  : workSaving
                    ? 'SAVING...'
                    : editingWorkId
                      ? 'SAVE WORK CHANGES'
                      : 'PUBLISH NEW WORK'}
              </button>
            </form>
          </section>
        )}

        {/* ================= TAB 5: JOURNAL ================= */}
        {activeTab === 'journal' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Journal List */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-end justify-between pb-4 border-b border-black/20">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    EXHIBITIONS & PUBLICATIONS
                  </span>
                  <h2 className="mt-1 text-[28px] font-normal tracking-[-0.02em]">
                    Journal ({journalEntries.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={resetJournalForm}
                  className="inline-flex items-center gap-1.5 border border-black px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>NEW ENTRY</span>
                </button>
              </div>

              <div className="space-y-3">
                {journalEntries.map((entry) => {
                  const isConfirming =
                    confirmDeleteTarget?.type === 'journal' &&
                    confirmDeleteTarget.id === entry.id;
                  const isDeleting = deletingKey === `journal:${entry.id}`;

                  return (
                    <div
                      key={entry.id}
                      className={`border p-4 flex items-center gap-4 ${
                        editingJournalId === entry.id
                          ? 'border-black bg-[#fafafa]'
                          : 'border-black/20 bg-white'
                      }`}
                    >
                      <img
                        src={entry.image}
                        alt={entry.title}
                        className="w-16 h-16 object-cover border border-black/15 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] tracking-[0.1em] uppercase text-[#666666]">
                          {entry.category} · {entry.date}
                        </span>
                        <h3 className="text-[16px] font-normal text-black line-clamp-2">
                          {entry.title}
                        </h3>
                        <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] uppercase">
                          <span className="border border-black bg-black text-white px-1.5 py-0.5">
                            EN
                          </span>
                          <span
                            className={`border px-1.5 py-0.5 ${
                              hasJournalLocale(entry, 'pt')
                                ? 'border-black text-black'
                                : 'border-black/20 text-[#888888]'
                            }`}
                          >
                            PT
                          </span>
                          <span
                            className={`border px-1.5 py-0.5 ${
                              hasJournalLocale(entry, 'de')
                                ? 'border-black text-black'
                                : 'border-black/20 text-[#888888]'
                            }`}
                          >
                            DE
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => startEditJournal(entry)}
                          className="border border-black/30 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] uppercase hover:bg-black hover:text-white cursor-pointer disabled:opacity-50"
                        >
                          EDIT
                        </button>
                        {isConfirming ? (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDeleteJournal(entry.id)}
                              className="border border-red-700 bg-red-700 text-white px-2 py-1 font-mono text-[9px] tracking-[0.1em] uppercase hover:bg-red-800 cursor-pointer disabled:opacity-50"
                            >
                              {isDeleting ? '...' : 'OK'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteTarget(null)}
                              className="border border-black/25 px-2 py-1 font-mono text-[9px] tracking-[0.1em] uppercase text-black hover:border-black cursor-pointer disabled:opacity-50"
                            >
                              NO
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteTarget({
                                type: 'journal',
                                id: entry.id,
                              })
                            }
                            className="border border-black/20 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] uppercase text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                          >
                            DEL
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Journal Form */}
            <form
              ref={journalFormRef}
              onSubmit={handleSaveJournal}
              noValidate
              className="lg:col-span-7 border border-black/20 p-6 sm:p-8 space-y-6 bg-white"
            >
              <div className="flex items-center justify-between pb-4 border-b border-black/15">
                <h3 className="text-[22px] font-normal">
                  {editingJournalId
                    ? `Edit Journal Entry`
                    : 'Publish New Journal Entry'}
                </h3>
                {editingJournalId && (
                  <button
                    type="button"
                    onClick={resetJournalForm}
                    className="font-mono text-[10px] tracking-[0.12em] uppercase underline cursor-pointer"
                  >
                    CANCEL EDIT
                  </button>
                )}
              </div>

              <LanguageTabs
                value={journalLang}
                onChange={setJournalLang}
                hasPt={
                  hasJournalLocale(journalDraft, 'pt') ||
                  Boolean(journalIntroLangText.pt.trim()) ||
                  Boolean(journalDetailsLangText.pt.trim())
                }
                hasDe={
                  hasJournalLocale(journalDraft, 'de') ||
                  Boolean(journalIntroLangText.de.trim()) ||
                  Boolean(journalDetailsLangText.de.trim())
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    CATEGORY *
                  </label>
                  <select
                    value={journalDraft.category}
                    onChange={(e) =>
                      setJournalDraft((d) => ({
                        ...d,
                        category: e.target.value as JournalEntry['category'],
                      }))
                    }
                    className="w-full bg-transparent border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  >
                    <option value="EXHIBITION">EXHIBITION</option>
                    <option value="PUBLICATION">PUBLICATION</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                    DATE OR VENUE TAG ({journalLang.toUpperCase()})
                    {journalLang === 'en' ? ' *' : ''}
                  </label>
                  {journalLang === 'en' ? (
                    <input
                      type="text"
                      value={journalDraft.date}
                      onChange={(e) =>
                        setJournalDraft((d) => ({ ...d, date: e.target.value }))
                      }
                      placeholder="NOVEMBER 2026 · BRAGA"
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  ) : (
                    <input
                      type="text"
                      value={journalDraft.translations?.[journalLang]?.date ?? ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setJournalDraft((d) => ({
                          ...d,
                          translations: {
                            ...d.translations,
                            [journalLang]: {
                              ...d.translations?.[journalLang],
                              date: val,
                            },
                          },
                        }));
                      }}
                      placeholder={
                        journalDraft.date ? `EN: ${journalDraft.date}` : ''
                      }
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                  ARTICLE TITLE ({journalLang.toUpperCase()})
                  {journalLang === 'en' ? ' *' : ''}
                </label>
                {journalLang === 'en' ? (
                  <input
                    type="text"
                    value={journalDraft.title}
                    onChange={(e) =>
                      setJournalDraft((d) => ({ ...d, title: e.target.value }))
                    }
                    placeholder="Exhibition or Publication Title"
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={journalDraft.translations?.[journalLang]?.title ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setJournalDraft((d) => ({
                        ...d,
                        translations: {
                          ...d.translations,
                          [journalLang]: {
                            ...d.translations?.[journalLang],
                            title: val,
                          },
                        },
                      }));
                    }}
                    placeholder={
                      journalDraft.title ? `EN: ${journalDraft.title}` : ''
                    }
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                  LEAD SUBTITLE ({journalLang.toUpperCase()})
                  {journalLang === 'en' ? ' *' : ''}
                </label>
                {journalLang === 'en' ? (
                  <textarea
                    rows={2}
                    value={journalDraft.subtitle}
                    onChange={(e) =>
                      setJournalDraft((d) => ({ ...d, subtitle: e.target.value }))
                    }
                    placeholder="Short editorial summary..."
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                  />
                ) : (
                  <textarea
                    rows={2}
                    value={
                      journalDraft.translations?.[journalLang]?.subtitle ?? ''
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setJournalDraft((d) => ({
                        ...d,
                        translations: {
                          ...d.translations,
                          [journalLang]: {
                            ...d.translations?.[journalLang],
                            subtitle: val,
                          },
                        },
                      }));
                    }}
                    placeholder={
                      journalDraft.subtitle ? `EN: ${journalDraft.subtitle}` : ''
                    }
                    className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                  />
                )}
              </div>

              <ImageField
                label="COVER PHOTOGRAPH *"
                value={journalDraft.image}
                onChange={(url) => {
                  discardReplacedSessionUrl(journalDraft.image, url);
                  setJournalDraft((d) => ({ ...d, image: url }));
                }}
                onUploadFile={handleUploadImage}
                cloudinaryConfigured={cloudinaryConfigured}
              />

              <div className="space-y-4 pt-3 border-t border-black/15">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                      ADDITIONAL JOURNAL PHOTOS ({(journalDraft.gallery ?? []).length})
                    </span>
                    <p className="mt-0.5 text-[12px] text-[#595959]">
                      Add extra exhibition views, catalogue spreads, or installation photographs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setJournalDraft((d) => ({
                        ...d,
                        gallery: [...(d.gallery ?? []), ''],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 border border-black px-3 py-2 font-mono text-[10px] tracking-[0.12em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>ADD PHOTO</span>
                  </button>
                </div>

                {(journalDraft.gallery ?? []).length === 0 ? (
                  <div className="border border-dashed border-black/20 p-4 text-[12px] text-[#666666] font-mono uppercase tracking-[0.08em]">
                    Single cover photo only — click ADD PHOTO to attach additional images.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(journalDraft.gallery ?? []).map((imgUrl, idx) => (
                      <div
                        key={`journal-gallery-${idx}`}
                        className="border border-black/15 p-3.5 bg-[#fafafa] space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/10">
                          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-black">
                            PHOTO {String(idx + 2).padStart(2, '0')}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setJournalDraft((d) => {
                                  const list = [...(d.gallery ?? [])];
                                  if (idx === 0) return d;
                                  [list[idx - 1], list[idx]] = [
                                    list[idx],
                                    list[idx - 1],
                                  ];
                                  return { ...d, gallery: list };
                                })
                              }
                              aria-label={`Move journal photo ${idx + 2} earlier`}
                              className="p-1 border border-black/20 bg-white hover:border-black disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx >= (journalDraft.gallery ?? []).length - 1}
                              onClick={() =>
                                setJournalDraft((d) => {
                                  const list = [...(d.gallery ?? [])];
                                  if (idx >= list.length - 1) return d;
                                  [list[idx + 1], list[idx]] = [
                                    list[idx],
                                    list[idx + 1],
                                  ];
                                  return { ...d, gallery: list };
                                })
                              }
                              aria-label={`Move journal photo ${idx + 2} later`}
                              className="p-1 border border-black/20 bg-white hover:border-black disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                discardReplacedSessionUrl(imgUrl);
                                setJournalDraft((d) => ({
                                  ...d,
                                  gallery: (d.gallery ?? []).filter(
                                    (_, i) => i !== idx,
                                  ),
                                }));
                              }}
                              aria-label={`Remove journal photo ${idx + 2}`}
                              className="p-1 border border-black/20 bg-white text-red-700 hover:border-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <ImageField
                          label={`ADDITIONAL PHOTO ${String(idx + 1).padStart(2, '0')}`}
                          value={imgUrl}
                          onChange={(url) => {
                            discardReplacedSessionUrl(imgUrl, url);
                            setJournalDraft((d) => {
                              const next = [...(d.gallery ?? [])];
                              next[idx] = url;
                              return { ...d, gallery: next };
                            });
                          }}
                          onUploadFile={handleUploadImage}
                          cloudinaryConfigured={cloudinaryConfigured}
                          previewAspect="aspect-[4/3]"
                          allowClear
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {journalLang === 'en' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CREDIT LABEL (EN)
                      </label>
                      <input
                        type="text"
                        value={journalDraft.creditLabel}
                        onChange={(e) =>
                          setJournalDraft((d) => ({
                            ...d,
                            creditLabel: e.target.value,
                          }))
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CREDIT VALUE (EN)
                      </label>
                      <input
                        type="text"
                        value={journalDraft.creditValue}
                        onChange={(e) =>
                          setJournalDraft((d) => ({
                            ...d,
                            creditValue: e.target.value,
                          }))
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        SECONDARY LABEL (EN)
                      </label>
                      <input
                        type="text"
                        value={journalDraft.secondaryLabel}
                        onChange={(e) =>
                          setJournalDraft((d) => ({
                            ...d,
                            secondaryLabel: e.target.value,
                          }))
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        SECONDARY VALUE (EN)
                      </label>
                      <input
                        type="text"
                        value={journalDraft.secondaryValue}
                        onChange={(e) =>
                          setJournalDraft((d) => ({
                            ...d,
                            secondaryValue: e.target.value,
                          }))
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      INTRO PARAGRAPHS (EN — SEPARATE PARAGRAPHS WITH BLANK LINE)
                    </label>
                    <textarea
                      rows={4}
                      value={introText}
                      onChange={(e) => setIntroText(e.target.value)}
                      placeholder="Opening editorial text..."
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        LARGE HEADING (EN)
                      </label>
                      <input
                        type="text"
                        value={journalDraft.largeHeading}
                        onChange={(e) =>
                          setJournalDraft((d) => ({
                            ...d,
                            largeHeading: e.target.value,
                          }))
                        }
                        placeholder="Spatial grammar and material"
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        LARGE HEADING BODY (EN)
                      </label>
                      <textarea
                        rows={3}
                        value={journalDraft.largeHeadingText}
                        onChange={(e) =>
                          setJournalDraft((d) => ({
                            ...d,
                            largeHeadingText: e.target.value,
                          }))
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        SUB HEADING (EN)
                      </label>
                      <input
                        type="text"
                        value={journalDraft.subHeading}
                        onChange={(e) =>
                          setJournalDraft((d) => ({
                            ...d,
                            subHeading: e.target.value,
                          }))
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        SUB HEADING BODY (EN)
                      </label>
                      <textarea
                        rows={2}
                        value={journalDraft.subHeadingText}
                        onChange={(e) =>
                          setJournalDraft((d) => ({
                            ...d,
                            subHeadingText: e.target.value,
                          }))
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        ARCHIVE SUMMARY NOTES (EN — ONE PER LINE)
                      </label>
                      <textarea
                        rows={2}
                        value={detailsText}
                        onChange={(e) => setDetailsText(e.target.value)}
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CREDIT LABEL ({journalLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={
                          journalDraft.translations?.[journalLang]?.creditLabel ??
                          ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [journalLang]: {
                                ...d.translations?.[journalLang],
                                creditLabel: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          journalDraft.creditLabel
                            ? `EN: ${journalDraft.creditLabel}`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        CREDIT VALUE ({journalLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={
                          journalDraft.translations?.[journalLang]?.creditValue ??
                          ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [journalLang]: {
                                ...d.translations?.[journalLang],
                                creditValue: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          journalDraft.creditValue
                            ? `EN: ${journalDraft.creditValue}`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        SECONDARY LABEL ({journalLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={
                          journalDraft.translations?.[journalLang]
                            ?.secondaryLabel ?? ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [journalLang]: {
                                ...d.translations?.[journalLang],
                                secondaryLabel: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          journalDraft.secondaryLabel
                            ? `EN: ${journalDraft.secondaryLabel}`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        SECONDARY VALUE ({journalLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={
                          journalDraft.translations?.[journalLang]
                            ?.secondaryValue ?? ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [journalLang]: {
                                ...d.translations?.[journalLang],
                                secondaryValue: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          journalDraft.secondaryValue
                            ? `EN: ${journalDraft.secondaryValue}`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[13px] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                      INTRO PARAGRAPHS ({journalLang.toUpperCase()} — SEPARATE WITH BLANK LINE)
                    </label>
                    <textarea
                      rows={4}
                      value={journalIntroLangText[journalLang]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setJournalIntroLangText((prev) => ({
                          ...prev,
                          [journalLang]: val,
                        }));
                      }}
                      placeholder={
                        introText ? `EN: ${introText.slice(0, 140)}...` : ''
                      }
                      className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        LARGE HEADING ({journalLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={
                          journalDraft.translations?.[journalLang]?.largeHeading ??
                          ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [journalLang]: {
                                ...d.translations?.[journalLang],
                                largeHeading: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          journalDraft.largeHeading
                            ? `EN: ${journalDraft.largeHeading}`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        LARGE HEADING BODY ({journalLang.toUpperCase()})
                      </label>
                      <textarea
                        rows={3}
                        value={
                          journalDraft.translations?.[journalLang]
                            ?.largeHeadingText ?? ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [journalLang]: {
                                ...d.translations?.[journalLang],
                                largeHeadingText: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          journalDraft.largeHeadingText
                            ? `EN: ${journalDraft.largeHeadingText.slice(0, 120)}...`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        SUB HEADING ({journalLang.toUpperCase()})
                      </label>
                      <input
                        type="text"
                        value={
                          journalDraft.translations?.[journalLang]?.subHeading ?? ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [journalLang]: {
                                ...d.translations?.[journalLang],
                                subHeading: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          journalDraft.subHeading
                            ? `EN: ${journalDraft.subHeading}`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        SUB HEADING BODY ({journalLang.toUpperCase()})
                      </label>
                      <textarea
                        rows={2}
                        value={
                          journalDraft.translations?.[journalLang]
                            ?.subHeadingText ?? ''
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDraft((d) => ({
                            ...d,
                            translations: {
                              ...d.translations,
                              [journalLang]: {
                                ...d.translations?.[journalLang],
                                subHeadingText: val,
                              },
                            },
                          }));
                        }}
                        placeholder={
                          journalDraft.subHeadingText
                            ? `EN: ${journalDraft.subHeadingText.slice(0, 120)}...`
                            : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] tracking-[0.12em] uppercase text-[#666666] mb-1">
                        ARCHIVE SUMMARY NOTES ({journalLang.toUpperCase()} — ONE PER LINE)
                      </label>
                      <textarea
                        rows={2}
                        value={journalDetailsLangText[journalLang]}
                        onChange={(e) => {
                          const val = e.target.value;
                          setJournalDetailsLangText((prev) => ({
                            ...prev,
                            [journalLang]: val,
                          }));
                        }}
                        placeholder={
                          detailsText ? `EN: ${detailsText.slice(0, 100)}...` : ''
                        }
                        className="w-full border-b border-black/25 focus:border-black py-2 text-[14px] focus:outline-none resize-y"
                      />
                    </div>
                  </div>
                </>
              )}

              <label className="inline-flex items-center gap-2.5 font-mono text-[11px] tracking-[0.1em] uppercase cursor-pointer">
                <input
                  type="checkbox"
                  checked={journalDraft.featured}
                  onChange={(e) =>
                    setJournalDraft((d) => ({
                      ...d,
                      featured: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-black"
                />
                <span>SHOW IN JOURNAL SECTION</span>
              </label>

              <button
                type="submit"
                disabled={journalSaving || isAnyUploading}
                className="w-full border border-black bg-black text-white py-3.5 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isAnyUploading
                  ? 'UPLOADING IMAGE...'
                  : journalSaving
                    ? 'SAVING...'
                    : editingJournalId
                      ? 'SAVE JOURNAL ENTRY'
                      : 'PUBLISH JOURNAL ENTRY'}
              </button>
            </form>
          </section>
        )}

        {/* ================= TAB 6: DATABASE SYNC & CLOUD MIGRATION ================= */}
        {activeTab === 'sync' && (
          <section className="space-y-8">
            <div className="pb-5 border-b border-black/20 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                  AUTOMAÇÃO · VERIFICAÇÃO · LIMPEZA · BANCO DE DADOS &amp; CLOUDINARY
                </span>
                <h2 className="mt-1 text-[30px] font-normal tracking-[-0.02em]">
                  Database Sync &amp; Storage
                </h2>
              </div>

              <button
                type="button"
                disabled={verifyingDb || wipingDb || autoSyncingAll}
                onClick={() => {
                  void handleVerifyDatabase();
                  void refreshPortfolio();
                  void fetchAdminStatusAndEnquiries();
                }}
                className="inline-flex items-center gap-2 border border-black/25 px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] uppercase text-black hover:bg-black hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>ATUALIZAR ESTADO</span>
              </button>
            </div>

            {(heroDirty || practiceDirty || siteContentDirty) && (
              <div className="border border-amber-500 bg-amber-50 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-[11px] tracking-[0.06em] uppercase text-amber-950">
                  RASCUNHOS POR GUARDAR EM SITE &amp; TEXTS: Guarde alterações manuais em Hero / Practice / Textos antes de reenviar tudo.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('hero')}
                  className="border border-amber-900 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase text-amber-950 hover:bg-amber-900 hover:text-white transition-colors cursor-pointer"
                >
                  ABRIR SITE &amp; TEXTS
                </button>
              </div>
            )}

            {/* AUTOMAÇÃO COMPLETA: 1-CLICK TURSO + CLOUDINARY + FRONTEND */}
            <div className="border-2 border-black p-6 sm:p-8 bg-[#fafafa] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-black">
                    SINCRONIZAÇÃO AUTOMÁTICA · TURSO + CLOUDINARY + VISITANTE
                  </span>
                  <h3 className="mt-1 text-[24px] sm:text-[26px] font-normal tracking-[-0.02em]">
                    Sincronizar Tudo Automaticamente
                  </h3>
                  <p className="mt-2 max-w-[72ch] text-[14px] leading-[1.6] text-[#404040]">
                    Inicializa e repara todas as tabelas no banco relacional ({tursoCloud ? 'Turso Cloud' : 'SQLite'}),
                    puxa e promove todos os registos e traduções EN / PT / DE, envia automaticamente todas as imagens
                    para o Cloudinary CDN e verifica a leitura real no frontend público do visitante.
                  </p>
                </div>
                <span className="px-3 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border bg-black text-white border-black shrink-0">
                  AUTO SYNC
                </span>
              </div>

              {autoSyncStepLabel && (
                <div className="border border-black bg-white px-4 py-3 font-mono text-[11px] tracking-[0.08em] uppercase text-black flex items-center gap-3">
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0" strokeWidth={1.5} />
                  <span>{autoSyncStepLabel}</span>
                </div>
              )}

              <button
                type="button"
                disabled={!persistenceEnabled || autoSyncingAll || migrating || syncingDatabase || wipingDb}
                onClick={() => void handleAutoFullSync()}
                className="w-full inline-flex items-center justify-center gap-2.5 border border-black bg-black text-white py-4 px-6 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 ${autoSyncingAll ? 'animate-spin' : ''}`}
                  strokeWidth={1.5}
                />
                <span>
                  {autoSyncingAll
                    ? autoSyncStepLabel || 'A SINCRONIZAR TURSO, CLOUDINARY E FRONTEND...'
                    : `SINCRONIZAÇÃO AUTOMÁTICA COMPLETA (${tursoCloud ? 'TURSO + ' : ''}CLOUDINARY + VISITANTE)`}
                </span>
              </button>
            </div>

            {/* AUDITORIA REAL DO FRONTEND VISITANTE */}
            <div className="border border-black/25 p-6 sm:p-8 bg-white space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    VERIFICAÇÃO DO VISITANTE · LEITURA REAL DE /API/PORTFOLIO
                  </span>
                  <h3 className="mt-1 text-[22px] font-normal tracking-[-0.015em]">
                    O que o Site Público está a Puxar Agora
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#404040]">
                    Dados exatos entregues pelo servidor aos visitantes após limpeza de conteúdo demonstrativo.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border ${
                      liveDataMeta.source === 'turso'
                        ? 'bg-black text-white border-black'
                        : liveDataMeta.dbConnected
                          ? 'bg-[#fafafa] text-black border-black/30'
                          : 'bg-red-50 text-red-900 border-red-400'
                    }`}
                  >
                    FONTE: {liveDataMeta.source.toUpperCase()}
                  </span>
                  <span
                    className={`px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border ${
                      liveStaticCodePurged
                        ? 'bg-black text-white border-black'
                        : 'bg-amber-50 text-amber-950 border-amber-500'
                    }`}
                  >
                    {liveStaticCodePurged ? '100% BANCO DE DADOS' : 'SEED INICIAL'}
                  </span>
                </div>
              </div>

              {portfolioError && (
                <div className="border border-red-400 bg-red-50 px-4 py-3 font-mono text-[11px] tracking-[0.06em] uppercase text-red-900">
                  ERRO NO FRONTEND PÚBLICO: {portfolioError}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
                <div className="border border-black/15 bg-[#fafafa] p-3.5">
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    HERO SLIDES
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {liveHeroImages.length}
                  </span>
                  <span className="block font-mono text-[9px] text-[#595959] truncate">
                    {liveHeroImages[0]?.startsWith('https://res.cloudinary.com/')
                      ? 'Cloudinary CDN'
                      : liveHeroImages[0]
                        ? 'Path local / URL'
                        : 'Vazio'}
                  </span>
                </div>

                <div className="border border-black/15 bg-[#fafafa] p-3.5">
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    PRÁTICA / ATELIER
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {liveSiteContent.practiceDisciplines.length} disc.
                  </span>
                  <span className="block font-mono text-[9px] text-[#595959] truncate">
                    {livePracticeImage?.startsWith('https://res.cloudinary.com/')
                      ? 'Foto Cloudinary'
                      : livePracticeImage
                        ? 'Foto ativa'
                        : 'Sem foto'}
                  </span>
                </div>

                <div className="border border-black/15 bg-[#fafafa] p-3.5">
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    CATEGORIAS
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {categories.length}
                  </span>
                  <span className="block font-mono text-[9px] text-[#595959]">
                    Portfolio Index
                  </span>
                </div>

                <div className="border border-black/15 bg-[#fafafa] p-3.5">
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    OBRAS PUBLICADAS
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {projects.length}
                  </span>
                  <span className="block font-mono text-[9px] text-[#595959]">
                    Com galerias &amp; EN/PT/DE
                  </span>
                </div>

                <div className="border border-black/15 bg-[#fafafa] p-3.5">
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    EXPOSIÇÕES / JORNAL
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {journalEntries.length}
                  </span>
                  <span className="block font-mono text-[9px] text-[#595959]">
                    Arquivo editorial
                  </span>
                </div>

                <div className="border border-black/15 bg-[#fafafa] p-3.5">
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    BIOGRAFIA &amp; CONTACTO
                  </span>
                  <span className="mt-1 block font-mono text-[15px] text-black truncate">
                    {liveSiteContent.heroWordmark?.trim() ? 'COMPLETO' : 'VAZIO'}
                  </span>
                  <span className="block font-mono text-[9px] text-[#595959] truncate">
                    {liveSiteContent.contactEmail || 'Sem email'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/10">
                <span className="font-mono text-[10px] tracking-[0.08em] uppercase text-[#595959]">
                  {liveDataMeta.fetchedAt
                    ? `ÚLTIMA PUXADA DO SERVIDOR: ${new Date(liveDataMeta.fetchedAt).toLocaleTimeString()}`
                    : 'AGUARDA LEITURA DO SERVIDOR'}
                </span>
                <button
                  type="button"
                  disabled={portfolioLoading}
                  onClick={() => void refreshPortfolio()}
                  className="inline-flex items-center gap-2 border border-black px-4 py-2 font-mono text-[10px] tracking-[0.12em] uppercase text-black hover:bg-black hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${portfolioLoading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
                  <span>TESTAR PUXADA DO VISITANTE AGORA</span>
                </button>
              </div>
            </div>

            {/* PASSO 01: VERIFICAÇÃO INICIAL DE TABELAS E STORAGE */}
            <div className="border border-black p-6 sm:p-8 bg-white space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    PASSO 01 · INSPEÇÃO REAL DO BANCO ({tursoCloud ? 'TURSO CLOUD' : 'LOCAL SQLITE'}) E CLOUDINARY
                  </span>
                  <h3 className="mt-1 text-[24px] font-normal tracking-[-0.015em]">
                    1. Verificar Tabelas e Storage
                  </h3>
                  <p className="mt-2 max-w-[70ch] text-[14px] leading-[1.6] text-[#404040]">
                    Inspeção em tempo real das tabelas do banco de dados e da sincronização com o
                    Cloudinary Storage sem alterar nem recriar registos automaticamente.
                  </p>
                </div>

                {verifyReport ? (
                  <span
                    className={`px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase border shrink-0 ${
                      verifyReport.status === 'SYNCHRONIZED'
                        ? 'bg-black text-white border-black'
                        : verifyReport.status === 'PARTIAL_MEDIA'
                          ? 'bg-amber-50 text-amber-950 border-amber-600'
                          : 'bg-red-50 text-red-900 border-red-400'
                    }`}
                  >
                    {verifyReport.status === 'SYNCHRONIZED'
                      ? 'SINCRONIZADO'
                      : verifyReport.status === 'PARTIAL_MEDIA'
                        ? 'IMAGENS POR MIGRAR'
                        : 'VAZIO / SEM TABELAS'}
                  </span>
                ) : (
                  <span className="px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase border border-black/25 bg-[#fafafa] text-[#595959] shrink-0">
                    AGUARDA VERIFICAÇÃO
                  </span>
                )}
              </div>

              {verifyReport && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {verifyReport.tables.map((tbl) => (
                      <div
                        key={tbl.name}
                        className={`border p-3.5 ${
                          tbl.exists
                            ? 'border-black/25 bg-[#fafafa]'
                            : 'border-red-300 bg-red-50/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] tracking-[0.08em] uppercase text-[#404040] truncate">
                            {tbl.name}
                          </span>
                          <span
                            className={`font-mono text-[9px] tracking-[0.1em] uppercase px-1.5 py-0.5 border ${
                              tbl.exists
                                ? 'border-black bg-black text-white'
                                : 'border-red-400 text-red-800 bg-white'
                            }`}
                          >
                            {tbl.exists ? 'ATIVA' : 'ELIMINADA'}
                          </span>
                        </div>
                        <span className="mt-2 block font-mono text-[20px] tabular-nums text-black">
                          {tbl.rowCount}
                        </span>
                        <span className="block font-mono text-[9px] tracking-[0.1em] uppercase text-[#666666]">
                          registo(s)
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3.5 border-y border-black/15">
                    <div>
                      <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                        HERO / PRÁTICA
                      </span>
                      <span className="mt-1 block font-mono text-[15px] tabular-nums text-black">
                        {verifyReport.summary.heroSlides} slides ·{' '}
                        {verifyReport.summary.hasPracticeImage ? 'OK' : 'Vazio'}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                        TEXTOS EN / PT / DE
                      </span>
                      <span className="mt-1 block font-mono text-[15px] text-black">
                        {verifyReport.summary.hasSiteContent ? 'GRAVADOS' : 'VAZIO'}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                        CATEG. / OBRAS / JORNAL
                      </span>
                      <span className="mt-1 block font-mono text-[15px] tabular-nums text-black">
                        {verifyReport.summary.categories} / {verifyReport.summary.projects} /{' '}
                        {verifyReport.summary.journal}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                        CLOUDINARY STORAGE
                      </span>
                      <span className="mt-1 block font-mono text-[15px] tabular-nums text-black">
                        {verifyReport.cloudinaryConfigured
                          ? `${verifyReport.sync.cloudinaryImages}/${verifyReport.sync.totalImages} (${verifyReport.sync.syncedPercent}%)`
                          : 'LOCAL / PATHS'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={verifyingDb || wipingDb || autoSyncingAll}
                onClick={() => void handleVerifyDatabase()}
                className="w-full inline-flex items-center justify-center gap-2.5 border border-black bg-white text-black py-4 px-6 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 ${verifyingDb ? 'animate-spin' : ''}`}
                  strokeWidth={1.5}
                />
                <span>
                  {verifyingDb
                    ? 'A VERIFICAR TABELAS E STORAGE...'
                    : 'VERIFICAR TABELAS E STORAGE'}
                </span>
              </button>
            </div>

            {/* PASSO 02: INICIALIZAR TABELAS LIMPAS & SINCRONIZAR BANCO */}
            <div className="border border-black p-6 sm:p-8 bg-white space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    PASSO 02 · RESTAURAR &amp; SINCRONIZAR BANCO DE DADOS RELACIONAL
                  </span>
                  <h3 className="mt-1 text-[24px] font-normal tracking-[-0.015em]">
                    2. Inicializar Tabelas &amp; Puxar/Gravar no Banco
                  </h3>
                  <p className="mt-2 max-w-[70ch] text-[14px] leading-[1.6] text-[#404040]">
                    Inicializa tabelas em falta no banco relacional ({tursoCloud ? 'Turso' : 'SQLite'}),
                    restaura o portfólio completo do estúdio quando alguma tabela está vazia e
                    promove todos os registos e traduções EN / PT / DE como dados geridos pelo banco.
                  </p>
                </div>
                <span className="px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border bg-black text-white border-black shrink-0">
                  DB ONLY
                </span>
              </div>

              {lastDbSyncSummary && (
                <p className="font-mono text-[11px] tracking-[0.06em] uppercase text-[#262626] border-l-2 border-black pl-3">
                  {lastDbSyncSummary}
                </p>
              )}

              {!persistenceEnabled ? (
                <div className="border border-red-300 bg-red-50 px-4 py-3.5 font-mono text-[11px] tracking-[0.06em] uppercase text-red-800">
                  DATABASE WRITE DISABLED: Configure local SQLite or Turso credentials to sync.
                </div>
              ) : (
                <button
                  type="button"
                  disabled={syncingDatabase || wipingDb || autoSyncingAll}
                  onClick={() => void handleSyncDatabase()}
                  className="w-full inline-flex items-center justify-center gap-2.5 border border-black bg-black text-white py-4 px-6 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Database className="w-4 h-4" strokeWidth={1.5} />
                  <span>
                    {syncingDatabase
                      ? 'A INICIALIZAR E SINCRONIZAR...'
                      : 'INICIALIZAR TABELAS & SINCRONIZAR BANCO'}
                  </span>
                </button>
              )}
            </div>

            {/* Prerequisites Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-black/20 p-6 bg-white space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    <Database className="w-4 h-4 text-black" strokeWidth={1.5} />
                    <span>TURSO CLOUD DATABASE</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase border ${
                      tursoCloud
                        ? 'bg-black text-white border-black'
                        : 'bg-[#fafafa] text-[#595959] border-black/25'
                    }`}
                  >
                    {tursoCloud ? 'CONNECTED' : 'LOCAL SQLITE'}
                  </span>
                </div>
                <p className="text-[13px] leading-[1.6] text-[#404040]">
                  {tursoCloud
                    ? 'Turso libSQL Cloud connection active. All settings, categories, artworks, journal entries, and enquiries persist remotely.'
                    : 'Currently persisting to local-studio.db. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to sync remotely.'}
                </p>
              </div>

              <div className="border border-black/20 p-6 bg-white space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    <CloudUpload className="w-4 h-4 text-black" strokeWidth={1.5} />
                    <span>CLOUDINARY STORAGE</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase border ${
                      cloudinaryConfigured
                        ? 'bg-black text-white border-black'
                        : 'bg-[#fafafa] text-[#595959] border-black/25'
                    }`}
                  >
                    {cloudinaryConfigured ? 'CONNECTED' : 'URL / LOCAL PATHS'}
                  </span>
                </div>
                <p className="text-[13px] leading-[1.6] text-[#404040]">
                  {cloudinaryConfigured
                    ? 'Cloudinary signed upload and incremental migration pipeline ready. All uploaded photographs are hosted on Cloudinary CDN.'
                    : 'Using direct HTTPS image URLs or studio /assets paths. Configure CLOUDINARY_* variables to enable direct file uploads & migration.'}
                </p>
              </div>
            </div>

            {/* Sync Telemetry & Cloud Migration */}
            <div className="border border-black/20 p-6 sm:p-8 bg-white space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    PASSO 03 · CLOUDINARY MEDIA MIGRATION
                  </span>
                  <h3 className="mt-1 text-[22px] font-normal tracking-[-0.015em]">
                    {syncStats.fullySynchronized
                      ? `100% Synchronized with ${tursoCloud ? 'Turso' : 'Database'} & Cloudinary`
                      : `${syncStats.syncedPercent}% Media Migrated to Cloudinary`}
                  </h3>
                </div>
                <span className="font-mono text-[11px] tracking-[0.12em] uppercase tabular-nums text-black">
                  {syncStats.cloudinaryImages} / {syncStats.totalImages} IMAGES IN CLOUDINARY
                </span>
              </div>

              <div className="w-full h-2 bg-black/10 overflow-hidden">
                <div
                  className="h-full bg-black transition-all duration-300"
                  style={{ width: `${syncStats.syncedPercent}%` }}
                />
              </div>

              {migrationProgress && (
                <div className="border border-black/20 bg-[#fafafa] px-4 py-3 font-mono text-[11px] tracking-[0.08em] uppercase text-black flex items-center justify-between gap-3">
                  <span>{migrationProgress.currentLabel}</span>
                  {migrationProgress.total > 0 && (
                    <span className="tabular-nums">
                      {migrationProgress.completed} / {migrationProgress.total}
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-black/10">
                <div>
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    REMAINING NON-CDN
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {syncStats.remainingLocalAssets}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    SITE IMAGES
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {adminStorage.counts.siteImages}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    CATEGORIES / WORKS
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {categories.length} / {projects.length}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[9px] tracking-[0.12em] uppercase text-[#666666]">
                    JOURNAL ENTRIES
                  </span>
                  <span className="mt-1 block font-mono text-[18px] tabular-nums text-black">
                    {journalEntries.length}
                  </span>
                </div>
              </div>

              {!persistenceEnabled || !cloudinaryConfigured ? (
                <div className="border border-black/20 bg-[#fafafa] px-4 py-3.5 font-mono text-[11px] tracking-[0.06em] uppercase text-[#404040]">
                  CLOUDINARY MIGRATION UNAVAILABLE: Requires database persistence ({tursoCloud ? 'Turso OK' : 'Local SQLite / Turso'}) and CLOUDINARY environment variables.
                </div>
              ) : syncStats.fullySynchronized ? (
                <div className="border border-black bg-black text-white px-4 py-3.5 font-mono text-[11px] tracking-[0.08em] uppercase flex items-center gap-2.5">
                  <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                  <span>
                    100% SYNCHRONIZED — ALL ASSETS ARE ON CLOUDINARY AND ALL TABLES ARE UP TO DATE IN {tursoCloud ? 'TURSO CLOUD' : 'THE DATABASE'}.
                  </span>
                </div>
              ) : null}

              {lastMigrationSummary && (
                <p className="font-mono text-[11px] tracking-[0.06em] uppercase text-[#262626] border-l-2 border-black pl-3">
                  {lastMigrationSummary}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  disabled={!canMigrate || autoSyncingAll}
                  onClick={() => void handleMigrateToCloud()}
                  className="w-full inline-flex items-center justify-center gap-2.5 border border-black bg-black text-white py-4 px-6 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black/85 transition-colors cursor-pointer disabled:bg-black/15 disabled:border-black/20 disabled:text-black/45 disabled:cursor-not-allowed"
                >
                  <CloudUpload className="w-4 h-4" strokeWidth={1.5} />
                  <span>
                    {migrating
                      ? migrationProgress?.currentLabel ||
                        'MIGRATING IMAGES TO CLOUDINARY & SAVING TO DB...'
                      : syncStats.fullySynchronized
                        ? `VERIFY & RE-SYNC ALL MEDIA TO ${tursoCloud ? 'TURSO & ' : ''}CLOUDINARY`
                        : `MIGRATE ALL NON-CDN IMAGES TO ${tursoCloud ? 'TURSO & ' : ''}CLOUDINARY`}
                  </span>
                </button>
              </div>
            </div>

            {/* PASSO 04: LIMPEZA DE DADOS DEMOSTRATIVOS (SEGURA) */}
            <div className="border border-black/30 p-6 sm:p-8 bg-white space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    PASSO 04 · LIMPEZA SEGURA DE SEEDS DEMOSTRATIVOS
                  </span>
                  <h3 className="mt-1 text-[22px] font-normal tracking-[-0.015em] text-black">
                    4. Limpar Dados Demonstrativos (Manter Banco &amp; Cloudinary)
                  </h3>
                  <p className="mt-2 max-w-[70ch] text-[14px] leading-[1.6] text-[#404040]">
                    Remove apenas registos demonstrativos não migrados para o Cloudinary, preservando
                    integralmente os textos institucionais, categorias, obras e imagens já gravadas no{' '}
                    {tursoCloud ? 'Turso' : 'banco'} e no Cloudinary.
                  </p>
                </div>
                <span className="px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border border-black/30 bg-[#fafafa] text-black shrink-0">
                  PRESERVA CLOUDINARY &amp; DB
                </span>
              </div>

              {lastPurgeSummary && (
                <p className="font-mono text-[11px] tracking-[0.06em] uppercase text-[#262626] border-l-2 border-black pl-3">
                  {lastPurgeSummary}
                </p>
              )}

              <button
                type="button"
                disabled={!persistenceEnabled || purgingStatic || wipingDb || autoSyncingAll}
                onClick={() => void handlePurgeStaticContent()}
                className="w-full inline-flex items-center justify-center gap-2.5 border border-black bg-white text-black py-4 px-6 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                <span>
                  {purgingStatic
                    ? 'A LIMPAR DADOS DEMOSTRATIVOS...'
                    : 'LIMPAR DADOS DEMOSTRATIVOS (MANTER BANCO & CLOUDINARY)'}
                </span>
              </button>
            </div>

            {/* ZONA DESTRUTIVA: ELIMINAR TODO O CONTEÚDO E TABELAS DO BANCO DE DADOS */}
            <div className="border border-red-400 p-6 sm:p-8 bg-white space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-red-700">
                    ZONA DESTRUTIVA · RESET INTEGRAL DO BANCO DE DADOS
                  </span>
                  <h3 className="mt-1 text-[22px] font-normal tracking-[-0.015em] text-black">
                    5. Eliminar Todo o Conteúdo e Tabelas (DROP TABLE)
                  </h3>
                  <p className="mt-2 max-w-[70ch] text-[14px] leading-[1.6] text-[#404040]">
                    Apaga todos os registos e executa <span className="font-mono text-[12px]">DROP TABLE</span>{' '}
                    nas tabelas de conteúdo para testar ou reiniciar o banco do zero. Use o botão de
                    Sincronização Automática acima depois para repovoar.
                  </p>
                </div>
                <span className="px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase border border-red-400 text-red-800 bg-red-50 shrink-0">
                  WIPE TOTAL
                </span>
              </div>

              {!persistenceEnabled ? (
                <div className="border border-red-300 bg-red-50 px-4 py-3.5 font-mono text-[11px] tracking-[0.06em] uppercase text-red-800">
                  ESCRITA NO BANCO DESATIVADA: Configure Local SQLite ou Turso.
                </div>
              ) : confirmWipeOpen ? (
                <div className="border border-red-500 bg-red-50 p-4 space-y-4">
                  <p className="font-mono text-[11px] tracking-[0.08em] uppercase text-red-900">
                    CONFIRMAÇÃO NECESSÁRIA: Tem a certeza de que pretende eliminar todo o conteúdo e apagar todas as tabelas do banco de dados?
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={wipingDb}
                      onClick={() => void handleWipeDatabase()}
                      className="inline-flex items-center justify-center gap-2 border border-red-700 bg-red-700 text-white py-3 px-5 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-red-800 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      <span>
                        {wipingDb
                          ? 'A ELIMINAR CONTEÚDO E TABELAS...'
                          : 'CONFIRMAR ELIMINAÇÃO TOTAL'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={wipingDb}
                      onClick={() => setConfirmWipeOpen(false)}
                      className="inline-flex items-center justify-center gap-2 border border-black/30 bg-white text-black py-3 px-5 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-black hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                      <span>CANCELAR</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={wipingDb || autoSyncingAll}
                  onClick={() => setConfirmWipeOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-2.5 border border-red-600 bg-white text-red-700 py-4 px-6 font-mono text-[11px] tracking-[0.14em] uppercase hover:bg-red-700 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  <span>ELIMINAR CONTEÚDO E TABELAS DO BANCO</span>
                </button>
              )}
            </div>
          </section>
        )}
        </main>
      </div>
    </div>
  );
}
