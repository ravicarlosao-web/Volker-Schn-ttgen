import { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight } from 'lucide-react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import { type ProjectItem } from '../data/formtectureData';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedProject } from '../i18n/projectTranslations';
import { UI_TRANSLATIONS } from '../i18n/translations';
import { ArchitecturalImage } from './ArchitecturalImage';
import { ArtworkGalleryStage } from './ArtworkGalleryStage';
import { RevealBlock, RevealLine } from './RevealText';

interface ProjectDetailPageProps {
  project: ProjectItem;
  onSelectProject: (project: ProjectItem) => void;
  onOpenAllProjects: () => void;
}

export function ProjectDetailPage({
  project,
  onSelectProject,
  onOpenAllProjects,
}: ProjectDetailPageProps) {
  const { language } = useLanguage();
  const { projects, staticCodePurged } = usePortfolioData();
  const t = UI_TRANSLATIONS[language].projectDetail;
  const localizedProject = getLocalizedProject(project, language, staticCodePurged);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [is3DGalleryOpen, setIs3DGalleryOpen] = useState(false);

  const hasSeparateDetailImage = Boolean(localizedProject.detailImage?.trim());
  const openingPhoto = hasSeparateDetailImage
    ? localizedProject.detailImage!.trim()
    : localizedProject.image;
  const openingOrientation: 'vertical' | 'horizontal' = hasSeparateDetailImage
    ? localizedProject.detailImageOrientation === 'vertical'
      ? 'vertical'
      : 'horizontal'
    : localizedProject.imageOrientation === 'vertical'
      ? 'vertical'
      : 'horizontal';

  const artworkPhotos = useMemo(() => {
    const ordered = [
      openingPhoto,
      ...(localizedProject.gallery ?? []),
    ]
      .map((src) => src?.trim())
      .filter((src): src is string => Boolean(src));
    return Array.from(new Set(ordered));
  }, [openingPhoto, localizedProject.gallery]);

  useEffect(() => {
    setActivePhotoIndex(0);
    setIs3DGalleryOpen(false);
  }, [project.id]);

  const handleOpen3DAt = (idx?: number) => {
    if (typeof idx === 'number' && idx >= 0) {
      setActivePhotoIndex(idx);
    }
    setIs3DGalleryOpen(true);
  };

  const currentIdx = projects.findIndex((p) => p.id === project.id);
  const nextProject =
    projects.length > 0
      ? projects[(currentIdx >= 0 ? currentIdx + 1 : 0) % projects.length]
      : project;

  return (
    <article className="bg-white text-black pt-6 sm:pt-8 px-4 sm:px-8 lg:px-12">
      <div className="max-w-[1320px] mx-auto">
        {/* Top Floor / Typology Eyebrow Rule */}
        <div className="pl-14 md:pl-0 flex items-center gap-3 sm:gap-5 pb-6 sm:pb-8 lg:pb-10">
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] uppercase text-black tabular-nums whitespace-nowrap">
            {localizedProject.floor}
          </span>
          <div className="h-px flex-1 bg-black/20" />
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] uppercase text-[#666666] whitespace-nowrap">
            {t.typologyValues[localizedProject.typology]}
          </span>
        </div>

        {/* Monumental Work Title */}
        <RevealLine>
          <h1 className="font-normal text-black tracking-[-0.03em] leading-[1.02] text-[clamp(1.85rem,5.5vw,4.75rem)] text-balance">
            {localizedProject.title}
          </h1>
        </RevealLine>

        {/* Offset Lead Description on Right */}
        <div className="mt-6 sm:mt-8 lg:mt-10 pb-8 sm:pb-10 border-b-2 border-black grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-start-7 lg:col-span-6">
            <RevealBlock delay={0.08}>
              <p className="text-[16px] sm:text-[20px] lg:text-[21px] leading-[1.38] font-normal tracking-[-0.015em] text-black">
                {localizedProject.lead}
              </p>
            </RevealBlock>
          </div>
        </div>

        {/* Interactive Artwork Slide Stage (lateral nav + center click opens 3D gallery) */}
        <ArtworkGalleryStage
          title={localizedProject.title}
          floor={localizedProject.floor}
          year={localizedProject.year}
          photos={artworkPhotos}
          orientation={openingOrientation}
          activeIndex={activePhotoIndex}
          onChangeIndex={setActivePhotoIndex}
          is3DOpen={is3DGalleryOpen}
          onOpen3D={handleOpen3DAt}
          onClose3D={() => setIs3DGalleryOpen(false)}
        />

        {/* 5-Column Metadata Strip */}
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-8">
          <div className="border-t border-black/20 pt-3.5">
            <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
              {t.location}
            </span>
            <span className="mt-2.5 block font-mono text-[11px] tracking-[0.1em] uppercase text-black">
              {localizedProject.location}
            </span>
          </div>

          <div className="border-t border-black/20 pt-3.5">
            <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
              {t.year}
            </span>
            <span className="mt-2.5 block font-mono text-[11px] tracking-[0.1em] uppercase text-black tabular-nums">
              {localizedProject.year}
            </span>
          </div>

          <div className="border-t border-black/20 pt-3.5">
            <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
              {t.typology}
            </span>
            <span className="mt-2.5 block font-mono text-[11px] tracking-[0.1em] uppercase text-black">
              {t.typologyValues[localizedProject.typology]}
            </span>
          </div>

          <div className="border-t border-black/20 pt-3.5">
            <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
              {t.medium}
            </span>
            <span className="mt-2.5 block font-mono text-[11px] tracking-[0.1em] uppercase text-black">
              {localizedProject.medium}
            </span>
          </div>

          <div className="border-t border-black/20 pt-3.5 col-span-2 sm:col-span-1">
            <span className="block font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
              {t.context}
            </span>
            <span className="mt-2.5 block font-mono text-[11px] tracking-[0.1em] uppercase text-black">
              {localizedProject.context}
            </span>
          </div>
        </div>

        {/* Section A–A / Approach */}
        {(() => {
          const populatedSteps = localizedProject.steps.filter((s) =>
            Boolean(s.text?.trim()),
          );
          if (populatedSteps.length === 0) return null;
          return (
            <section className="mt-24 lg:mt-28">
              <div className="flex items-center gap-5">
                <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-black whitespace-nowrap">
                  {t.sectionLabel}
                </span>
                <div className="h-px flex-1 bg-black/20" />
                <span className="font-mono text-[11px] tracking-[0.14em] uppercase text-[#666666] whitespace-nowrap">
                  {t.approachLabel}
                </span>
              </div>

              <div className="mt-8 pb-7 border-b-2 border-black flex flex-col md:flex-row md:items-end justify-between gap-4">
                <RevealLine>
                  <h2 className="text-[30px] sm:text-[38px] lg:text-[44px] leading-[1.05] font-normal tracking-[-0.02em] uppercase text-black">
                    {t.approachHeading}
                  </h2>
                </RevealLine>
                <RevealLine delay={0.08}>
                  <p className="text-[13px] leading-[1.45] text-[#595959] max-w-[260px]">
                    {t.approachSubtitle}
                  </p>
                </RevealLine>
              </div>

              {/* Horizontal Structured Rows */}
              <div className="divide-y divide-black/15 border-b border-black/15">
                {populatedSteps.map((step, idx) => (
                  <div
                    key={`${step.label}-${idx}`}
                    className="py-9 lg:py-11 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                  >
                    <div className="md:col-span-5">
                      <RevealLine delay={idx * 0.04}>
                        <h3 className="text-[19px] sm:text-[22px] font-normal tracking-[-0.02em] text-black">
                          {step.label}
                        </h3>
                      </RevealLine>
                    </div>
                    <div className="md:col-span-7">
                      <RevealBlock delay={idx * 0.05 + 0.04}>
                        <p className="text-[17px] sm:text-[20px] lg:text-[22px] leading-[1.36] font-normal tracking-[-0.015em] text-black">
                          {step.text}
                        </p>
                      </RevealBlock>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

        {/* Artwork Documentation Gallery (unlimited photographs) */}
        {(() => {
          const galleryImages = (localizedProject.gallery ?? []).filter(
            (src) => Boolean(src?.trim()) && src.trim() !== openingPhoto.trim(),
          );
          if (galleryImages.length === 0) return null;

          const gridClass =
            galleryImages.length === 1
              ? 'grid-cols-1 max-w-[780px]'
              : galleryImages.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

          const aspectClass =
            galleryImages.length <= 2 ? 'aspect-[4/3]' : 'aspect-[3/4]';

          return (
            <section className="mt-16 lg:mt-20">
              <div className={`grid ${gridClass} gap-6`}>
                {galleryImages.map((imgSrc, index) => {
                  const targetIdx = artworkPhotos.indexOf(imgSrc.trim());
                  return (
                    <button
                      key={`${localizedProject.id}-gallery-${index}`}
                      type="button"
                      onClick={() => handleOpen3DAt(targetIdx >= 0 ? targetIdx : 0)}
                      aria-label={`${localizedProject.title} — ${t.gallery.open3d} (${index + 1})`}
                      className={`${aspectClass} w-full overflow-hidden bg-[#F2F2F2] group cursor-pointer block text-left focus-visible:outline-2 focus-visible:outline-black`}
                    >
                      <ArchitecturalImage
                        src={imgSrc}
                        alt={`${localizedProject.title} — ${index + 1}`}
                        fallbackTitle={`${localizedProject.title} (${index + 1})`}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* Bottom Project Switcher Bar */}
        <div className="mt-16 lg:mt-20 pt-8 pb-12 border-t border-black/20 flex flex-wrap items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onSelectProject(nextProject)}
            className="inline-flex items-center gap-2.5 pb-1.5 border-b border-black/45 text-[18px] sm:text-[21px] font-normal tracking-[-0.02em] text-black hover:opacity-70 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-black"
          >
            <span>{t.nextWork}</span>
            <ArrowDownRight className="w-5 h-5" strokeWidth={1.25} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenAllProjects}
            className="inline-flex items-center gap-2.5 pb-1.5 border-b border-black/45 text-[18px] sm:text-[21px] font-normal tracking-[-0.02em] text-black hover:opacity-70 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-black"
          >
            <span>{t.allWorks}</span>
            <ArrowRight className="w-5 h-5" strokeWidth={1.25} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
