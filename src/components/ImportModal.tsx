import { useTranslation } from '../context/LanguageContext';
import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, FileSpreadsheet, FileCode, FileText, PlusCircle, RefreshCw, AlertTriangle, Loader2 } from 'lucide-react';
import { importFromFile } from '../utils/exportUtils';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface ImportContentProps {
  onImportComplete: () => void;
  onDone?: () => void;
}

export const ImportContent: React.FC<ImportContentProps> = ({ onImportComplete, onDone }) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [importMode, setImportMode] = useState<'keep' | 'replace'>('keep');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoading(true);
    setError('');
    try {
      const isReplace = importMode === 'replace';
      const importedCount = await importFromFile(file, isReplace);
      if (importedCount > 0) {
        onImportComplete();
        onDone?.();
      } else {
        setError(t('noEntriesFoundError'));
      }
    } catch (err: any) {
      setError(err.message || t('failedToParseFile'));
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-6" data-lenis-prevent>
      <div className="space-y-6">
        <p className="text-sm font-normal text-neutral-600 dark:text-neutral-400 leading-relaxed">
          {t('importDescPart1')} <span className="font-semibold text-neutral-900 dark:text-neutral-100">Excel (.xlsx, .xls)</span>, <span className="font-semibold text-neutral-900 dark:text-neutral-100">CSV (.csv)</span>, {t('importDescPart2')} <span className="font-semibold text-neutral-900 dark:text-neutral-100">JSON (.json)</span> {t('importDescPart3')}
        </p>

        {/* Import Mode Selection */}
        <div className="space-y-2.5">
          <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300 block">
            {t('importMode')}
          </label>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setImportMode('keep')}
              className={`flex flex-col text-left p-3.5 border transition-colors ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              } ${
                importMode === 'keep'
                  ? 'border-neutral-900 dark:border-neutral-100 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100'
                  : 'bg-white/40 dark:bg-neutral-900/30 border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-neutral-400 dark:hover:border-neutral-700'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide mb-1">
                <PlusCircle size={14} className={importMode === 'keep' ? 'text-red-600 dark:text-red-500' : ''} />
                <span>{t('importKeepExisting')}</span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug font-normal">
                {t('importModeDescKeep')}
              </p>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => setImportMode('replace')}
              className={`flex flex-col text-left p-3.5 border transition-colors ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              } ${
                importMode === 'replace'
                  ? 'border-amber-600 dark:border-amber-500 bg-amber-500/10 text-neutral-900 dark:text-neutral-100'
                  : 'bg-white/40 dark:bg-neutral-900/30 border-neutral-300 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-neutral-400 dark:hover:border-neutral-700'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide mb-1 text-amber-600 dark:text-amber-500">
                <RefreshCw size={14} />
                <span>{t('importReplaceAll')}</span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug font-normal">
                {t('importModeDescReplace')}
              </p>
            </button>
          </div>
        </div>

        {importMode === 'replace' && (
          <div className="flex items-center gap-2.5 p-3 border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{t('importModeDescReplace')}</span>
          </div>
        )}

        <input 
          type="file" 
          accept=".json,.csv,.xlsx,.xls" 
          className="hidden" 
          ref={fileInputRef} 
          disabled={isLoading}
          onChange={handleFileChange} 
        />

        <div 
          onClick={() => { if (!isLoading) fileInputRef.current?.click(); }}
          className={`flex-1 min-h-[160px] border-2 border-dashed border-neutral-300 dark:border-neutral-700 p-6 md:p-8 flex flex-col items-center justify-center text-center transition-colors bg-white/30 dark:bg-neutral-900/30 group ${
            isLoading 
              ? 'opacity-60 cursor-wait' 
              : 'cursor-pointer hover:border-red-600 dark:hover:border-red-500'
          }`}
        >
          <div className="p-3 border border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-500 mb-3 group-hover:scale-105 transition-transform">
            {isLoading ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <Upload size={24} />
            )}
          </div>
          <p className="text-sm font-bold uppercase tracking-wider mb-1 text-neutral-900 dark:text-neutral-100 flex items-center gap-2 justify-center">
            {isLoading ? (t('processingFile') || 'Procesando archivo...') : t('selectOrUploadFile')}
          </p>
          <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 mt-0.5">
            {isLoading ? 'Comprobando y validando registros...' : t('supportsFormats')}
          </p>
        </div>

        {error && (
          <div className="p-3 border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-mono">
            {error}
          </div>
        )}
      </div>

      <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800 flex items-center justify-around text-xs font-mono text-neutral-500 dark:text-neutral-400">
        <div className="flex items-center gap-1.5">
          <FileSpreadsheet size={14} className="text-emerald-600 dark:text-emerald-400" />
          <span>Excel (.xlsx)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <FileText size={14} className="text-blue-600 dark:text-blue-400" />
          <span>CSV (.csv)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <FileCode size={14} className="text-amber-600 dark:text-amber-400" />
          <span>JSON (.json)</span>
        </div>
      </div>
    </div>
  );
};

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImportComplete }) => {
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
                <Upload size={14} className="text-red-600 dark:text-red-500" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-neutral-900 dark:text-neutral-100">
                  {t('importDatabase')}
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
              <ImportContent onImportComplete={onImportComplete} onDone={onClose} />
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

