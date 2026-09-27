import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Lenis from 'lenis';
import { Manga, MangaFilter, ViewMode, MainView, ToastMessage, UiStylePreset, FontPreset, GridColumns } from './types';
import { fetchAllMangas, saveManga, deleteManga, deleteAllMangas, forceSaveNow } from './services/api';

import { FloatingNav } from './components/FloatingNav';
import { LeftRailControls } from './components/LeftRailControls';
import { RightRailControls } from './components/RightRailControls';
import { MangaGrid } from './components/MangaGrid';
import { MangaList } from './components/MangaList';
import { AddView } from './components/AddView';
import { SearchView } from './components/SearchView';
import { AddEditModal } from './components/AddEditModal';
import { StyleModal } from './components/StyleModal';
import { ExportModal } from './components/ExportModal';
import { ImportModal } from './components/ImportModal';
import { BackupModal } from './components/BackupModal';
import { MaintenanceModal } from './components/MaintenanceModal';
import { StatsModal } from './components/StatsModal';
import { DeleteAllModal } from './components/DeleteAllModal';
import { MangaDetailModal } from './components/MangaDetailModal';
import { Toast } from './components/Toast';
import { ConfirmModal } from './components/ConfirmModal';
import { Segment } from './components/QuickNavSidebar';
import { parseAuthorsString } from './components/AuthorsInput';
import { useTranslation } from './context/LanguageContext';
import { SlidersHorizontal, LayoutGrid, LayoutList, Menu } from 'lucide-react';

