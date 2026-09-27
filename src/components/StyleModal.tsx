import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sun, Moon, Palette, RotateCcw, Check, Globe, Sparkles, LayoutGrid } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { GridColumns } from '../types';

interface StyleModalProps {
  isOpen: boolean;
  onClose: () => void;
  accentColor: string;
  onAccentColorChange: (color: string) => void;
  // Optional props for backward compatibility
  uiStyle?: any;
  onUiStyleChange?: (style: any) => void;
  fontPreset?: any;
  onFontPresetChange?: (font: any) => void;
  itemsPerPage?: number | 'all';
  onItemsPerPageChange?: (val: number | 'all') => void;
  gridColumns?: GridColumns;
  onGridColumnsChange?: (cols: GridColumns) => void;
}

const PRESET_COLORS = [
  { name: 'Red', hex: '#dc2626' },
  { name: 'Crimson', hex: '#e11d48' },
  { name: 'Vermilion', hex: '#ea580c' },
  { name: 'Amber', hex: '#d97706' },
  { name: 'Emerald', hex: '#059669' },
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Cyan', hex: '#0891b2' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Indigo', hex: '#4f46e5' },
  { name: 'Purple', hex: '#7c3aed' },
  { name: 'Pink', hex: '#db2777' },
  { name: 'Zinc', hex: '#52525b' }
];

