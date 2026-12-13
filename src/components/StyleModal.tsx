import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sun, Moon, Palette, Globe, LayoutGrid } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { GridColumns, MainView } from '../types';
import { ModalMeshBackground } from './ModalMeshBackground';

interface StyleModalProps {
  isOpen: boolean;
  onClose: () => void;
  accentColor?: string;
  onAccentColorChange?: (color: string) => void;
  // Optional props for backward compatibility
  uiStyle?: any;
  onUiStyleChange?: (style: any) => void;
  fontPreset?: any;
  onFontPresetChange?: (font: any) => void;
  itemsPerPage?: number | 'all';
  onItemsPerPageChange?: (val: number | 'all') => void;
  gridColumns?: GridColumns;
  onGridColumnsChange?: (cols: GridColumns) => void;
  mainView?: MainView;
}

export const StyleModal: React.FC<StyleModalProps> = ({
  isOpen,
  onClose,
  itemsPerPage = 48,
  onItemsPerPageChange,
  gridColumns = 5,
  onGridColumnsChange,
  mainView = 'database'
}) => {
  const modalRef = useFocusTrap(isOpen);
  const { t, language, setLanguage } = useTranslation();

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('manga_db_theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, onClose]);

  const toggleTheme = (dark: boolean) => {
    setIsDark(dark);
    if (dark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('manga_db_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('manga_db_theme', 'light');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-10 bg-black/60 dark:bg-black/80 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.35, ease: [0.5, 0, 0.25, 1] }}
            className="w-full max-w-lg bg-transparent shadow-2xl border border-[#fffcef] rounded-none overflow-hidden flex flex-col my-auto relative max-h-[92vh] text-[#fffcef]"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMeshBackground view={mainView} />

            {/* Modal Header Bar */}
            <div className="h-12 border-b border-[#fffcef] px-6 sm:px-8 flex items-center justify-between bg-[#fffcef]/10 backdrop-blur shrink-0 relative z-10">
              <div className="flex items-center gap-2">
                <Palette size={14} className="text-[#fffcef]" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#fffcef]">
                  {t('styleSettings')}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-[#fffcef] bg-transparent text-[#fffcef] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-7 overflow-y-auto relative z-10" data-lenis-prevent>
              {/* 1. Theme Section */}
              <div className="space-y-3">
                <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef] block">
                  {t('theme')}
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleTheme(false)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 border text-xs font-bold uppercase tracking-[0.1em] transition-colors ${
                      !isDark
                        ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] shadow-sm`
                        : 'bg-[#fffcef]/10 border-[#fffcef]/40 text-[#fffcef] hover:bg-[#fffcef]/20 hover:border-[#fffcef]'
                    }`}
                  >
                    <Sun size={14} className={!isDark ? 'text-inherit' : 'text-[#fffcef]'} />
                    <span>{t('light')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleTheme(true)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 border text-xs font-bold uppercase tracking-[0.1em] transition-colors ${
                      isDark
                        ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] shadow-sm`
                        : 'bg-[#fffcef]/10 border-[#fffcef]/40 text-[#fffcef] hover:bg-[#fffcef]/20 hover:border-[#fffcef]'
                    }`}
                  >
                    <Moon size={14} className={isDark ? 'text-inherit' : 'text-[#fffcef]'} />
                    <span>{t('dark')}</span>
                  </button>
                </div>
              </div>

              {/* 3. Language Section */}
              <div className="pt-6 border-t border-[#fffcef]/30 space-y-3">
                <div className="flex items-center gap-2">
                  <Globe size={13} className="text-[#fffcef]" />
                  <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef]">
                    {t('language')}
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`py-2.5 px-4 border text-xs font-bold uppercase tracking-[0.1em] transition-colors flex items-center justify-center gap-2 ${
                      language === 'en'
                        ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] shadow-sm`
                        : 'bg-[#fffcef]/10 border-[#fffcef]/40 text-[#fffcef] hover:bg-[#fffcef]/20 hover:border-[#fffcef]'
                    }`}
                  >
                    <span>English</span>
                    <span className="text-[10px] font-mono opacity-80">(EN)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLanguage('es')}
                    className={`py-2.5 px-4 border text-xs font-bold uppercase tracking-[0.1em] transition-colors flex items-center justify-center gap-2 ${
                      language === 'es'
                        ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] shadow-sm`
                        : 'bg-[#fffcef]/10 border-[#fffcef]/40 text-[#fffcef] hover:bg-[#fffcef]/20 hover:border-[#fffcef]'
                    }`}
                  >
                    <span>Español</span>
                    <span className="text-[10px] font-mono opacity-80">(ES)</span>
                  </button>
                </div>
              </div>

              {/* 4. Grid Columns (5 to 8 items per row) */}
              {onGridColumnsChange && (
                <div className="pt-6 border-t border-[#fffcef]/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LayoutGrid size={13} className="text-[#fffcef]" />
                      <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef]">
                        {t('gridColumns')}
                      </label>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#fffcef]">
                      {gridColumns} {t('itemsPerRow')}
                    </span>
                  </div>

                  <p className="text-xs font-mono text-[#fffcef]/80">
                    {t('gridColumnsDesc')}
                  </p>

                  <div className="grid grid-cols-4 gap-2">
                    {([5, 6, 7, 8] as GridColumns[]).map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => onGridColumnsChange(cols)}
                        className={`py-2 px-2 border text-xs font-mono font-bold uppercase tracking-wider transition-colors flex flex-col items-center justify-center gap-0.5 ${
                          gridColumns === cols
                            ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] shadow-sm`
                            : 'bg-[#fffcef]/10 border-[#fffcef]/40 text-[#fffcef] hover:bg-[#fffcef]/20 hover:border-[#fffcef]'
                        }`}
                      >
                        <span className="text-sm">{cols}</span>
                        <span className="text-[9px] opacity-80">{cols} cols</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Display & Pagination */}
              {onItemsPerPageChange && (
                <div className="pt-6 border-t border-[#fffcef]/30 space-y-3">
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef]">
                      {t('itemsPerPage')}
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2">
                    {[24, 48, 96, 'all'].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onItemsPerPageChange(val as number | 'all')}
                        className={`py-2 px-2 border text-[11px] font-mono font-bold uppercase tracking-wider transition-colors flex items-center justify-center ${
                          itemsPerPage === val
                            ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] shadow-sm`
                            : 'bg-[#fffcef]/10 border-[#fffcef]/40 text-[#fffcef] hover:bg-[#fffcef]/20 hover:border-[#fffcef]'
                        }`}
                      >
                        {val === 'all' ? t('all') : val}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="relative z-10 px-6 sm:px-8 py-3.5 border-t border-white/20 bg-black/10 backdrop-blur-sm flex justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className={`px-6 py-2 border border-[#fffcef]/80 bg-[#fffcef] ${sectionActiveTextColor} text-xs font-bold uppercase tracking-[0.15em] hover:opacity-90 transition-opacity active:scale-95 shadow-sm`}
              >
                {t('close')}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
