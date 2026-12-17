import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { ELEVATOR_FLOORS, type FloorItem } from '../data/formtectureData';
import { type Language, useLanguage } from '../i18n/LanguageContext';
import { UI_TRANSLATIONS } from '../i18n/translations';

interface ElevatorSidebarProps {
  activeFloor: FloorItem['id'];
  onSelectFloor: (floorId: FloorItem['id']) => void;
  delayReveal?: boolean;
}

const LANGUAGES: Array<{ code: Language; label: string; aria: string }> = [
  { code: 'en', label: 'EN', aria: 'Switch language to English' },
  { code: 'pt', label: 'PT', aria: 'Mudar idioma para Português' },
  { code: 'de', label: 'DE', aria: 'Sprache auf Deutsch umstellen' },
];

export function ElevatorSidebar({
  activeFloor,
  onSelectFloor,
  delayReveal = false,
}: ElevatorSidebarProps) {
  const { language, setLanguage } = useLanguage();
  const t = UI_TRANSLATIONS[language].sidebar;
  const currentFloor =
    ELEVATOR_FLOORS.find((f) => f.id === activeFloor) ?? ELEVATOR_FLOORS[0];
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const handleMobileSelect = (floorId: FloorItem['id']) => {
    setDrawerOpen(false);
    onSelectFloor(floorId);
  };

  return (
    <>
      {/* Desktop Fixed Left Elevator Rail */}
      <motion.aside
        initial={delayReveal ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={
          delayReveal
            ? { delay: 2.9, duration: 0.95, ease: [0.16, 1, 0.3, 1] }
            : { duration: 0 }
        }
        aria-label={t.ariaNav}
        className="hidden md:flex fixed left-0 top-0 bottom-0 z-40 w-[88px] lg:w-[96px] bg-white border-r border-black/15 flex-col justify-between px-2 py-7 select-none"
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onSelectFloor('index')}
            className="text-[18px] font-semibold tracking-tight text-black hover:opacity-65 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-black"
            aria-label={t.ariaHome}
          >
            VS.
          </button>
        </div>

        <nav className="flex flex-col border-b border-black/15">
          {ELEVATOR_FLOORS.map((floor) => {
            const isActive = floor.id === activeFloor;
            return (
              <button
                key={floor.id}
                type="button"
                onClick={() => onSelectFloor(floor.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`group w-full border-t border-black/15 py-3.5 px-1 flex items-center justify-center text-center transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-black ${
                  isActive
                    ? 'bg-black text-white'
                    : 'bg-transparent text-black hover:bg-black/[0.04]'
                }`}
              >
                <span
                  className={`font-mono text-[8.5px] lg:text-[9.5px] leading-none tracking-[0.07em] lg:tracking-[0.09em] uppercase whitespace-nowrap ${
                    isActive
                      ? 'text-white font-medium'
                      : 'text-[#666666] group-hover:text-black'
                  }`}
                >
                  {t.floors[floor.id]}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="flex flex-col items-center gap-4 text-center">
          {/* Sharp Architectural Language Selector (EN / PT / DE) */}
          <div
            role="group"
            aria-label="Language"
            className="grid grid-cols-3 w-full border border-black/15 divide-x divide-black/15"
          >
            {LANGUAGES.map((item) => {
              const active = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  aria-label={item.aria}
                  aria-pressed={active}
                  className={`py-1.5 font-mono text-[9px] tracking-[0.06em] uppercase transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-black ${
                    active
                      ? 'bg-black text-white font-medium'
                      : 'bg-white text-[#666666] hover:text-black hover:bg-black/[0.04]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center">
            <span className="font-mono text-[11px] tracking-[0.06em] text-black tabular-nums">
              {currentFloor.elevation}
            </span>
          </div>
        </div>
      </motion.aside>

      {/* Mobile Compact 3-Bar Menu Trigger (Menu opens on the side only after click) */}
      <motion.button
        type="button"
        initial={delayReveal ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={
          delayReveal
            ? { delay: 2.9, duration: 0.95, ease: [0.16, 1, 0.3, 1] }
            : { duration: 0 }
        }
        onClick={() => setDrawerOpen(true)}
        aria-label={t.ariaNav}
        aria-expanded={drawerOpen}
        className="md:hidden fixed top-4 left-4 z-40 w-11 h-11 bg-white/95 backdrop-blur-xs border border-black/20 text-black hover:bg-black hover:text-white transition-colors flex items-center justify-center shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-black"
      >
        <Menu className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
      </motion.button>

      {/* Mobile Slide-Out Side Navigation Drawer (appears on click of the 3-bar icon) */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              aria-label={t.ariaNav}
              className="relative z-10 w-[268px] max-w-[82vw] h-full bg-white text-black border-r border-black/20 flex flex-col justify-between p-6 select-none"
            >
              <div className="flex items-center justify-between pb-5 border-b border-black/15">
                <button
                  type="button"
                  onClick={() => handleMobileSelect('index')}
                  className="text-[18px] font-semibold tracking-tight text-black cursor-pointer"
                  aria-label={t.ariaHome}
                >
                  VS.
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 flex items-center justify-center border border-black/20 text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <nav className="flex-1 py-6 flex flex-col justify-center">
                <div className="border-b border-black/15">
                  {ELEVATOR_FLOORS.map((floor) => {
                    const isActive = floor.id === activeFloor;
                    return (
                      <button
                        key={floor.id}
                        type="button"
                        onClick={() => handleMobileSelect(floor.id)}
                        aria-current={isActive ? 'location' : undefined}
                        className={`w-full border-t border-black/15 py-4 px-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-black text-white'
                            : 'text-black hover:bg-black/[0.04]'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className={`font-mono text-[10px] tabular-nums w-6 ${
                              isActive ? 'text-white/75' : 'text-[#666666]'
                            }`}
                          >
                            {floor.code}
                          </span>
                          <span className="font-mono text-[11px] tracking-[0.12em] uppercase truncate">
                            {t.floors[floor.id]}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-[10px] tabular-nums ${
                            isActive ? 'text-white/75' : 'text-[#666666]'
                          }`}
                        >
                          {floor.elevation}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>

              <div className="pt-5 border-t border-black/15 space-y-3">
                <div
                  role="group"
                  aria-label="Language"
                  className="grid grid-cols-3 border border-black/20 divide-x divide-black/20"
                >
                  {LANGUAGES.map((item) => {
                    const active = language === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setLanguage(item.code)}
                        aria-label={item.aria}
                        aria-pressed={active}
                        className={`py-2.5 font-mono text-[10px] tracking-[0.08em] uppercase transition-colors cursor-pointer ${
                          active
                            ? 'bg-black text-white font-medium'
                            : 'bg-white text-[#666666] hover:text-black'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
