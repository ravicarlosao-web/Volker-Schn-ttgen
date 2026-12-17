import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import { pickLocalizedText } from '../data/siteContent';
import { useLanguage } from '../i18n/LanguageContext';
import { ArchitecturalImage } from './ArchitecturalImage';

interface HeroSectionProps {
  hideWordmark?: boolean;
}

const SLIDE_INTERVAL_MS = 5500;
const FADE_DURATION_S = 1.6;

export function HeroSection({ hideWordmark = false }: HeroSectionProps) {
  const { language } = useLanguage();
  const {
    heroImage,
    heroImages,
    siteContent,
    categories,
    projects,
    journalEntries,
    loading,
    loadedOnce,
    error,
    dataMeta,
    refreshPortfolio,
  } = usePortfolioData();
  const { scrollY } = useScroll();

  const slides = useMemo(() => {
    const valid = heroImages.filter((u) => Boolean(u && u.trim()));
    if (valid.length > 0) return valid;
    return heroImage && heroImage.trim() ? [heroImage.trim()] : [];
  }, [heroImages, heroImage]);

  const roleText = pickLocalizedText(siteContent.heroRole, language);
  const originText = pickLocalizedText(siteContent.heroOrigin, language);
  const wordmarkText = siteContent.heroWordmark.trim();

  const [slideState, setSlideState] = useState<{ active: number; prev: number }>({
    active: 0,
    prev: 0,
  });

  useEffect(() => {
    setSlideState({ active: 0, prev: 0 });
  }, [slides]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setSlideState((curr) => {
        const next = (curr.active + 1) % slides.length;
        return { active: next, prev: curr.active };
      });
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [slides.length]);

  const photoScale = useTransform(scrollY, [0, 750], [1, 1.05]);
  const headerY = useTransform(scrollY, [0, 700], [0, -24]);
  const headerOpacity = useTransform(scrollY, [0, 650], [1, 0.3]);
  const shadeOpacity = useTransform(scrollY, [0, 700], [0, 0.4]);

  const hasHeroVisual = slides.length > 0 || Boolean(wordmarkText);
  const showEmptyOrErrorPanel = !hasHeroVisual;

  const emptyStateCopy = useMemo(() => {
    if (error) {
      return {
        eyebrow:
          language === 'pt'
            ? 'ERRO DE CONEXÃO COM A BASE DE DADOS'
            : language === 'de'
              ? 'DATENBANK-VERBINDUNGSFEHLER'
              : 'DATABASE CONNECTION ERROR',
        title:
          language === 'pt'
            ? 'Não foi possível carregar os dados do Turso.'
            : language === 'de'
              ? 'Daten konnten nicht aus der Turso-Datenbank geladen werden.'
              : 'Unable to load archive records from Turso.',
        description: error,
        cta:
          language === 'pt'
            ? 'TENTAR NOVAMENTE'
            : language === 'de'
              ? 'ERNEUT VERSUCHEN'
              : 'RETRY CONNECTION',
      };
    }

    if (!loadedOnce || loading) {
      return {
        eyebrow:
          language === 'pt'
            ? 'ARQUIVO EM SINCRONIZAÇÃO'
            : language === 'de'
              ? 'ARCHIV WIRD GELADEN'
              : 'LOADING STUDIO ARCHIVE',
        title:
          language === 'pt'
            ? 'A conectar à base de dados Turso...'
            : language === 'de'
              ? 'Verbindung zur Turso-Datenbank wird hergestellt...'
              : 'Connecting to Turso database...',
        description: '',
        cta: '',
      };
    }

    if (dataMeta.tablesPresent === 0) {
      return {
        eyebrow:
          language === 'pt'
            ? 'TURSO CONECTADO · 0 TABELAS ENCONTRADAS'
            : language === 'de'
              ? 'TURSO VERBUNDEN · 0 TABELLEN GEFUNDEN'
              : 'TURSO CONNECTED · 0 TABLES FOUND',
        title:
          language === 'pt'
            ? 'A base de dados ligada está vazia.'
            : language === 'de'
              ? 'Die verbundene Datenbank ist derzeit leer.'
              : 'Connected database contains no portfolio tables yet.',
        description:
          language === 'pt'
            ? 'O servidor ligou ao Turso, mas não existem tabelas nem registos nesta instância. Confirme se TURSO_DATABASE_URL na Vercel aponta para o banco correto ou publique conteúdos pelo painel Admin.'
            : language === 'de'
              ? 'Der Server ist mit Turso verbunden, jedoch wurden in dieser Instanz keine Tabellen gefunden. Prüfen Sie TURSO_DATABASE_URL in Vercel oder veröffentlichen Sie Inhalte im Admin-Bereich.'
              : 'The server connected to Turso, but 0 portfolio tables exist in this database instance. Verify TURSO_DATABASE_URL in Vercel or publish content via the Studio Admin console.',
        cta:
          language === 'pt'
            ? 'VERIFICAR NOVAMENTE'
            : language === 'de'
              ? 'ERNEUT PRÜFEN'
              : 'RELOAD ARCHIVE',
      };
    }

    return {
      eyebrow:
        language === 'pt'
          ? 'TURSO CONECTADO · SEM CONTEÚDO HERO'
          : language === 'de'
            ? 'TURSO VERBUNDEN · KEINE HERO-INHALTE'
            : 'TURSO CONNECTED · AWAITING HERO MEDIA',
      title:
        language === 'pt'
          ? 'Nenhum slide ou título publicado na secção Hero.'
          : language === 'de'
            ? 'Noch keine Hero-Bilder oder Titel veröffentlicht.'
            : 'No Hero slides or studio title published yet.',
      description:
        language === 'pt'
          ? 'Adicione imagens do Cloudinary e textos institucionais no painel Admin para preencher a abertura do site.'
          : language === 'de'
            ? 'Fügen Sie Cloudinary-Bilder und Texte im Admin-Bereich hinzu, um die Startansicht zu füllen.'
            : 'Add Cloudinary hero images and studio texts in the Admin console to populate the opening stage.',
      cta:
        language === 'pt'
          ? 'ATUALIZAR'
          : language === 'de'
            ? 'AKTUALISIEREN'
            : 'REFRESH',
    };
  }, [error, loadedOnce, loading, dataMeta.tablesPresent, language]);

  return (
    <section
      aria-label={wordmarkText ? `Hero — ${wordmarkText}` : 'Portfolio Hero'}
      className="sticky top-0 z-0 h-[100svh] w-full bg-black text-white pt-6 md:pt-8 pb-20 lg:pb-28 px-4 sm:px-8 lg:px-12 overflow-hidden"
    >
      {/* Full-Bleed Hero Photograph Crossfade Slideshow */}
      <motion.div
        style={{ scale: photoScale }}
        className="absolute inset-0 z-0 origin-center will-change-transform bg-black"
      >
        {slides.map((src, idx) => {
          const isActive = idx === slideState.active;
          const isPrev = idx === slideState.prev && idx !== slideState.active;
          return (
            <motion.div
              key={`${src}-${idx}`}
              initial={false}
              animate={{
                opacity: isActive || isPrev ? 1 : 0,
              }}
              transition={{
                duration: isActive ? FADE_DURATION_S : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                zIndex: isActive ? 2 : isPrev ? 1 : 0,
              }}
              aria-hidden={!isActive}
              className="absolute inset-0 will-change-[opacity]"
            >
              <ArchitecturalImage
                src={src}
                alt={`${wordmarkText || 'Portfolio'} — study ${idx + 1}`}
                fallbackTitle={wordmarkText || 'STUDIO'}
                className="w-full h-full object-cover object-center"
              />
            </motion.div>
          );
        })}
        {/* Subtle Editorial Top Scrim for Eyebrow & Hollow Typography Contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[3] bg-gradient-to-b from-black/45 via-black/15 to-black/25 pointer-events-none"
        />
      </motion.div>

      {/* Progressive Depth Shade as Next Section Rises Up Over Hero */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: shadeOpacity }}
        className="pointer-events-none absolute inset-0 z-[5] bg-black"
      />

      <motion.div
        style={{ y: headerY, opacity: headerOpacity }}
        className="relative z-10 max-w-[1320px] mx-auto h-full flex flex-col justify-between will-change-transform"
      >
        <div>
          {/* Top Eyebrow Bar (indented on mobile to clear floating 3-bar menu button) */}
          {(roleText || originText) && (
            <div className="pl-14 md:pl-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pb-6 sm:pb-8 lg:pb-10">
              <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] uppercase text-white">
                {roleText}
              </span>
              <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] uppercase text-white/80">
                {originText}
              </span>
            </div>
          )}

          {/* Full-Width Display Wordmark (Hollow / Outline Only) */}
          {wordmarkText && (
            <h1
              data-hero-wordmark
              className={`inline-block w-fit max-w-full font-medium uppercase tracking-[-0.04em] leading-[0.88] text-[clamp(1.35rem,5.2vw,5.25rem)] whitespace-nowrap select-none text-transparent [-webkit-text-fill-color:transparent] [-webkit-text-stroke:1.35px_rgba(255,255,255,0.88)] sm:[-webkit-text-stroke:1.5px_rgba(255,255,255,0.88)] [filter:drop-shadow(0_2px_12px_rgba(0,0,0,0.35))] ${
                hideWordmark ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {wordmarkText}
            </h1>
          )}
        </div>

        {/* Observable Diagnostic State when Hero has no image/wordmark or DB failed */}
        {showEmptyOrErrorPanel && (
          <div
            role={error ? 'alert' : 'status'}
            className="my-auto max-w-[680px] border border-white/25 bg-black/85 p-5 sm:p-8 space-y-4"
          >
            <span className="block font-mono text-[10px] tracking-[0.16em] uppercase text-[#A3A3A3]">
              {emptyStateCopy.eyebrow}
            </span>
            <h1 className="text-[20px] sm:text-[28px] leading-[1.18] font-normal tracking-[-0.02em] text-white">
              {emptyStateCopy.title}
            </h1>
            {emptyStateCopy.description && (
              <p className="text-[13px] sm:text-[14px] leading-[1.6] text-white/75">
                {emptyStateCopy.description}
              </p>
            )}
            {loadedOnce && (
              <div className="pt-2 flex flex-wrap gap-x-4 gap-y-2 border-t border-white/15 font-mono text-[10px] tracking-[0.12em] uppercase text-[#A3A3A3]">
                <span>SOURCE: {dataMeta.source.toUpperCase()}</span>
                <span>TABLES: {dataMeta.tablesPresent}/5</span>
                {dataMeta.tursoMeta?.hostFingerprint && (
                  <span>DB ID: {dataMeta.tursoMeta.hostFingerprint}</span>
                )}
                {dataMeta.tursoMeta?.scheme && (
                  <span>SCHEME: {dataMeta.tursoMeta.scheme.toUpperCase()}</span>
                )}
                <span>CATEGORIES: {categories.length}</span>
                <span>WORKS: {projects.length}</span>
                <span>JOURNAL: {journalEntries.length}</span>
              </div>
            )}
            {emptyStateCopy.cta && (
              <div className="pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void refreshPortfolio()}
                  className="inline-flex items-center gap-2 border border-white/40 px-4 py-2.5 font-mono text-[10px] tracking-[0.14em] uppercase text-white hover:bg-white hover:text-black transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span>{emptyStateCopy.cta}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </section>
  );
}
