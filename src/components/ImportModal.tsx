import { useTranslation } from '../context/LanguageContext';
import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, FileSpreadsheet, FileCode, FileText, PlusCircle, RefreshCw, AlertTriangle, Loader2 } from 'lucide-react';
import { importFromFile } from '../utils/exportUtils';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { MainView } from '../types';
import { ModalMeshBackground } from './ModalMeshBackground';

interface ImportContentProps {
  onImportComplete: () => void;
  onDone?: () => void;
  mainView?: MainView;
}

export const ImportContent: React.FC<ImportContentProps> = ({ onImportComplete, onDone, mainView = 'database' }) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [importMode, setImportMode] = useState<'keep' | 'replace'>('keep');

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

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
    <div className="space-y-6 text-[#fffcef]" data-lenis-prevent>
      <div className="space-y-6">
        <p className="text-sm font-normal text-[#fffcef] leading-relaxed">
          {t('importDescPart1')} <span className="font-semibold text-[#fffcef] underline underline-offset-2">Excel (.xlsx, .xls)</span>, <span className="font-semibold text-[#fffcef] underline underline-offset-2">CSV (.csv)</span>, {t('importDescPart2')} <span className="font-semibold text-[#fffcef] underline underline-offset-2">JSON (.json)</span> {t('importDescPart3')}
        </p>

        {/* Import Mode Selection */}
        <div className="space-y-2.5">
          <label className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef] block">
            {t('importMode')}
          </label>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setImportMode('keep')}
              className={`flex flex-col text-left p-3.5 border transition-all ${
                isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-[0.99]'
              } ${
                importMode === 'keep'
                  ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] shadow-sm`
                  : 'bg-[#fffcef]/10 border-[#fffcef]/40 text-[#fffcef] hover:bg-[#fffcef]/20 hover:border-[#fffcef]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide mb-1">
                <PlusCircle size={14} className={importMode === 'keep' ? 'text-inherit' : 'text-[#fffcef]'} />
                <span>{t('importKeepExisting')}</span>
              </div>
              <p className="text-[11px] opacity-80 leading-snug font-normal">
                {t('importModeDescKeep')}
              </p>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => setImportMode('replace')}
              className={`flex flex-col text-left p-3.5 border transition-all ${
                isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-[0.99]'
              } ${
                importMode === 'replace'
                  ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] shadow-sm`
                  : 'bg-[#fffcef]/10 border-[#fffcef]/40 text-[#fffcef] hover:bg-[#fffcef]/20 hover:border-[#fffcef]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide mb-1">
                <RefreshCw size={14} className={importMode === 'replace' ? 'text-inherit' : 'text-[#fffcef]'} />
                <span>{t('importReplaceAll')}</span>
              </div>
              <p className="text-[11px] opacity-80 leading-snug font-normal">
                {t('importModeDescReplace')}
              </p>
            </button>
          </div>
        </div>

        {importMode === 'replace' && (
          <div className="flex items-center gap-2.5 p-3 border border-[#fffcef]/60 bg-black/25 text-[#fffcef] text-xs font-mono">
            <AlertTriangle size={15} className="shrink-0 text-[#fffcef]" />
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
          className={`flex-1 min-h-[160px] border-2 border-dashed border-[#fffcef]/40 p-6 md:p-8 flex flex-col items-center justify-center text-center transition-all bg-[#fffcef]/10 backdrop-blur-sm group ${
            isLoading 
              ? 'opacity-60 cursor-wait' 
              : 'cursor-pointer hover:border-[#fffcef] hover:bg-[#fffcef]/20 active:scale-[0.99]'
          }`}
        >
          <div className="p-3 border border-[#fffcef]/40 bg-[#fffcef]/15 text-[#fffcef] mb-3 group-hover:scale-105 transition-transform">
            {isLoading ? (
              <Loader2 size={24} className="animate-spin text-[#fffcef]" />
            ) : (
              <Upload size={24} className="text-[#fffcef]" />
            )}
          </div>
          <p className="text-sm font-bold uppercase tracking-wider mb-1 text-[#fffcef] flex items-center gap-2 justify-center">
            {isLoading ? (t('processingFile') || 'Procesando archivo...') : t('selectOrUploadFile')}
          </p>
          <p className="text-xs font-mono text-[#fffcef]/75 mt-0.5">
            {isLoading ? t('validatingRecords') : t('supportsFormats')}
          </p>
        </div>

        {error && (
          <div className="p-3 border border-[#fffcef] bg-black/30 text-[#fffcef] text-xs font-mono">
            {error}
          </div>
        )}
      </div>

      <div className="pt-6 border-t border-[#fffcef]/30 flex items-center justify-around text-xs font-mono text-[#fffcef]/80">
        <div className="flex items-center gap-1.5">
          <FileSpreadsheet size={14} className="text-[#fffcef]" />
          <span>Excel (.xlsx)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <FileText size={14} className="text-[#fffcef]" />
          <span>CSV (.csv)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <FileCode size={14} className="text-[#fffcef]" />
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
  mainView?: MainView;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose, onImportComplete, mainView = 'database' }) => {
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
                <Upload size={14} className="text-[#fffcef]" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#fffcef]">
                  {t('importDatabase')}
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
              <ImportContent onImportComplete={onImportComplete} onDone={onClose} mainView={mainView} />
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