// Pre-instantiated collator for high-performance sorting without GC churn
const stringCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export default function App() {
  const { t } = useTranslation();
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Main 3-Item Navigation: 'add' | 'database' | 'search'
  const [mainView, setMainView] = useState<MainView>('database');

  // Database View Mode: 'grid' | 'list'
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return (localStorage.getItem('manga_db_view_mode') as ViewMode) || 'grid';
  });

  // Visual UI Style & Font Preset System
  const [uiStyle, setUiStyle] = useState<UiStylePreset>(() => {
    return (localStorage.getItem('manga_db_ui_style') as UiStylePreset) || 'modular';
  });

  const [fontPreset, setFontPreset] = useState<FontPreset>(() => {
    return (localStorage.getItem('manga_db_font_preset') as FontPreset) || 'plus-jakarta';
  });

  // Filter & Sorting state
  const [filter, setFilter] = useState<MangaFilter>({
    searchQuery: '',
    sortField: 'score',
    sortOrder: 'desc'
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number | 'all'>(() => {
    const saved = localStorage.getItem('manga_db_items_per_page');
    if (saved === 'all') return 'all';
    return saved ? parseInt(saved, 10) : 48; // default to 48
  });

  // Grid columns per row (5 to 8)
  const [gridColumns, setGridColumns] = useState<GridColumns>(() => {
    const saved = localStorage.getItem('manga_db_grid_columns');
    const num = saved ? parseInt(saved, 10) : 5;
    return (num >= 5 && num <= 8 ? num : 5) as GridColumns;
  });

  const handleGridColumnsChange = (cols: GridColumns) => {
    setGridColumns(cols);
    localStorage.setItem('manga_db_grid_columns', cols.toString());
  };

  const [pendingScrollKey, setPendingScrollKey] = useState<string | null>(null);

  // Transition Lock (Prevents clicks and hovers during view transitions)
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    setIsTransitioning(true);
    const timer = setTimeout(() => {
      setIsTransitioning(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [viewMode, mainView, currentPage, filter.sortField, filter.sortOrder]);

  // Drawers and Modals visibility
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);

  useEffect(() => {
    if (mainView !== 'database') {
      setIsFilterDrawerOpen(false);
    }
  }, [mainView]);

  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [editingManga, setEditingManga] = useState<Manga | null>(null);
  const [selectedManga, setSelectedManga] = useState<Manga | null>(null);
  const [deletingManga, setDeletingManga] = useState<Manga | null>(null);
  const [isDeleteAllOpen, setIsDeleteAllOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isMaintenanceOpen, setIsMaintenanceOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  // Toast System
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({
      id: Date.now().toString(),
      message,
      type,
      timestamp: new Date().toLocaleTimeString()
    });
  };

  // Accent Color
  const [accentColor, setAccentColor] = useState<string>(() => {
    return localStorage.getItem('manga_db_accent_color') || '#dc2626';
  });

  useEffect(() => {
    document.documentElement.style.setProperty('--accent-color', accentColor);
    localStorage.setItem('manga_db_accent_color', accentColor);
  }, [accentColor]);

  // Sync UI style & font attributes to HTML root
  useEffect(() => {
    document.documentElement.setAttribute('data-ui-style', uiStyle);
    localStorage.setItem('manga_db_ui_style', uiStyle);
  }, [uiStyle]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font', fontPreset);
    localStorage.setItem('manga_db_font_preset', fontPreset);
  }, [fontPreset]);

  // Load Data
  const loadData = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAllMangas();
      setMangas(data);
    } catch (e) {
      showToast(t('errorLoadingCollection'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const savedTheme = localStorage.getItem('manga_db_theme');
    if (savedTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const lenisRef = useRef<Lenis | null>(null);
  const isInitialMount = useRef(true);
  const prevPageRef = useRef(currentPage);

  // Lenis smooth scrolling
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      prevent: (node) => {
        if (!node) return false;
        const el = node as HTMLElement;
        return Boolean(
          el.hasAttribute?.('data-lenis-prevent') ||
          el.closest?.('[data-lenis-prevent]') ||
          el.closest?.('.overflow-y-auto') ||
          el.closest?.('.fixed') ||
          document.body.style.overflow === 'hidden'
        );
      }
    });

    lenisRef.current = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Lock body scroll and stop Lenis when drawers or modals are open
  const isAnyDrawerOrModalOpen = Boolean(
    isFilterDrawerOpen ||
    isMenuDrawerOpen ||
    isAddEditOpen ||
    isStyleModalOpen ||
    isBackupOpen ||
    isMaintenanceOpen ||
    isImportOpen ||
    isExportOpen ||
    isDeleteAllOpen ||
    isStatsOpen ||
    selectedManga ||
    deletingManga
  );

  useEffect(() => {
    if (isAnyDrawerOrModalOpen) {
      document.body.style.overflow = 'hidden';
      lenisRef.current?.stop();
    } else {
      document.body.style.overflow = '';
      lenisRef.current?.start();
    }
    return () => {
      document.body.style.overflow = '';
      lenisRef.current?.start();
    };
  }, [isAnyDrawerOrModalOpen]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  // Smooth scroll to top when changing pages
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      prevPageRef.current = currentPage;
      return;
    }

    if (prevPageRef.current !== currentPage) {
      prevPageRef.current = currentPage;

      // If pendingScrollKey exists from quick nav segment clicking, that takes precedence
      if (pendingScrollKey) return;

      // Smooth eased scroll to top
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, {
          duration: 1.2,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          immediate: false
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, [currentPage, pendingScrollKey]);

  useEffect(() => {
    if (!pendingScrollKey) return;
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      const el = document.getElementById(pendingScrollKey);
      if (el) {
        if (lenisRef.current) {
          lenisRef.current.scrollTo(el, {
            offset: -110,
            duration: 1.2,
            easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            immediate: false
          });
        } else {
          const yOffset = -110;
          const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
        setPendingScrollKey(null);
        clearInterval(interval);
      } else if (attempts > 12) {
        setPendingScrollKey(null);
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [currentPage, pendingScrollKey]);

  const handleSegmentClick = (segment: Segment) => {
    if (segment.page && segment.page !== currentPage) {
      setCurrentPage(segment.page);
    }
    setPendingScrollKey(segment.key);
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('manga_db_view_mode', mode);
  };

  const handleResetFilter = useCallback(() => {
    setFilter({
      searchQuery: '',
      sortField: 'score',
      sortOrder: 'desc'
    });
  }, []);

  // Unique publishers from collection for autocompletion
  const availablePublishers = useMemo(() => {
    const set = new Set<string>();
    mangas.forEach((m) => {
      if (m.publisher && m.publisher.trim()) {
        set.add(m.publisher.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [mangas]);

  // Unique individual authors from collection for autocompletion
  const availableAuthors = useMemo(() => {
    const set = new Set<string>();
    mangas.forEach((m) => {
      if (m.authors && m.authors.trim()) {
        const parts = parseAuthorsString(m.authors);
        parts.forEach((p) => {
          const trimmed = p.trim();
          if (trimmed) set.add(trimmed);
        });
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [mangas]);

  // Filtered and Sorted Mangas for Database View
  const filteredAndSortedMangas = useMemo(() => {
    let result = [...mangas];

    // 1. Text Search (if set in filter)
    if (filter.searchQuery.trim()) {
      const q = filter.searchQuery.toLowerCase().trim();
      result = result.filter(
        (m) =>
          (m.title && m.title.toLowerCase().includes(q)) ||
          (m.authors && m.authors.toLowerCase().includes(q)) ||
          (m.originalTitle && m.originalTitle.toLowerCase().includes(q)) ||
          (m.publisher && m.publisher.toLowerCase().includes(q)) ||
          (m.notes && m.notes.toLowerCase().includes(q))
      );
    }

    // 2. Demography Filter
    if (filter.selectedDemography) {
      result = result.filter(
        (m) => m.demography?.toLowerCase() === filter.selectedDemography?.toLowerCase()
      );
    }

    // 3. Publisher Filter
    if (filter.selectedPublisher) {
      result = result.filter(
        (m) => m.publisher?.toLowerCase() === filter.selectedPublisher?.toLowerCase()
      );
    }

    // 4. Minimum Score Filter
    if (filter.minScore !== undefined) {
      result = result.filter((m) => Math.round(m.score || 0) >= (filter.minScore || 0));
    }

    // 5. Sorting
    result.sort((a, b) => {
      let primary = 0;
      switch (filter.sortField) {
        case 'readingYear':
          primary = (a.readingYear || 0) - (b.readingYear || 0);
          break;
        case 'volumes':
          primary = (a.volumes || 0) - (b.volumes || 0);
          break;
        case 'title':
          primary = stringCollator.compare(a.title || '', b.title || '');
          break;
        case 'score':
          primary = (a.score || 0) - (b.score || 0);
          break;
        case 'demography':
          primary = stringCollator.compare(a.demography || '', b.demography || '');
          break;
        case 'publisher':
          primary = stringCollator.compare(a.publisher || '', b.publisher || '');
          break;
        default:
          primary = (a.score || 0) - (b.score || 0);
      }

      if (filter.sortOrder === 'desc') {
        primary = -primary;
      }

      if (primary !== 0) return primary;

      if (filter.sortField === 'title') {
        return 0;
      }

      if (filter.sortField === 'score') {
        return stringCollator.compare(a.title || '', b.title || '');
      }

      const secondary = (b.score || 0) - (a.score || 0);
      if (secondary !== 0) return secondary;

      return stringCollator.compare(a.title || '', b.title || '');
    });

    return result;
  }, [mangas, filter]);

  // Total pages
  const totalPages = itemsPerPage === 'all' ? 1 : (Math.ceil(filteredAndSortedMangas.length / itemsPerPage) || 1);

  // Sidebar Segments for Database View
  const segments: Segment[] = useMemo(() => {
    const groupsMap = new Map<string, { label: string; count: number; firstIndex: number }>();

    let index = 0;
    filteredAndSortedMangas.forEach((manga) => {
      let key = '';
      let label = '';

      if (filter.sortField === 'readingYear') {
        const year = manga.readingYear || 'Unknown';
        key = `section-year-${year}`;
        label = `${year}`;
      } else if (filter.sortField === 'score') {
        const scoreInt = Math.round(manga.score || 0);
        key = `section-score-${scoreInt}`;
        label = `${scoreInt}`;
      } else if (filter.sortField === 'volumes') {
        const vols = manga.volumes || 1;
        if (vols <= 5) {
          key = 'section-vols-1-5';
          label = '1-5';
        } else if (vols <= 10) {
          key = 'section-vols-6-10';
          label = '6-10';
        } else if (vols <= 20) {
          key = 'section-vols-11-20';
          label = '11-20';
        } else if (vols <= 30) {
          key = 'section-vols-21-30';
          label = '21-30';
        } else if (vols <= 40) {
          key = 'section-vols-31-40';
          label = '31-40';
        } else if (vols <= 50) {
          key = 'section-vols-41-50';
          label = '41-50';
        } else {
          key = 'section-vols-50plus';
          label = '+50';
        }
      } else if (filter.sortField === 'title') {
        const firstLetter = (manga.title || '').trim().charAt(0).toUpperCase();
        const isAlpha = /[A-Z]/.test(firstLetter);
        const letter = isAlpha ? firstLetter : '#';
        key = `section-letter-${letter}`;
        label = letter;
      } else if (filter.sortField === 'demography') {
        const demo = (manga.demography || 'Unknown').trim();
        key = `section-demo-${demo.toLowerCase()}`;
        label = demo.length <= 4 ? demo.toUpperCase() : demo.slice(0, 4).toUpperCase();
      } else if (filter.sortField === 'publisher') {
        const rawPub = (manga.publisher || 'Unknown').trim();
        const pubAbbr = rawPub ? (rawPub.length <= 4 ? rawPub.toUpperCase() : rawPub.slice(0, 4).toUpperCase()) : 'UNKN';
        key = `section-pub-${rawPub.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
        label = pubAbbr;
      } else {
        key = 'section-all';
        label = t('archive');
      }

      if (!groupsMap.has(key)) {
        groupsMap.set(key, { label, count: 0, firstIndex: index });
      }
      groupsMap.get(key)!.count += 1;
      index++;
    });

    return Array.from(groupsMap.entries()).map(([key, val]) => ({
      key,
      label: val.label,
      count: val.count,
      page: itemsPerPage === 'all' ? 1 : (Math.floor(val.firstIndex / itemsPerPage) + 1)
    }));
  }, [filteredAndSortedMangas, filter.sortField, t, itemsPerPage]);

  // CRUD Actions
  const handleOpenEdit = useCallback((manga: Manga) => {
    setEditingManga(manga);
    setIsAddEditOpen(true);
  }, []);

  const handleOpenAddModal = useCallback(() => {
    setMainView('add');
  }, []);

  const handleSaveManga = async (mangaData: Partial<Manga>) => {
    try {
      await saveManga(mangaData);
      showToast(t('entrySavedSuccess'), 'success');
      await loadData();
      // Brief delay to allow the user to see the success state before closing the modal
      setTimeout(() => {
        setIsAddEditOpen(false);
        setEditingManga(null);
      }, 300);
    } catch (e) {
      showToast(t('errorSavingEntry'), 'error');
    }
  };

  const handleSaveFromAddView = async (mangaData: Partial<Manga>) => {
    try {
      await saveManga(mangaData);
      showToast(t('entrySavedSuccess'), 'success');
      await loadData();
      // Brief delay to allow the user to see the success state before closing the view
      setTimeout(() => {
        setMainView('database');
      }, 300);
    } catch (e) {
      showToast(t('errorSavingEntry'), 'error');
      throw e;
    }
  };

  const handleDeleteManga = useCallback((manga: Manga) => setDeletingManga(manga), []);

  const handleConfirmDelete = async () => {
    if (!deletingManga) return;
    try {
      await deleteManga(deletingManga.id);
      showToast(t('entryDeletedSuccess'), 'info');
      setDeletingManga(null);
      if (selectedManga?.id === deletingManga.id) {
        setSelectedManga(null);
      }
      await loadData();
    } catch (e) {
      showToast(t('errorDeletingEntry'), 'error');
    }
  };

  const handleConfirmDeleteAll = async () => {
    try {
      await deleteAllMangas();
      showToast(t('deleteAllSuccess'), 'info');
      setIsDeleteAllOpen(false);
      setSelectedManga(null);
      await loadData();
    } catch (e) {
      showToast(t('errorDeletingAllEntries'), 'error');
    }
  };

  const handleForceSave = async () => {
    try {
      await forceSaveNow();
      showToast(t('archiveSynchronized'), 'success');
    } catch (e) {
      showToast(t('archiveSynchronized'), 'success');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-[#F5F5F3] dark:bg-[#0C0C0C] text-[#141414] dark:text-[#EFEFEF] selection:bg-red-500/20 flex flex-col"
    >
      <LeftRailControls
        isExpanded={isFilterDrawerOpen}
        onToggleExpand={() => setIsFilterDrawerOpen(!isFilterDrawerOpen)}
        isFilterDisabled={mainView !== 'database'}
        isViewModeDisabled={mainView === 'add'}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        filter={filter}
        onFilterChange={setFilter}
        onResetFilter={handleResetFilter}
        segments={segments}
        sortField={filter.sortField}
        onSegmentClick={handleSegmentClick}
        activeSegmentKey={pendingScrollKey}
        mangas={mangas}
        filteredCount={filteredAndSortedMangas.length}
        gridColumns={gridColumns}
        onGridColumnsChange={handleGridColumnsChange}
      />
      
      <RightRailControls
        isExpanded={isMenuDrawerOpen}
        onToggleExpand={() => setIsMenuDrawerOpen(!isMenuDrawerOpen)}
        onForceSave={handleForceSave}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        isDisabled={mainView !== 'database'}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenImport={() => setIsImportOpen(true)}
        onOpenBackup={() => setIsBackupOpen(true)}
        onOpenMaintenance={() => setIsMaintenanceOpen(true)}
        onOpenStats={() => setIsStatsOpen(true)}
        onOpenStyle={() => setIsStyleModalOpen(true)}
        onOpenDeleteAll={() => setIsDeleteAllOpen(true)}
        accentColor={accentColor}
      />

      <div className="flex-1 flex flex-col min-h-screen lg:pl-[72px] lg:pr-[72px]">
        {/* Upper Center Header at 72px with horizontal grey line */}
        <header className="h-[72px] w-full border-b border-neutral-300 dark:border-neutral-800 flex items-center justify-between lg:justify-center px-4 sm:px-6 md:px-8 lg:px-12 bg-[#F5F5F3]/85 dark:bg-[#0C0C0C]/85 backdrop-blur-xl shrink-0">
          {/* Left Drawer Mobile/Tablet Quick Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setIsFilterDrawerOpen(true)}
              className={`p-2.5 border transition-colors flex items-center gap-2 ${
                Boolean(filter.searchQuery || filter.selectedDemography || filter.selectedPublisher || filter.sortField !== 'score' || filter.sortOrder !== 'desc')
                  ? 'bg-red-600 dark:bg-red-500 text-white border-red-600 dark:border-red-500'
                  : 'bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:border-red-600'
              }`}
              title={t('filter')}
              aria-label={t('filter')}
            >
              <SlidersHorizontal size={16} strokeWidth={2} />
              <span className="text-[10px] font-bold uppercase tracking-wider hidden xs:inline">{t('filter')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleViewModeChange(viewMode === 'grid' ? 'list' : 'grid')}
              className="p-2.5 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:border-red-600 transition-colors"
              title={`${t('view')}: ${viewMode === 'grid' ? t('list') : t('grid')}`}
              aria-label={t('view')}
            >
              {viewMode === 'grid' ? <LayoutList size={16} strokeWidth={2} /> : <LayoutGrid size={16} strokeWidth={2} />}
            </button>
          </div>

          <h1 className="text-xs sm:text-sm font-bold uppercase tracking-[0.25em] text-neutral-900 dark:text-white text-center truncate px-2">
            {mainView === 'add'
              ? (t('addEntry') || 'Add Entry')
              : mainView === 'search'
              ? (t('searchArchive') || 'Search Archive')
              : 'Manga Database'}
          </h1>

          {/* Right Drawer Mobile/Tablet Quick Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setIsMenuDrawerOpen(true)}
              className="p-2.5 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 hover:border-red-600 transition-colors flex items-center gap-2"
              title={t('menu')}
              aria-label={t('menu')}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider hidden xs:inline">{t('menu')}</span>
              <Menu size={16} strokeWidth={2} />
            </button>
          </div>
        </header>

        {/* Main Workspace - Sandwiched between the two rails */}
        <div className="w-full max-w-[2000px] mx-auto px-3 sm:px-5 md:px-7 lg:px-8 pt-6 sm:pt-8 pb-36 sm:pb-40 md:pb-44 flex flex-col flex-1">
          {/* ========================================================
              Central Main View Content
              ======================================================== */}
          <main className={`min-w-0 flex flex-col flex-1 ${isTransitioning ? 'pointer-events-none select-none' : ''}`}>
            {/* Main Content / Grid Area */}
            <AnimatePresence mode="wait">
              {isLoading ? (
                <motion.div 
                  key="loading"
                  exit={{ opacity: 0, transition: { duration: 0.5, ease: [0.5, 0, 0.25, 1] } }}
                  className="flex flex-col items-center justify-center py-32 space-y-4"
                >
                  <div className="w-10 h-10 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs uppercase tracking-[0.2em] font-semibold opacity-50">
                    {t('syncingArchive')}
                  </span>
                </motion.div>
              ) : mainView === 'add' ? (
                /* VIEW 1: "Add" (Modular Add View) */
                <AddView
                  key="add-view"
                  onSave={handleSaveFromAddView}
                  onCancel={() => setMainView('database')}
                  existingPublishers={availablePublishers}
                  existingAuthors={availableAuthors}
                />
              ) : mainView === 'search' ? (
                /* VIEW 2: "Search" (Modular Alphabetical Search View) */
                <SearchView
                  key="search-view"
                  mangas={mangas}
                  viewMode={viewMode}
                  onSelect={setSelectedManga}
                  onEdit={handleOpenEdit}
                  onDelete={handleDeleteManga}
                  onOpenAdd={() => setMainView('add')}
                  gridColumns={gridColumns}
                />
              ) : viewMode === 'grid' ? (
                /* VIEW 3: "Database" (Main Collection Grid/List View) */
                <MangaGrid
                  key="database-grid"
                  currentPage={currentPage}
                  setCurrentPage={setCurrentPage}
                  mangas={filteredAndSortedMangas}
                  sortField={filter.sortField}
                  onEdit={handleOpenEdit}
                  onDelete={handleDeleteManga}
                  onSelect={setSelectedManga}
                  onOpenAddModal={() => setMainView('add')}
                  onResetFilter={handleResetFilter}
                  isFiltered={Boolean(filter.searchQuery || filter.selectedDemography || filter.selectedPublisher || filter.sortField !== 'score' || filter.sortOrder !== 'desc')}
                  itemsPerPage={itemsPerPage}
                  gridColumns={gridColumns}
                />
              ) : (
                <MangaList
                  key="database-list"
                  currentPage={currentPage}
                  setCurrentPage={setCurrentPage}
                  mangas={filteredAndSortedMangas}
                  sortField={filter.sortField}
                  onEdit={handleOpenEdit}
                  onDelete={handleDeleteManga}
                  onSelect={setSelectedManga}
                  onOpenAddModal={() => setMainView('add')}
                  onResetFilter={handleResetFilter}
                  isFiltered={Boolean(filter.searchQuery || filter.selectedDemography || filter.selectedPublisher || filter.sortField !== 'score' || filter.sortOrder !== 'desc')}
                  itemsPerPage={itemsPerPage}
                />
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* Floating 3-Segment Bottom Navigation Bar */}
      <FloatingNav
        mainView={mainView}
        onMainViewChange={setMainView}
        filteredCount={filteredAndSortedMangas.length}
        totalCount={mangas.length}
      />



      {/* =========================================
          MODALS
          ========================================= */}

      {/* 3. Style Modal (UI Style Presets, Typography Fonts, Accent Color, Theme, Language) */}
      <StyleModal
        isOpen={isStyleModalOpen}
        onClose={() => setIsStyleModalOpen(false)}
        accentColor={accentColor}
        onAccentColorChange={setAccentColor}
        uiStyle={uiStyle}
        onUiStyleChange={setUiStyle}
        fontPreset={fontPreset}
        onFontPresetChange={setFontPreset}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={(val) => {
          setItemsPerPage(val);
          localStorage.setItem('manga_db_items_per_page', val.toString());
          setCurrentPage(1);
        }}
        gridColumns={gridColumns}
        onGridColumnsChange={handleGridColumnsChange}
      />

      {/* 4. Delete Everything Modal */}
      <DeleteAllModal
        isOpen={isDeleteAllOpen}
        onClose={() => setIsDeleteAllOpen(false)}
        onConfirm={handleConfirmDeleteAll}
        itemCount={mangas.length}
      />

      {/* 5. Add / Edit Modal (for editing existing entries) */}
      <AddEditModal
        manga={editingManga}
        isOpen={isAddEditOpen}
        onClose={() => {
          setIsAddEditOpen(false);
          setEditingManga(null);
        }}
        onSave={handleSaveManga}
        existingPublishers={availablePublishers}
        existingAuthors={availableAuthors}
      />

      {/* 6. Export Modal */}
      <ExportModal
        mangas={filteredAndSortedMangas}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />

      {/* 7. Import Modal */}
      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportComplete={loadData}
      />

      {/* 8. Backup Modal */}
      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        onRestored={loadData}
      />

      {/* 8b. Database Maintenance Modal */}
      <MaintenanceModal
        isOpen={isMaintenanceOpen}
        onClose={() => setIsMaintenanceOpen(false)}
        onUpdated={loadData}
      />

      {/* 9. Single Manga Delete Confirm Modal */}
      <ConfirmModal
        manga={deletingManga}
        isOpen={!!deletingManga}
        onClose={() => setDeletingManga(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* 10. Statistics Modal */}
      <StatsModal
        mangas={mangas}
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
      />

      {/* 11. Manga Detail View Modal */}
      <MangaDetailModal
        manga={selectedManga}
        isOpen={!!selectedManga}
        onClose={() => setSelectedManga(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteManga}
      />

      {/* 12. Toast Feedback Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </motion.div>
  );
}