export const StyleModal: React.FC<StyleModalProps> = ({
  isOpen,
  onClose,
  accentColor,
  onAccentColorChange,
  itemsPerPage = 48,
  onItemsPerPageChange,
  gridColumns = 5,
  onGridColumnsChange,
}) => {
  const modalRef = useFocusTrap(isOpen);
  const { t, language, setLanguage } = useTranslation();
  const [hexInput, setHexInput] = useState(accentColor);
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('manga_db_theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    setHexInput(accentColor);
  }, [accentColor]);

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

  const handleHexChange = (val: string) => {
    setHexInput(val);
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
      onAccentColorChange(val);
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
            className="w-full max-w-lg bg-[#F5F5F3] dark:bg-[#0C0C0C] shadow-2xl border border-neutral-300 dark:border-neutral-800 rounded-none overflow-hidden flex flex-col my-auto relative max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Bar */}
            <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-6 sm:px-8 flex items-center justify-between bg-[#EBEBE9]/60 dark:bg-[#121212]/60 backdrop-blur shrink-0">
              <div className="flex items-center gap-2">
                <Palette size={14} className="text-red-600 dark:text-red-500" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-neutral-900 dark:text-neutral-100">
                  {t('styleSettings')}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-7 overflow-y-auto" data-lenis-prevent>
              {/* 1. Accent Color Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles size={13} className="text-red-600 dark:text-red-500" />
                    <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
                      {t('accentColor')}
                    </label>
                  </div>
                  <span className="text-xs font-mono font-bold text-neutral-600 dark:text-neutral-400">
                    {accentColor.toUpperCase()}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative w-9 h-9 border border-neutral-300 dark:border-neutral-700 cursor-pointer shrink-0">
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => onAccentColorChange(e.target.value)}
                      className="absolute -inset-4 w-20 h-20 cursor-pointer opacity-0"
                    />
                    <div className="w-full h-full" style={{ backgroundColor: accentColor }} />
                  </div>

                  <input
                    type="text"
                    value={hexInput}
                    onChange={(e) => handleHexChange(e.target.value)}
                    placeholder="#DC2626"
                    maxLength={7}
                    className="w-28 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 px-3 py-2 text-xs font-mono uppercase focus:outline-none focus:border-red-500 transition-colors"
                  />

                  <button
                    type="button"
                    onClick={() => onAccentColorChange('#dc2626')}
                    className="p-2 border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition-colors active:scale-95"
                    title={t('cancel')}
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>

                {/* Preset Palette */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {PRESET_COLORS.map((preset) => {
                    const isSelected = accentColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => onAccentColorChange(preset.hex)}
                        className={`w-6 h-6 transition-all flex items-center justify-center border ${
                          isSelected
                            ? 'border-neutral-900 dark:border-white scale-110'
                            : 'border-transparent opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                        title={preset.name}
                      >
                        {isSelected && <Check size={12} className="text-white drop-shadow-sm" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Theme Section */}
              <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 space-y-3">
                <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300 block">
                  {t('theme')}
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleTheme(false)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 border text-xs font-bold uppercase tracking-[0.1em] transition-colors ${
                      !isDark
                        ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950'
                        : 'bg-white/40 dark:bg-neutral-900/30 text-neutral-600 dark:text-neutral-400 border-neutral-300 dark:border-neutral-800 hover:text-neutral-950 dark:hover:text-white'
                    }`}
                  >
                    <Sun size={14} className={!isDark ? 'text-amber-400' : 'text-neutral-400'} />
                    <span>{t('light')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleTheme(true)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 border text-xs font-bold uppercase tracking-[0.1em] transition-colors ${
                      isDark
                        ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950'
                        : 'bg-white/40 dark:bg-neutral-900/30 text-neutral-600 dark:text-neutral-400 border-neutral-300 dark:border-neutral-800 hover:text-neutral-950 dark:hover:text-white'
                    }`}
                  >
                    <Moon size={14} className={isDark ? 'text-indigo-400' : 'text-neutral-400'} />
                    <span>{t('dark')}</span>
                  </button>
                </div>
              </div>

              {/* 3. Language Section */}
              <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 space-y-3">
                <div className="flex items-center gap-2">
                  <Globe size={13} className="text-red-600 dark:text-red-500" />
                  <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
                    {t('language')}
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`py-2.5 px-4 border text-xs font-bold uppercase tracking-[0.1em] transition-colors flex items-center justify-center gap-2 ${
                      language === 'en'
                        ? 'bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 border-red-600 dark:border-red-500'
                        : 'bg-white/40 dark:bg-neutral-900/30 border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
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
                        ? 'bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 border-red-600 dark:border-red-500'
                        : 'bg-white/40 dark:bg-neutral-900/30 border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
                    }`}
                  >
                    <span>Español</span>
                    <span className="text-[10px] font-mono opacity-80">(ES)</span>
                  </button>
                </div>
              </div>

              {/* 4. Grid Columns (5 to 8 items per row) */}
              {onGridColumnsChange && (
                <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LayoutGrid size={13} className="text-red-600 dark:text-red-500" />
                      <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
                        {t('gridColumns')}
                      </label>
                    </div>
                    <span className="text-xs font-mono font-bold text-red-600 dark:text-red-400">
                      {gridColumns} {t('itemsPerRow')}
                    </span>
                  </div>

                  <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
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
                            ? 'bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 border-red-600 dark:border-red-500 shadow-sm'
                            : 'bg-white/40 dark:bg-neutral-900/30 border-neutral-300 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-400 dark:hover:border-neutral-700'
                        }`}
                      >
                        <span className="text-sm">{cols}</span>
                        <span className="text-[9px] opacity-75">{cols} cols</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Display & Pagination */}
              {onItemsPerPageChange && (
                <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 space-y-3">
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
                      {t('itemsPerPage')}
                    </label>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2">
                    {[24, 48, 96, 'all'].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onItemsPerPageChange(val as number | 'all')}
                        className={`py-2 px-2 border text-[11px] font-bold uppercase tracking-wider transition-colors flex items-center justify-center ${
                          itemsPerPage === val
                            ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950'
                            : 'bg-white/40 dark:bg-neutral-900/30 border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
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
            <div className="px-6 sm:px-8 py-3.5 border-t border-neutral-300 dark:border-neutral-800 bg-[#EBEBE9]/40 dark:bg-[#121212]/40 flex justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 border border-neutral-300 dark:border-neutral-700 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 text-xs font-bold uppercase tracking-[0.15em] hover:opacity-90 transition-opacity active:scale-95"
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
