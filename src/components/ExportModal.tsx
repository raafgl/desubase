import { useTranslation } from '../context/LanguageContext';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga, MainView } from '../types';
import { X, FileSpreadsheet, FileCode, FileText, Download, Loader2, Files } from 'lucide-react';
import { exportToJSON, exportToCSV, exportToExcel, exportAllFormats } from '../utils/exportUtils';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { ModalMeshBackground } from './ModalMeshBackground';

interface ExportContentProps {
  mangas: Manga[];
  onExported?: () => void;
}

export const ExportContent: React.FC<ExportContentProps> = ({ mangas, onExported }) => {
  const { t } = useTranslation();
  const [exporting, setExporting] = useState<'excel' | 'csv' | 'json' | 'all' | null>(null);

  const handleExport = (type: 'excel' | 'csv' | 'json', exportFn: (m: Manga[]) => void | Promise<void>) => {
    if (exporting) return;
    setExporting(type);
    setTimeout(async () => {
      try {
        await exportFn(mangas);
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
    <div className="space-y-6 text-[#fffcef]" data-lenis-prevent>
      <div className="space-y-6">
        <p className="text-sm font-normal text-[#fffcef] leading-relaxed">
          {t('exportDescPart1')} <span className="font-mono font-bold bg-[#fffcef] text-neutral-900 text-sm px-1.5 py-0.5 mx-1">{mangas.length}</span> {t('exportDescPart2')}
        </p>

        <div className="flex flex-col gap-3">
          <button 
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('excel', exportToExcel)} 
            className={`group flex items-center justify-between p-4 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm transition-all text-left ${
              exporting !== null ? 'opacity-60 cursor-not-allowed' : 'hover:border-[#fffcef] hover:bg-[#fffcef]/20 cursor-pointer active:scale-[0.99]'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 border border-[#fffcef]/40 bg-[#fffcef]/15 text-[#fffcef]">
                {exporting === 'excel' ? <Loader2 size={20} className="animate-spin text-[#fffcef]" /> : <FileSpreadsheet size={20} />}
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-[#fffcef] transition-colors">
                  {exporting === 'excel' ? 'Generando Excel (.xlsx)...' : 'Excel Spreadsheet (.xlsx)'}
                </p>
                <p className="text-xs text-[#fffcef]/75 font-mono mt-0.5">{t('excelDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#fffcef] opacity-0 group-hover:opacity-100 transition-opacity font-bold">
              {exporting === 'excel' ? '...' : <>{t('downloadFormat')} &rarr;</>}
            </span>
          </button>

          <button 
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('csv', exportToCSV)} 
            className={`group flex items-center justify-between p-4 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm transition-all text-left ${
              exporting !== null ? 'opacity-60 cursor-not-allowed' : 'hover:border-[#fffcef] hover:bg-[#fffcef]/20 cursor-pointer active:scale-[0.99]'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 border border-[#fffcef]/40 bg-[#fffcef]/15 text-[#fffcef]">
                {exporting === 'csv' ? <Loader2 size={20} className="animate-spin text-[#fffcef]" /> : <FileText size={20} />}
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-[#fffcef] transition-colors">
                  {exporting === 'csv' ? 'Generando CSV (.csv)...' : 'CSV Document (.csv)'}
                </p>
                <p className="text-xs text-[#fffcef]/75 font-mono mt-0.5">{t('csvDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#fffcef] opacity-0 group-hover:opacity-100 transition-opacity font-bold">
              {exporting === 'csv' ? '...' : <>{t('downloadFormat')} &rarr;</>}
            </span>
          </button>

          <button 
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('json', exportToJSON)} 
            className={`group flex items-center justify-between p-4 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm transition-all text-left ${
              exporting !== null ? 'opacity-60 cursor-not-allowed' : 'hover:border-[#fffcef] hover:bg-[#fffcef]/20 cursor-pointer active:scale-[0.99]'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 border border-[#fffcef]/40 bg-[#fffcef]/15 text-[#fffcef]">
                {exporting === 'json' ? <Loader2 size={20} className="animate-spin text-[#fffcef]" /> : <FileCode size={20} />}
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-[#fffcef] transition-colors">
                  {exporting === 'json' ? t('generatingJson') : t('jsonBackupFormat')}
                </p>
                <p className="text-xs text-[#fffcef]/75 font-mono mt-0.5">{t('jsonDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#fffcef] opacity-0 group-hover:opacity-100 transition-opacity font-bold">
              {exporting === 'json' ? '...' : <>{t('downloadFormat')} &rarr;</>}
            </span>
          </button>

          <button 
            type="button"
            disabled={exporting !== null}
            onClick={handleExportAll} 
            className={`group flex items-center justify-between p-4 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm transition-all text-left ${
              exporting !== null ? 'opacity-60 cursor-not-allowed' : 'hover:border-[#fffcef] hover:bg-[#fffcef]/20 cursor-pointer active:scale-[0.99]'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="p-2.5 border border-[#fffcef]/40 bg-[#fffcef]/15 text-[#fffcef]">
                {exporting === 'all' ? <Loader2 size={20} className="animate-spin text-[#fffcef]" /> : <Files size={20} />}
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-[#fffcef] transition-colors">
                  {exporting === 'all' ? t('generatingAll') : t('allFormatsTitle')}
                </p>
                <p className="text-xs text-[#fffcef]/75 font-mono mt-0.5">{t('allFormatsDesc')}</p>
              </div>
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#fffcef] opacity-0 group-hover:opacity-100 transition-opacity font-bold">
              {exporting === 'all' ? '...' : <>{t('downloadFormat')} &rarr;</>}
            </span>
          </button>
        </div>
      </div>

      <div className="pt-6 border-t border-[#fffcef]/30">
        <p className="text-xs font-mono text-[#fffcef]/75 text-center">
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
  mainView?: MainView;
}

export const ExportModal: React.FC<ExportModalProps> = ({ mangas, isOpen, onClose, mainView = 'database' }) => {
  const modalRef = useFocusTrap(isOpen);
  const { t } = useTranslation();

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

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
            className="w-full max-w-xl bg-transparent shadow-2xl border border-[#fffcef] rounded-none overflow-hidden flex flex-col my-auto relative max-h-[92vh] text-[#fffcef]"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMeshBackground view={mainView} />

            {/* Modal Header Bar */}
            <div className="h-12 border-b border-[#fffcef] px-6 sm:px-8 flex items-center justify-between bg-[#fffcef]/10 backdrop-blur shrink-0 relative z-10">
              <div className="flex items-center gap-2">
                <Download size={14} className="text-[#fffcef]" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#fffcef]">
                  {t('exportArchive')}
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
            <div className="p-6 sm:p-8 overflow-y-auto relative z-10">
              <ExportContent mangas={mangas} onExported={onClose} />
            </div>

            {/* Modal Footer */}
            <div className="px-6 sm:px-8 py-3.5 border-t border-[#fffcef] bg-[#fffcef]/10 flex justify-end shrink-0 relative z-10">
              <button
                type="button"
                onClick={onClose}
                className={`px-6 py-2 border border-[#fffcef] bg-[#fffcef] ${sectionActiveTextColor} text-xs font-bold uppercase tracking-[0.15em] hover:opacity-90 transition-opacity active:scale-95`}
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

