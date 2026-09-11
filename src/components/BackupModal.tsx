import { useTranslation } from '../context/LanguageContext';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Plus, Database, RotateCcw } from 'lucide-react';
import { fetchBackupsList, createServerBackup, restoreServerBackup } from '../services/api';
import { BackupItem } from '../types';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface BackupContentProps {
  onRestored: () => void;
  onDone?: () => void;
}

export const BackupContent: React.FC<BackupContentProps> = ({ onRestored, onDone }) => {
  const { t } = useTranslation();
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [isCreating, setIsCreating] = useState(false);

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

  const handleRestore = async (fileName: string) => {
    if (confirm(t('confirmRestore'))) {
      await restoreServerBackup(fileName);
      onRestored();
      onDone?.();
    }
  };

  return (
    <div className="space-y-6" data-lenis-prevent>
      <div className="flex flex-col">
        <div className="flex justify-between items-center border-b border-neutral-300/70 dark:border-neutral-800 pb-4 mb-6">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] font-bold text-neutral-700 dark:text-neutral-300">
              {t('localSnapshots')}
            </span>
            <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 mt-0.5">Automated and manual database snapshots stored locally.</p>
          </div>
          <button 
            type="button"
            onClick={handleCreate} 
            disabled={isCreating}
            className="flex items-center gap-2 px-4 py-2 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 font-mono text-xs uppercase font-bold tracking-[0.15em] hover:opacity-90 transition-opacity disabled:opacity-50 active:scale-95"
          >
            <Plus size={14} />
            <span>{isCreating ? t('creating') : t('createSnapshot')}</span>
          </button>
        </div>

        <div className="space-y-2.5 min-h-[160px]">
          {backups.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 border border-dashed border-neutral-300 dark:border-neutral-800 text-center text-neutral-400">
              <Database size={28} className="mb-2 opacity-40 text-red-600 dark:text-red-500" />
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">{t('noSnapshotsAvailable')}</p>
              <p className="text-xs font-mono mt-1 text-neutral-500">Click "Create Snapshot" above to generate a new backup point.</p>
            </div>
          ) : (
            backups.map(bk => (
              <div 
                key={bk.fileName} 
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-neutral-900 dark:text-neutral-100 font-mono">{new Date(bk.createdAt).toLocaleString()}</p>
                  <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 mt-0.5">{bk.itemCount} {t('entriesCount')} ({bk.fileName})</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button 
                    type="button"
                    onClick={() => handleRestore(bk.fileName)} 
                    className="flex items-center gap-1.5 px-3.5 py-1.5 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-mono text-xs font-bold uppercase tracking-[0.15em] transition-colors active:scale-95"
                  >
                    <RotateCcw size={12} />
                    <span>{t('restore')}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="pt-6 border-t border-neutral-300/70 dark:border-neutral-800">
        <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400 text-center">
          Restoring a snapshot safely updates your collection to match the exact point in time.
        </p>
      </div>
    </div>
  );
};

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestored: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose, onRestored }) => {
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
            className="w-full max-w-2xl bg-[#F5F5F3] dark:bg-[#0C0C0C] shadow-2xl border border-neutral-300 dark:border-neutral-800 rounded-none overflow-hidden flex flex-col my-auto relative max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Bar */}
            <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-6 sm:px-8 flex items-center justify-between bg-[#EBEBE9]/60 dark:bg-[#121212]/60 backdrop-blur shrink-0">
              <div className="flex items-center gap-2">
                <Database size={14} className="text-red-600 dark:text-red-500" />
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-neutral-900 dark:text-neutral-100">
                  {t('archiveBackups')}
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
            <div className="p-6 sm:p-8 overflow-y-auto flex-1 min-h-0" data-lenis-prevent>
              <BackupContent onRestored={onRestored} onDone={onClose} />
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


