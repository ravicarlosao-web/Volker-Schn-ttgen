import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { motion } from 'motion/react';
import { pickLocalizedTags, pickLocalizedText } from '../data/siteContent';
import { usePortfolioData } from '../context/PortfolioDataContext';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TRANSLATIONS } from '../i18n/translations';
import { ArchitecturalImage } from './ArchitecturalImage';
import { RevealBlock, RevealLine } from './RevealText';

export function PracticeSection() {
  const { language } = useLanguage();
  const { practiceImage, siteContent } = usePortfolioData();
  const t = UI_TRANSLATIONS[language].practice;

  const disciplines = siteContent.practiceDisciplines.map((d) => ({
    id: d.id,
    code: d.code,
    title: pickLocalizedText(d.title, language),
    description: pickLocalizedText(d.description, language),
    tags: pickLocalizedTags(d.tags, language),
  }));

  const subtitle = pickLocalizedText(siteContent.practiceSubtitle, language);

  const [openId, setOpenId] = useState<string>('');
  const [userInteracted, setUserInteracted] = useState(false);
  const resolvedOpenId = userInteracted ? openId : (openId || disciplines[0]?.id || '');

  const toggleDiscipline = (id: string) => {
    setUserInteracted(true);
    setOpenId((prev) => {
      const current = userInteracted ? prev : (prev || disciplines[0]?.id || '');
      return current === id ? '' : id;
    });
  };

  return (
    <section
      id="practice"
      data-floor="practice"
      className="bg-white text-black py-14 sm:py-20 lg:py-28 px-4 sm:px-8 lg:px-12"
    >
      <div className="max-w-[1320px] mx-auto">
        {/* Eyebrow Rule */}
        <RevealLine>
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] uppercase text-black whitespace-nowrap">
              {t.eyebrow}
            </span>
            <div className="h-px flex-1 bg-black/20" />
            <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.08em] text-[#666666] tabular-nums shrink-0">
              +4.20
            </span>
          </div>
        </RevealLine>

        {/* Section Header */}
        <div className="mt-6 sm:mt-8 pb-6 sm:pb-7 border-b-2 border-black flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
          <RevealLine delay={0.05}>
            <h2 className="text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.04] font-normal tracking-[-0.02em] uppercase text-black">
              {t.title}
            </h2>
          </RevealLine>
          {subtitle && (
            <RevealLine delay={0.12}>
              <p className="text-[13px] leading-[1.45] text-[#595959] max-w-[295px]">
                {subtitle}
              </p>
            </RevealLine>
          )}
        </div>

        {/* 2-Column Split: Studio Study + Disciplines Accordion */}
        <div className="mt-8 sm:mt-10 lg:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12 items-start">
          {/* Spatial Study Photo */}
          <div className="lg:col-span-6">
            <RevealBlock>
              {practiceImage ? (
                <div className="w-full overflow-hidden bg-[#F7F7F7] flex items-center justify-center">
                  <ArchitecturalImage
                    src={practiceImage}
                    alt="Sculptor studio workbench"
                    fallbackTitle="PRACTICE"
                    className="w-full h-auto max-h-[78vh] object-contain mx-auto block"
                  />
                </div>
              ) : (
                <div className="aspect-[4/3] w-full flex items-center justify-center bg-[#F2F2F2] border border-black/15">
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#666666]">
                    PRACTICE ARCHIVE
                  </span>
                </div>
              )}
            </RevealBlock>
          </div>

          {/* Discipline Accordion */}
          <div className="lg:col-span-6 border-t border-black/20">
            {disciplines.length === 0 ? (
              <div className="py-12 border-b border-black/20">
                <p className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#666666]">
                  {language === 'pt'
                    ? 'Nenhuma disciplina publicada no banco de dados.'
                    : language === 'de'
                      ? 'Derzeit keine Disziplinen in der Datenbank hinterlegt.'
                      : 'No disciplines published in the database yet.'}
                </p>
              </div>
            ) : (
              disciplines.map((item, idx) => {
                const isOpen = resolvedOpenId === item.id;
                return (
                  <div key={item.id} className="border-b border-black/20">
                    <button
                      type="button"
                      onClick={() => toggleDiscipline(item.id)}
                      aria-expanded={isOpen}
                      className="w-full py-5 sm:py-6 lg:py-7 flex items-center justify-between gap-3 sm:gap-4 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-black"
                    >
                      <RevealLine delay={idx * 0.05} className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-3.5 sm:gap-10">
                          <span className="font-mono text-[10.5px] sm:text-[11px] tracking-[0.1em] text-[#666666] tabular-nums w-7 sm:w-10 shrink-0">
                            {item.code}
                          </span>
                          <span className="text-[18px] sm:text-[24px] leading-tight font-normal tracking-[-0.02em] text-black group-hover:opacity-75 transition-opacity">
                            {item.title}
                          </span>
                        </div>
                      </RevealLine>

                      <span className="text-black shrink-0" aria-hidden="true">
                        {isOpen ? (
                          <X className="w-5 h-5" strokeWidth={1.25} />
                        ) : (
                          <Plus
                            className="w-5 h-5 text-[#666666] group-hover:text-black transition-colors"
                            strokeWidth={1.25}
                          />
                        )}
                      </span>
                    </button>

                    {isOpen && (
                      <motion.div
                        initial={{ y: 14, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className="pb-6 sm:pb-7 pl-0 sm:pl-16 md:pl-20 pr-0 sm:pr-6"
                      >
                        <p className="text-[14px] leading-[1.58] text-[#262626] max-w-[460px]">
                          {item.description}
                        </p>
                        {item.tags.length > 0 && (
                          <p className="mt-4 sm:mt-5 font-mono text-[10px] sm:text-[11px] tracking-[0.12em] uppercase text-[#666666]">
                            {item.tags.join('  ·  ')}
                          </p>
                        )}
                      </motion.div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
