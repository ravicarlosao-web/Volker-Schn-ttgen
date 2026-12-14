import { useEffect } from 'react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import type {
  JournalEntry,
  PortfolioCategoryId,
  ProjectItem,
} from '../data/formtectureData';
import { pickLocalizedText, resolveBiographyContent } from '../data/siteContent';
import { type Language, useLanguage } from '../i18n/LanguageContext';
import { getLocalizedProject } from '../i18n/projectTranslations';
import {
  getLocalizedCategory,
  getLocalizedJournalEntry,
} from '../i18n/translations';
import { ADMIN_ROUTE_PATH } from '../utils/adminRoute';

interface SeoHeadProps {
  isAdminRoute: boolean;
  catalogueCategory: PortfolioCategoryId | null;
  selectedProject: ProjectItem | null;
  selectedEntry: JournalEntry | null;
}

const OG_LOCALE_BY_LANGUAGE: Record<Language, string> = {
  en: 'en_US',
  pt: 'pt_PT',
  de: 'de_DE',
};

function upsertMeta(
  attr: 'name' | 'property',
  key: string,
  content: string,
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  if (typeof document === 'undefined') return;
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function truncateDesc(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function toAbsoluteUrl(origin: string, assetPath: string): string {
  let trimmed = assetPath.trim();
  if (!trimmed) return '';
  if (/^http:\/\/res\.cloudinary\.com\//i.test(trimmed)) {
    trimmed = `https://${trimmed.slice(7)}`;
  }
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) {
    return `${origin}${trimmed}`;
  }
  return '';
}

export function SeoHead({
  isAdminRoute,
  catalogueCategory,
  selectedProject,
  selectedEntry,
}: SeoHeadProps) {
  const { language } = useLanguage();
  const { heroImage, categories, projects, siteContent, staticCodePurged } =
    usePortfolioData();

  useEffect(() => {
    const origin = window.location.origin;
    const ogLocale = OG_LOCALE_BY_LANGUAGE[language];
    const artistName = siteContent.heroWordmark.trim() || 'Portfolio';
    const roleLabel = pickLocalizedText(siteContent.heroRole, language);
    const bioContent = resolveBiographyContent(siteContent);
    const bioStatement = pickLocalizedText(bioContent.biographyStatement, language);
    const bioSubtitle = pickLocalizedText(bioContent.biographySubtitle, language);
    const practiceSubtitle = pickLocalizedText(siteContent.practiceSubtitle, language);
    const studioLocation = siteContent.contactStudioLocation.trim();
    const contactEmail = siteContent.contactEmail.trim();
    const studioName = siteContent.contactStudioName.trim();

    const defaultHomeTitle = roleLabel
      ? `${artistName} — ${roleLabel}`
      : artistName;
    const defaultHomeDesc = truncateDesc(
      bioStatement || practiceSubtitle || bioSubtitle || `${artistName} portfolio`,
    );

    let pageTitle = defaultHomeTitle;
    let pageDescription = defaultHomeDesc;
    let ogType = 'profile';
    let ogImage = toAbsoluteUrl(origin, heroImage);
    let canonical = `${origin}/`;
    let robots =
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    const locProject = selectedProject
      ? getLocalizedProject(selectedProject, language, staticCodePurged)
      : null;
    const locEntry = selectedEntry
      ? getLocalizedJournalEntry(selectedEntry, language, staticCodePurged)
      : null;
    const activeCatObj =
      catalogueCategory && catalogueCategory !== 'ALL'
        ? categories.find((c) => c.id === catalogueCategory)
        : null;
    const locCat = activeCatObj
      ? getLocalizedCategory(activeCatObj, language, staticCodePurged)
      : null;

    const extraGraph: Array<Record<string, unknown>> = [];

    if (isAdminRoute) {
      pageTitle = `Studio Console — ${artistName}`;
      pageDescription = 'Private studio console.';
      robots = 'noindex, nofollow, noarchive';
      canonical = `${origin}${ADMIN_ROUTE_PATH}`;
    } else if (locProject) {
      pageTitle = `${locProject.title}${locProject.year ? ` (${locProject.year})` : ''} — ${artistName}`;
      pageDescription = truncateDesc(
        [locProject.medium, locProject.location, locProject.lead].filter(Boolean).join(' · '),
      );
      ogType = 'article';
      ogImage = toAbsoluteUrl(origin, locProject.image);
      canonical = `${origin}/?work=${encodeURIComponent(locProject.id)}`;
      extraGraph.push(
        {
          '@type': 'VisualArtwork',
          name: locProject.title,
          artform: locProject.typology,
          artMedium: locProject.medium,
          dateCreated: locProject.year,
          description: locProject.lead,
          ...(ogImage ? { image: ogImage } : {}),
          url: canonical,
          inLanguage: language,
          creator: { '@id': `${origin}/#artist` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: artistName, item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Portfolio', item: `${origin}/?portfolio=all` },
            { '@type': 'ListItem', position: 3, name: locProject.title, item: canonical },
          ],
        },
      );
    } else if (locEntry) {
      pageTitle = `${locEntry.title} — ${artistName}`;
      pageDescription = truncateDesc(locEntry.subtitle);
      ogType = 'article';
      ogImage = toAbsoluteUrl(origin, locEntry.image);
      canonical = `${origin}/?journal=${encodeURIComponent(locEntry.id)}`;
      extraGraph.push(
        locEntry.category === 'EXHIBITION'
          ? {
              '@type': 'ExhibitionEvent',
              name: locEntry.title,
              description: locEntry.subtitle,
              ...(ogImage ? { image: ogImage } : {}),
              url: canonical,
              inLanguage: language,
              performer: { '@id': `${origin}/#artist` },
            }
          : {
              '@type': 'Article',
              headline: locEntry.title,
              description: locEntry.subtitle,
              ...(ogImage ? { image: ogImage } : {}),
              url: canonical,
              inLanguage: language,
              about: { '@id': `${origin}/#artist` },
            },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: artistName, item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: locEntry.title, item: canonical },
          ],
        },
      );
    } else if (catalogueCategory !== null) {
      if (locCat) {
        pageTitle = `${locCat.title} — ${artistName}`;
        pageDescription = truncateDesc(
          [locCat.categoryLine, locCat.metaLine].filter(Boolean).join('. '),
        );
        ogImage = toAbsoluteUrl(origin, locCat.image);
        canonical = `${origin}/?category=${encodeURIComponent(locCat.id)}`;
      } else {
        pageTitle = `Works Catalogue — ${artistName}`;
        pageDescription = truncateDesc(
          `Archive of ${projects.length} works — ${artistName}.`,
        );
        canonical = `${origin}/?portfolio=all`;
      }
      extraGraph.push({
        '@type': 'CollectionPage',
        name: pageTitle,
        description: pageDescription,
        url: canonical,
        inLanguage: language,
      });
    } else {
      extraGraph.push({
        '@type': 'ProfilePage',
        name: defaultHomeTitle,
        url: `${origin}/`,
        inLanguage: language,
        mainEntity: { '@id': `${origin}/#artist` },
      });
    }

    document.title = pageTitle;
    upsertMeta('name', 'description', pageDescription);
    upsertMeta('name', 'robots', robots);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', pageDescription);
    if (ogImage) {
      upsertMeta('property', 'og:image', ogImage);
    }
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:locale', ogLocale);
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', pageDescription);
    if (ogImage) {
      upsertMeta('name', 'twitter:image', ogImage);
    }

    upsertLink('canonical', canonical);
    if (!isAdminRoute) {
      upsertLink('alternate', `${origin}/`, 'en');
      upsertLink('alternate', `${origin}/?lang=pt`, 'pt');
      upsertLink('alternate', `${origin}/?lang=de`, 'de');
      upsertLink('alternate', `${origin}/`, 'x-default');
    }

    const disciplineNames = siteContent.practiceDisciplines
      .map((d) => pickLocalizedText(d.title, language))
      .filter(Boolean);

    const schemaGraph = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Person',
          '@id': `${origin}/#artist`,
          name: artistName,
          ...(roleLabel ? { jobTitle: roleLabel } : {}),
          ...(studioLocation
            ? { homeLocation: { '@type': 'Place', name: studioLocation } }
            : {}),
          ...(contactEmail ? { email: `mailto:${contactEmail}` } : {}),
          url: `${origin}/`,
          ...(disciplineNames.length > 0 ? { knowsAbout: disciplineNames } : {}),
        },
        ...(studioName || studioLocation
          ? [
              {
                '@type': 'Place',
                '@id': `${origin}/#studio`,
                name: studioName || artistName,
                ...(studioLocation ? { address: studioLocation } : {}),
              },
            ]
          : []),
        ...extraGraph,
      ],
    };

    let script = document.getElementById('vs-structured-data') as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = 'vs-structured-data';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schemaGraph);
  }, [
    language,
    isAdminRoute,
    catalogueCategory,
    selectedProject,
    selectedEntry,
    heroImage,
    categories,
    projects,
    siteContent,
    staticCodePurged,
  ]);

  return null;
}
