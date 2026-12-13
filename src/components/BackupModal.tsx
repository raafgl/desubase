import { useTranslation } from '../context/LanguageContext';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Database, RotateCcw } from 'lucide-react';
import { 
  fetchBackupsList, 
  createServerBackup, 
  restoreServerBackup 
} from '../services/api';
import { BackupItem, MainView } from '../types';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { ModalMeshBackground } from './ModalMeshBackground';

interface BackupContentProps {
  onRestored: () => void;
  onDone?: () => void;
  mainView?: MainView;
}

export const BackupContent: React.FC<BackupContentProps> = ({ onRestored, onDone, mainView = 'database' }) => {
  const { t } = useTranslation();
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    const list = await fetchBackupsList();
    setBackups(list);
  };

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      await createServerBackup();
      await loadBackups();
    } finally {
      setIsCreating(false);
    }
  };

  // Inline two-step confirmation (window.confirm blocks the UI and is
  // silently refused inside sandboxed/embedded contexts).
  const [pendingRestore, setPendingRestore] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const handleRestore = async (fileName: string) => {
    setIsRestoring(true);
    try {
      await restoreServerBackup(fileName);
      onRestored();
      onDone?.();
    } finally {
      setIsRestoring(false);
      setPendingRestore(null);
    }
  };

  return (
    <div className="space-y-6 text-[#fffcef]" data-lenis-prevent>
      <div className="flex flex-col">
        <div className="flex justify-between items-center border-b border-[#fffcef]/30 pb-4 mb-6">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-[#fffcef]">
              {t('localSnapshots')}
            </span>
            <p className="text-xs font-mono text-[#fffcef]/75 mt-0.5">{t('backupDesc')}</p>
          </div>
          <button 
            type="button"
            onClick={handleCreate} 
            disabled={isCreating}
            className={`flex items-center gap-2 px-4 py-2 bg-[#fffcef] ${sectionActiveTextColor} font-mono text-xs uppercase font-bold tracking-[0.15em] border border-[#fffcef] hover:bg-[#fffcef]/90 transition-opacity disabled:opacity-50 active:scale-95 shadow-sm`}
          >
            <Plus size={14} />
            <span>{isCreating ? t('creating') : t('createSnapshot')}</span>
          </button>
        </div>

        <div className="space-y-2.5 min-h-[160px]">
          {backups.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 border border-dashed border-[#fffcef]/40 text-center text-[#fffcef]/70">
              <Database size={28} className="mb-2 text-[#fffcef]" />
              <p className="text-xs font-bold uppercase tracking-wider text-[#fffcef]">{t('noSnapshotsAvailable')}</p>
            </div>
          ) : (
            backups.map(bk => (
              <div 
                key={bk.fileName} 
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#fffcef] font-mono">{new Date(bk.createdAt).toLocaleString()}</p>
                  <p className="text-xs font-mono text-[#fffcef]/75 mt-0.5">{bk.itemCount} {t('entriesCount')} ({bk.fileName})</p>
                </div>
                {pendingRestore === bk.fileName ? (
                  <div className="flex flex-col sm:items-end gap-2 sm:max-w-[55%]" role="alertdialog" aria-label={t('restore')}>
                    <p className="text-xs font-mono text-[#fffcef] sm:text-right">{t('confirmRestore')}</p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingRestore(null)}
                        disabled={isRestoring}
                        className="px-3.5 py-1.5 border border-[#fffcef]/50 bg-transparent hover:bg-[#fffcef]/20 text-[#fffcef] font-mono text-xs font-bold uppercase tracking-[0.15em] transition-colors active:scale-95 disabled:opacity-50"
                      >
                        {t('cancel')}
                      </button>
                      <button
                        type="button"
                        autoFocus
                        onClick={() => handleRestore(bk.fileName)}
                        disabled={isRestoring}
                        className={`flex items-center gap-1.5 px-3.5 py-1.5 border border-[#fffcef] bg-[#fffcef] ${sectionActiveTextColor} font-mono text-xs font-bold uppercase tracking-[0.15em] hover:bg-[#fffcef]/90 transition-opacity active:scale-95 disabled:opacity-50`}
                      >
                        <RotateCcw size={12} className={isRestoring ? 'animate-spin' : ''} />
                        <span>{t('restore')}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPendingRestore(bk.fileName)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 border border-[#fffcef]/50 bg-black/20 hover:bg-[#fffcef]/20 text-[#fffcef] font-mono text-xs font-bold uppercase tracking-[0.15em] transition-colors active:scale-95"
                    >
                      <RotateCcw size={12} />
                      <span>{t('restore')}</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="pt-6 border-t border-[#fffcef]/30">
        <p className="text-xs font-mono text-[#fffcef]/75 text-center">
          {t('restoreFooterInfo')}
        </p>
      </div>
    </div>
  );
};

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestored: () => void;
  mainView?: MainView;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose, onRestored, mainView = 'database' }) => {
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
            className="w-full max-w-2xl bg-transparent shadow-2xl border border-[#fffcef] rounded-none overflow-hidden flex flex-col my-auto relative max-h-[92vh] text-[#fffcef]"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMeshBackground view={mainView} />

            {/* Modal Header Bar */}
            <div className="h-12 border-b border-[#fffcef] px-6 sm:px-8 flex items-center justify-between bg-[#fffcef]/10 backdrop-blur shrink-0 relative z-10">
              <div className="flex items-center gap-2">
                <Database size={14} className="text-[#fffcef]" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#fffcef]">
                  {t('archiveBackups')}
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
            <div className="p-6 sm:p-8 overflow-y-auto flex-1 min-h-0 relative z-10" data-lenis-prevent>
              <BackupContent onRestored={onRestored} onDone={onClose} mainView={mainView} />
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


