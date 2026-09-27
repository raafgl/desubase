import { useTranslation } from '../context/LanguageContext';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Wand2, Users, Check, Loader2, Sparkles, Database } from 'lucide-react';
import { 
  normalizeAuthorsInDatabase, 
  checkUnnormalizedAuthorsCount 
} from '../services/api';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface MaintenanceContentProps {
  onUpdated: () => void;
  onDone?: () => void;
}

export const MaintenanceContent: React.FC<MaintenanceContentProps> = ({ onUpdated }) => {
  const { t } = useTranslation();
  const [unnormalizedInfo, setUnnormalizedInfo] = useState<{
    count: number;
    examples: { title: string; current: string; proposed: string }[];
  }>({ count: 0, examples: [] });
  const [isChecking, setIsChecking] = useState(true);
  const [isNormalizing, setIsNormalizing] = useState(false);
  const [normalizedSuccessCount, setNormalizedSuccessCount] = useState<number | null>(null);

  useEffect(() => {
    checkAuthors();
  }, []);

  const checkAuthors = async () => {
    setIsChecking(true);
    try {
      const res = await checkUnnormalizedAuthorsCount();
      setUnnormalizedInfo(res);
    } finally {
      setIsChecking(false);
    }
  };

  const handleNormalize = async () => {
    setIsNormalizing(true);
    try {
      const res = await normalizeAuthorsInDatabase();
      setNormalizedSuccessCount(res.updatedCount);
      await checkAuthors();
      onUpdated();
    } finally {
      setIsNormalizing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview header */}
      <div className="p-4 border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 flex items-start gap-3">
        <Database size={18} className="text-red-600 dark:text-red-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
            {t('databaseMaintenanceMenu')}
          </h4>
          <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
            {t('databaseMaintenanceDesc')}
          </p>
        </div>
      </div>

      {/* Normalize Authors Card */}
      <div className="border border-neutral-300 dark:border-neutral-800 bg-white/40 dark:bg-neutral-900/30 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-neutral-500 shrink-0" />
              <p className="text-sm font-bold uppercase tracking-wide text-neutral-900 dark:text-neutral-100">
                {t('normalizeAuthors')}
              </p>
            </div>
            <p className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
              {t('normalizeAuthorsDesc')}
            </p>
          </div>

          <button
            type="button"
            onClick={handleNormalize}
            disabled={isNormalizing || isChecking || unnormalizedInfo.count === 0}
            className={`flex items-center justify-center gap-2 px-5 py-2.5 border font-mono text-xs uppercase font-bold tracking-[0.15em] shrink-0 transition-colors ${
              unnormalizedInfo.count > 0 && !isNormalizing
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:opacity-90 cursor-pointer active:scale-95'
                : 'border-neutral-300 dark:border-neutral-800 text-neutral-400 dark:text-neutral-600 bg-transparent cursor-not-allowed opacity-50'
            }`}
          >
            {isNormalizing ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>{t('normalizing')}</span>
              </>
            ) : (
              <>
                <Wand2 size={13} />
                <span>{t('normalizeNow')}</span>
              </>
            )}
          </button>
        </div>

        {/* Status / Breakdown */}
        {isChecking ? (
          <div className="flex items-center gap-2 text-xs font-mono text-neutral-400 py-2">
            <Loader2 size={13} className="animate-spin" />
            <span>{t('scanningAuthors')}</span>
          </div>
        ) : unnormalizedInfo.count > 0 ? (
          <div className="space-y-2 text-xs font-mono text-purple-700 dark:text-purple-300 bg-purple-500/10 p-3.5 border border-purple-500/25">
            <div className="flex items-center justify-between">
              <span className="font-bold">
                {unnormalizedInfo.count} {t('unnormalizedFound')}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 border border-purple-500/40 uppercase font-semibold">
                {t('requiresFix')}
              </span>
            </div>

            <p className="text-[11px] opacity-80 pt-1">
              {t('detectedExamples')}
            </p>
            <div className="divide-y divide-purple-500/20 max-h-48 overflow-y-auto pr-1">
              {unnormalizedInfo.examples.map((ex, i) => (
                <div key={i} className="py-2 text-[11px] flex flex-col gap-0.5">
                  <span className="font-bold text-neutral-900 dark:text-neutral-100 truncate">
                    {ex.title}
                  </span>
                  <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400 font-mono text-[10px]">
                    <span className="line-through text-red-500 dark:text-red-400 truncate max-w-[45%]">
                      {ex.current}
                    </span>
                    <span>&rarr;</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold truncate max-w-[45%]">
                      {ex.proposed}
                    </span>
                  </div>
                </div>
              ))}
              {unnormalizedInfo.examples.length > 3 && (
                <div className="pt-1.5 text-[10px] opacity-75 text-right">
                  +{unnormalizedInfo.examples.length - 3} {t('more')}
                </div>
              )}
            </div>
          </div>
        ) : normalizedSuccessCount !== null ? (
          <div className="p-3 border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-mono flex items-center gap-2">
            <Check size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              {normalizedSuccessCount} {t('authorsNormalizedSuccess')}
            </span>
          </div>
        ) : (
          <div className="p-3 border border-neutral-300 dark:border-neutral-800 bg-neutral-100/50 dark:bg-neutral-900/40 text-neutral-700 dark:text-neutral-300 text-xs font-mono flex items-center gap-2">
            <Check size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{t('allAuthorsNormalized')}</span>
          </div>
        )}
      </div>

      <div className="pt-2 text-center">
        <p className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 flex items-center justify-center gap-1.5">
          <Sparkles size={12} className="text-neutral-400" />
          {t('maintenanceFooter')}
        </p>
      </div>
    </div>
  );
};

interface MaintenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({ 
  isOpen, 
  onClose, 
  onUpdated 
}) => {
  const modalRef = useFocusTrap(isOpen);
  const { t } = useTranslation();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="maintenance-modal-title"
        >
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-neutral-950/40 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div 
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-xl border border-neutral-300 dark:border-neutral-800 bg-[#F5F5F3] dark:bg-[#0C0C0C] p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-300 dark:border-neutral-800 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <Wand2 size={20} className="text-red-600 dark:text-red-500" />
                <h3 id="maintenance-modal-title" className="text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100 uppercase">
                  {t('databaseMaintenanceMenu')}
                </h3>
              </div>
              <button 
                onClick={onClose}
                aria-label={t('close')}
                className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer p-1"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <MaintenanceContent onUpdated={onUpdated} onDone={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
