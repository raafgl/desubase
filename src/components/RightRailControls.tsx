import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Save, Menu, ChevronLeft, ChevronRight, X, Download, Upload, Database, BarChart3, Palette, Trash2, Sparkles, Wand2 } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { MainView } from '../types';
import { RailMeshBackground } from './RailMeshBackground';

interface RightRailControlsProps {
  isExpanded: boolean;
  onToggleExpand: () => void;
  mainView?: MainView;
  onForceSave: () => void;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  isDisabled?: boolean;
  showPages?: boolean;
  onOpenExport: () => void;
  onOpenImport: () => void;
  onOpenBackup: () => void;
  onOpenMaintenance: () => void;
  onOpenStats: () => void;
  onOpenStyle: () => void;
  onOpenDeleteAll: () => void;
  accentColor?: string;
}

export const RightRailControls: React.FC<RightRailControlsProps> = ({
  isExpanded,
  onToggleExpand,
  mainView = 'database',
  onForceSave,
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  isDisabled = false,
  showPages = true,
  onOpenExport,
  onOpenImport,
  onOpenBackup,
  onOpenMaintenance,
  onOpenStats,
  onOpenStyle,
  onOpenDeleteAll
}) => {
  const { t } = useTranslation();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleAction = (callback: () => void) => {
    callback();
  };

  return (
    <>
      {/* Mobile/Tablet Backdrop Overlay when menu drawer is expanded */}
      <AnimatePresence>
        {isExpanded && !isDesktop && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.5, 0, 0.25, 1] }}
            onClick={onToggleExpand}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            aria-label={t('close')}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ 
          width: isDesktop ? (isExpanded ? 320 : 72) : 320,
          x: isDesktop ? 0 : (isExpanded ? 0 : 320)
        }}
        transition={{ ease: [0.5, 0, 0.25, 1], duration: 0.75 }}
        className="fixed top-0 right-0 h-screen z-50 border-l border-[#fffcef] bg-transparent overflow-hidden flex flex-col shadow-2xl lg:shadow-none text-[#fffcef]"
      >
        {/* Opaque Rail Mesh matching the global background scale, orbs, and noise */}
        <RailMeshBackground view={mainView} isExpanded={isExpanded} side="right" />

        <div className="w-[320px] h-full flex flex-col shrink-0 absolute right-0 z-10">
          
          {/* 1. Menu Button FIRST */}
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? t('collapseMenu') || 'Collapse Menu' : t('expandMenu') || 'Expand Menu'}
            className={`w-[320px] h-[72px] flex items-center justify-between px-6 border-b border-[#fffcef] transition-colors duration-200 shrink-0 outline-none ${
              isExpanded
                ? 'bg-[#fffcef]/20 text-[#fffcef]'
                : 'text-[#fffcef] hover:bg-[#fffcef]/15'
            }`}
          >
            {isExpanded ? (
              <X size={18} strokeWidth={2.2} className="shrink-0 opacity-80 hover:opacity-100" />
            ) : (
              <div />
            )}
            <div className="flex items-center">
              <span className={`mr-5 text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-opacity duration-200 ${isExpanded ? 'opacity-100' : 'opacity-0'}`}>
                {t('menu')}
              </span>
              <Menu size={20} strokeWidth={2} className="shrink-0" />
            </div>
          </button>

        {/* 2. Save Button SECOND */}
        <button
          type="button"
          onClick={onForceSave}
          className="w-[320px] h-[72px] flex flex-row-reverse items-center justify-start pr-[26px] border-b border-[#fffcef] text-[#fffcef] hover:bg-[#fffcef]/15 transition-colors duration-200 shrink-0 outline-none"
        >
          <Save size={20} strokeWidth={2} className="shrink-0" />
          <span className={`mr-5 text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap transition-opacity duration-200 ${isExpanded ? 'opacity-100' : 'opacity-0'}`}>
            {t('save')}
          </span>
        </button>

        {/* Content Area */}
        <div className="relative flex-1 w-full overflow-hidden">
          
          {/* Collapsed State: PAGES */}
          <motion.div
            animate={{ opacity: isExpanded ? 0 : 1 }}
            transition={{ duration: 0.2 }}
            className={`absolute inset-y-0 right-0 w-[72px] flex flex-col items-center py-4 ${isExpanded ? 'pointer-events-none' : ''}`}
          >
            <AnimatePresence>
              {showPages && totalPages > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isDisabled ? 0.3 : 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.5, ease: [0.5, 0, 0.25, 1] } }}
                  transition={{ duration: 0.5, ease: [0.5, 0, 0.25, 1] }}
                  className={`flex flex-col w-full flex-1 min-h-0 h-full ${isDisabled ? 'pointer-events-none' : ''}`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#fffcef] mb-2 text-center truncate shrink-0 px-1">
                    {t('pages')}
                  </div>
                  
                  <div className="flex-1 min-h-0 flex flex-col space-y-0.5 overflow-y-auto no-scrollbar w-full" data-lenis-prevent>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                      const isCurrent = currentPage === pageNum;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => onPageChange && onPageChange(pageNum)}
                          className={`group flex items-center justify-center py-2 px-0 rounded-none text-xs tracking-tight transition-colors text-center w-full shrink-0 ${
                            isCurrent
                              ? `bg-[#fffcef] ${sectionActiveTextColor} font-bold`
                              : 'text-[#fffcef]/70 font-medium hover:text-[#fffcef] hover:bg-[#fffcef]/15'
                          }`}
                        >
                          <span className="tabular-nums font-mono text-[11px] text-center w-full">
                            {pageNum}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex flex-col items-center w-full border-t border-[#fffcef] mt-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPageChange && onPageChange(Math.max(currentPage - 1, 1))}
                        disabled={currentPage === 1}
                        className="w-full flex justify-center py-3 rounded-none bg-transparent hover:bg-[#fffcef]/15 disabled:opacity-30 disabled:pointer-events-none transition-colors text-[#fffcef] border-b border-[#fffcef]"
                        title={t('previous')}
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPageChange && onPageChange(Math.min(currentPage + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="w-full flex justify-center py-3 rounded-none bg-transparent hover:bg-[#fffcef]/15 disabled:opacity-30 disabled:pointer-events-none transition-colors text-[#fffcef]"
                        title={t('next')}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Expanded State: Menu Options */}
          <motion.div
            animate={{ opacity: isExpanded ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className={`absolute inset-0 w-[320px] p-0 flex flex-col overflow-y-auto no-scrollbar ${!isExpanded ? 'pointer-events-none' : ''}`}
            data-lenis-prevent
          >
            <div className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#fffcef] border-b border-[#fffcef] shrink-0">
              {t('systemAndPreferences')}
            </div>
            
            <div className="flex flex-col flex-1">
              <button onClick={() => handleAction(onOpenExport)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#fffcef]/15 transition-colors text-left group border-none outline-none">
                <div className="text-[#fffcef]/80 group-hover:text-[#fffcef] transition-colors shrink-0"><Download size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-[#fffcef] truncate">{t('exportData')}</div>
                  <div className="text-[11px] text-[#fffcef]/70 truncate">{t('downloadJson')}</div>
                </div>
              </button>
              
              <button onClick={() => handleAction(onOpenImport)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#fffcef]/15 transition-colors text-left group border-none outline-none">
                <div className="text-[#fffcef]/80 group-hover:text-[#fffcef] transition-colors shrink-0"><Upload size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-[#fffcef] truncate">{t('importData')}</div>
                  <div className="text-[11px] text-[#fffcef]/70 truncate">{t('uploadJson')}</div>
                </div>
              </button>
              
              <button onClick={() => handleAction(onOpenBackup)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#fffcef]/15 transition-colors text-left group border-none outline-none">
                <div className="text-[#fffcef]/80 group-hover:text-[#fffcef] transition-colors shrink-0"><Database size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-[#fffcef] truncate">{t('manageBackups')}</div>
                  <div className="text-[11px] text-[#fffcef]/70 truncate">{t('createRestoreBackups')}</div>
                </div>
              </button>

              <button onClick={() => handleAction(onOpenMaintenance)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#fffcef]/15 transition-colors text-left group border-b border-[#fffcef] outline-none">
                <div className="text-[#fffcef]/80 group-hover:text-[#fffcef] transition-colors shrink-0"><Wand2 size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-[#fffcef] truncate">{t('databaseMaintenanceMenu')}</div>
                  <div className="text-[11px] text-[#fffcef]/70 truncate">{t('databaseMaintenanceDesc')}</div>
                </div>
              </button>

              <button onClick={() => handleAction(onOpenStats)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#fffcef]/15 transition-colors text-left group border-none outline-none">
                <div className="text-[#fffcef]/80 group-hover:text-[#fffcef] transition-colors shrink-0"><BarChart3 size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-[#fffcef] truncate">{t('collectionStats')}</div>
                  <div className="text-[11px] text-[#fffcef]/70 truncate">{t('viewAnalytics')}</div>
                </div>
              </button>
              
              <button onClick={() => handleAction(onOpenStyle)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#fffcef]/15 transition-colors text-left group border-b border-[#fffcef] outline-none">
                <div className="text-[#fffcef]/80 group-hover:text-[#fffcef] transition-colors shrink-0"><Palette size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-[#fffcef] truncate">{t('styleAndTheme')}</div>
                  <div className="text-[11px] text-[#fffcef]/70 truncate">{t('customizeAppearance')}</div>
                </div>
              </button>
              
              <button onClick={() => handleAction(onOpenDeleteAll)} className="w-full flex items-center gap-4 px-6 py-4 hover:bg-[#fffcef]/15 transition-colors text-left group border-none outline-none">
                <div className="text-[#fffcef]/80 group-hover:text-[#fffcef] transition-colors shrink-0"><Trash2 size={20} strokeWidth={1.5} /></div>
                <div className="overflow-hidden">
                  <div className="text-sm font-medium text-[#fffcef] truncate">{t('deleteAll')}</div>
                  <div className="text-[11px] text-[#fffcef]/70 truncate">{t('dangerZone')}</div>
                </div>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
      </motion.aside>
    </>
  );
};
