import { useTranslation } from '../context/LanguageContext';
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Wand2, Users, Check, Loader2, Sparkles, Database } from 'lucide-react';
import { 
  normalizeAuthorsInDatabase, 
  checkUnnormalizedAuthorsCount 
} from '../services/api';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { MainView } from '../types';
import { ModalMeshBackground } from './ModalMeshBackground';

interface MaintenanceContentProps {
  onUpdated: () => void;
  onDone?: () => void;
  mainView?: MainView;
}

export const MaintenanceContent: React.FC<MaintenanceContentProps> = ({ onUpdated, onDone, mainView = 'database' }) => {
  const { t } = useTranslation();
  const [unnormalizedInfo, setUnnormalizedInfo] = useState<{
    count: number;
    examples: { title: string; current: string; proposed: string }[];
  }>({ count: 0, examples: [] });
  const [isChecking, setIsChecking] = useState(true);
  const [isNormalizing, setIsNormalizing] = useState(false);
  const [normalizedSuccessCount, setNormalizedSuccessCount] = useState<number | null>(null);

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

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
    <div className="space-y-6 text-[#fffcef]">
      {/* Overview header */}
      <div className="p-4 border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm flex items-start gap-3">
        <Database size={18} className="text-[#fffcef] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#fffcef]">
            {t('databaseMaintenanceMenu')}
          </h4>
          <p className="text-xs font-mono text-[#fffcef]/75">
            {t('databaseMaintenanceDesc')}
          </p>
        </div>
      </div>

      {/* Normalize Authors Card */}
      <div className="border border-[#fffcef]/40 bg-[#fffcef]/10 backdrop-blur-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-[#fffcef] shrink-0" />
              <p className="text-sm font-bold uppercase tracking-wide text-[#fffcef]">
                {t('normalizeAuthors')}
              </p>
            </div>
            <p className="text-xs font-mono text-[#fffcef]/75">
              {t('normalizeAuthorsDesc')}
            </p>
          </div>

          <button
            type="button"
            onClick={handleNormalize}
            disabled={isNormalizing || isChecking || unnormalizedInfo.count === 0}
            className={`flex items-center justify-center gap-2 px-5 py-2.5 border font-mono text-xs uppercase font-bold tracking-[0.15em] shrink-0 transition-all ${
              unnormalizedInfo.count > 0 && !isNormalizing
                ? `bg-[#fffcef] ${sectionActiveTextColor} border-[#fffcef] hover:bg-[#fffcef]/90 cursor-pointer active:scale-95 shadow-sm`
                : 'border-[#fffcef]/30 text-[#fffcef]/50 bg-black/20 cursor-not-allowed opacity-50'
            }`}
          >
            {isNormalizing ? (
              <>
                <Loader2 size={13} className="animate-spin text-inherit" />
                <span>{t('normalizing')}</span>
              </>
            ) : (
              <>
                <Wand2 size={13} className="text-inherit" />
                <span>{t('normalizeNow')}</span>
              </>
            )}
          </button>
        </div>

        {/* Status / Breakdown */}
        {isChecking ? (
          <div className="flex items-center gap-2 text-xs font-mono text-[#fffcef]/75 py-2">
            <Loader2 size={13} className="animate-spin text-[#fffcef]" />
            <span>{t('scanningAuthors')}</span>
          </div>
        ) : unnormalizedInfo.count > 0 ? (
          <div className="space-y-2 text-xs font-mono text-[#fffcef] bg-black/25 p-3.5 border border-[#fffcef]/40">
            <div className="flex items-center justify-between">
              <span className="font-bold">
                {unnormalizedInfo.count} {t('unnormalizedFound')}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 border border-[#fffcef]/60 uppercase font-semibold">
                {t('requiresFix')}
              </span>
            </div>

            <p className="text-[11px] text-[#fffcef]/80 pt-1">
              {t('detectedExamples')}
            </p>
            <div className="divide-y divide-[#fffcef]/20 max-h-48 overflow-y-auto pr-1">
              {unnormalizedInfo.examples.map((ex, i) => (
                <div key={i} className="py-2 text-[11px] flex flex-col gap-0.5">
                  <span className="font-bold text-[#fffcef] truncate">
                    {ex.title}
                  </span>
                  <div className="flex items-center gap-2 text-[#fffcef]/75 font-mono text-[10px]">
                    <span className="line-through opacity-70 truncate max-w-[45%]">
                      {ex.current}
                    </span>
                    <span>&rarr;</span>
                    <span className="font-semibold underline underline-offset-2 truncate max-w-[45%]">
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
          <div className="p-3 border border-[#fffcef]/50 bg-[#fffcef]/15 text-[#fffcef] text-xs font-mono flex items-center gap-2">
            <Check size={15} className="shrink-0 text-[#fffcef]" />
            <span>
              {normalizedSuccessCount} {t('authorsNormalizedSuccess')}
            </span>
          </div>
        ) : (
          <div className="p-3 border border-[#fffcef]/40 bg-[#fffcef]/10 text-[#fffcef] text-xs font-mono flex items-center gap-2">
            <Check size={15} className="shrink-0 text-[#fffcef]" />
            <span>{t('allAuthorsNormalized')}</span>
          </div>
        )}
      </div>

      <div className="pt-2 text-center">
        <p className="text-[11px] font-mono text-[#fffcef]/75 flex items-center justify-center gap-1.5">
          <Sparkles size={12} className="text-[#fffcef]" />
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
  mainView?: MainView;
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({ 
  isOpen, 
  onClose, 
  onUpdated,
  mainView = 'database'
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
            className="relative w-full max-w-xl border border-[#fffcef] bg-transparent p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto text-[#fffcef] overflow-hidden"
          >
            <ModalMeshBackground view={mainView} />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#fffcef] pb-4 mb-6 relative z-10">
              <div className="flex items-center gap-3">
                <Wand2 size={20} className="text-[#fffcef]" />
                <h3 id="maintenance-modal-title" className="text-lg font-bold tracking-tight text-[#fffcef] uppercase">
                  {t('databaseMaintenanceMenu')}
                </h3>
              </div>
              <button 
                onClick={onClose}
                aria-label={t('close')}
                className="text-[#fffcef] hover:opacity-70 transition-opacity cursor-pointer p-1"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="relative z-10">
              <MaintenanceContent onUpdated={onUpdated} onDone={onClose} mainView={mainView} />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
