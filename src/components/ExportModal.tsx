import { useTranslation } from '../context/LanguageContext';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga } from '../types';
import { X, FileSpreadsheet, FileCode, FileText, Download, Loader2, Files } from 'lucide-react';
import { exportToJSON, exportToCSV, exportToExcel, exportAllFormats } from '../utils/exportUtils';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface ExportContentProps {
  mangas: Manga[];
  onExported?: () => void;
}

export const ExportContent: React.FC<ExportContentProps> = ({ mangas, onExported }) => {
  const { t } = useTranslation();
  const [exporting, setExporting] = useState<'excel' | 'csv' | 'json' | 'all' | null>(null);

  const handleExport = (type: 'excel' | 'csv' | 'json', exportFn: (m: Manga[]) => void) => {
    if (exporting) return;
    setExporting(type);
    setTimeout(() => {
      try {
        exportFn(mangas);
        onExported?.();
      } finally {
        setExporting(null);
      }
    }, 150);
  };

  const handleExportAll = async () => {
    if (exporting) return;
    setExporting('all');
    try {
      await exportAllFormats(mangas);
      onExported?.();
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6" data-lenis-prevent>
      <div className="space-y-6">
        <p className="text-sm font-normal text-neutral-600 dark:text-neutral-400 leading-relaxed">
          {t('exportDescPart1')} <span className="font-mono font-bold text-red-600 dark:text-red-500 text-base px-1">{mangas.length}</span> {t('exportDescPart2')}
        </p>

        <div className="flex flex-col gap-3">
          <button 
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('excel', exportToExcel)} 
            className={`group flex items-center justify-between p-4 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 transition-colors text-left ${
              exporting !== null ? 'opacity-60 cursor-not-allowed' : 'hover:border-neutral-900 dark:hover:border-neutral-100 cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                {exporting === 'excel' ? <Loader2 size={20} className="animate-spin text-emerald-600 dark:text-emerald-400" /> : <FileSpreadsheet size={20} />}
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors">
                  {exporting === 'excel' ? 'Generando Excel (.xlsx)...' : 'Excel Spreadsheet (.xlsx)'}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono mt-0.5">{t('excelDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-red-600 dark:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity font-bold">
              {exporting === 'excel' ? '...' : <>{t('downloadFormat')} &rarr;</>}
            </span>
          </button>

          <button 
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('csv', exportToCSV)} 
            className={`group flex items-center justify-between p-4 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 transition-colors text-left ${
              exporting !== null ? 'opacity-60 cursor-not-allowed' : 'hover:border-neutral-900 dark:hover:border-neutral-100 cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400">
                {exporting === 'csv' ? <Loader2 size={20} className="animate-spin text-blue-600 dark:text-blue-400" /> : <FileText size={20} />}
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors">
                  {exporting === 'csv' ? 'Generando CSV (.csv)...' : 'CSV Document (.csv)'}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono mt-0.5">{t('csvDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-red-600 dark:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity font-bold">
              {exporting === 'csv' ? '...' : <>{t('downloadFormat')} &rarr;</>}
            </span>
          </button>

          <button 
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('json', exportToJSON)} 
            className={`group flex items-center justify-between p-4 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 transition-colors text-left ${
              exporting !== null ? 'opacity-60 cursor-not-allowed' : 'hover:border-neutral-900 dark:hover:border-neutral-100 cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                {exporting === 'json' ? <Loader2 size={20} className="animate-spin text-amber-600 dark:text-amber-400" /> : <FileCode size={20} />}
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors">
                  {exporting === 'json' ? t('generatingJson') : t('jsonBackupFormat')}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono mt-0.5">{t('jsonDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-red-600 dark:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity font-bold">
              {exporting === 'json' ? '...' : <>{t('downloadFormat')} &rarr;</>}
            </span>
          </button>

          <button 
            type="button"
            disabled={exporting !== null}
            onClick={handleExportAll} 
            className={`group flex items-center justify-between p-4 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 transition-colors text-left ${
              exporting !== null ? 'opacity-60 cursor-not-allowed' : 'hover:border-neutral-900 dark:hover:border-neutral-100 cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 border border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400">
                {exporting === 'all' ? <Loader2 size={20} className="animate-spin text-purple-600 dark:text-purple-400" /> : <Files size={20} />}
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-neutral-900 dark:text-neutral-100 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors">
                  {exporting === 'all' ? t('generatingAll') : t('allFormatsTitle')}
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono mt-0.5">{t('allFormatsDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-red-600 dark:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity font-bold">
              {exporting === 'all' ? '...' : <>{t('downloadFormat')} &rarr;</>}
            </span>
          </button>
        </div>
      </div>

      <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800">
        <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 text-center">
          {t('exportsFooterInfo')}
        </p>
      </div>
    </div>
  );
};

interface ExportModalProps {
  mangas: Manga[];
  isOpen: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ mangas, isOpen, onClose }) => {
  const modalRef = useFocusTrap(isOpen);
  const { t } = useTranslation();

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
            className="w-full max-w-xl bg-[#F5F5F3] dark:bg-[#0C0C0C] shadow-2xl border border-neutral-300 dark:border-neutral-800 rounded-none overflow-hidden flex flex-col my-auto relative max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Bar */}
            <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-6 sm:px-8 flex items-center justify-between bg-[#EBEBE9]/60 dark:bg-[#121212]/60 backdrop-blur shrink-0">
              <div className="flex items-center gap-2">
                <Download size={14} className="text-red-600 dark:text-red-500" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-neutral-900 dark:text-neutral-100">
                  {t('exportArchive')}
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
            <div className="p-6 sm:p-8 overflow-y-auto">
              <ExportContent mangas={mangas} onExported={onClose} />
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

