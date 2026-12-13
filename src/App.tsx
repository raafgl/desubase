import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Lenis from 'lenis';
import { Manga, MangaFilter, ViewMode, MainView, ToastMessage, GridColumns, Segment } from './types';
import { fetchAllMangas, saveManga, deleteManga, deleteAllMangas, forceSaveNow } from './services/api';

import { FloatingNav } from './components/FloatingNav';
import { LeftRailControls } from './components/LeftRailControls';
import { RightRailControls } from './components/RightRailControls';
import { MangaGrid } from './components/MangaGrid';
import { MangaList } from './components/MangaList';
import { AddView } from './components/AddView';
import { SearchView } from './components/SearchView';
import { Toast } from './components/Toast';
import { MeshBackground } from './components/MeshBackground';
import { parseAuthorsString } from './components/AuthorsInput';
import { useTranslation } from './context/LanguageContext';
import { SlidersHorizontal, LayoutGrid, LayoutList, Menu } from 'lucide-react';

// ---------------------------------------------------------------------------
// Modals are code-split: none of them is needed for the first paint. Each one
// mounts the first time it opens and then stays mounted so its exit animation
// still plays. All chunks are prefetched once the browser is idle, so opening a
// modal never waits on the network.
// ---------------------------------------------------------------------------
const modalLoaders = {
  AddEditModal: () => import('./components/AddEditModal'),
  StyleModal: () => import('./components/StyleModal'),
  ExportModal: () => import('./components/ExportModal'),
  ImportModal: () => import('./components/ImportModal'),
  BackupModal: () => import('./components/BackupModal'),
  MaintenanceModal: () => import('./components/MaintenanceModal'),
  StatsModal: () => import('./components/StatsModal'),
  DeleteAllModal: () => import('./components/DeleteAllModal'),
  MangaDetailModal: () => import('./components/MangaDetailModal'),
  ConfirmModal: () => import('./components/ConfirmModal')
};
const lazyNamed = <K extends keyof typeof modalLoaders>(key: K) =>
  lazy(() => modalLoaders[key]().then((m: any) => ({ default: m[key] })));
const AddEditModal = lazyNamed('AddEditModal');
const StyleModal = lazyNamed('StyleModal');
const ExportModal = lazyNamed('ExportModal');
const ImportModal = lazyNamed('ImportModal');
const BackupModal = lazyNamed('BackupModal');
const MaintenanceModal = lazyNamed('MaintenanceModal');
const StatsModal = lazyNamed('StatsModal');
const DeleteAllModal = lazyNamed('DeleteAllModal');
const MangaDetailModal = lazyNamed('MangaDetailModal');
const ConfirmModal = lazyNamed('ConfirmModal');

function prefetchModals() {
  Object.values(modalLoaders).forEach((load) => load().catch(() => {}));
}

/** True once `open` has been true at least once. */
function useMountOnFirstOpen(open: boolean): boolean {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);
  return mounted || open;
}

// Pre-instantiated collator for high-performance sorting without GC churn
const stringCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export default function App() {
  const { t } = useTranslation();
  const [mangas, setMangas] = useState<Manga[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Main 3-Item Navigation: 'add' | 'database' | 'search' (Defaulting to 'add' to showcase the new orange mesh)
  const [mainView, setMainView] = useState<MainView>('add');

  // Database View Mode: 'grid' | 'list'
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return (localStorage.getItem('manga_db_view_mode') as ViewMode) || 'grid';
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

  const mountStyle = useMountOnFirstOpen(isStyleModalOpen);
  const mountDeleteAll = useMountOnFirstOpen(isDeleteAllOpen);
  const mountAddEdit = useMountOnFirstOpen(isAddEditOpen);
  const mountExport = useMountOnFirstOpen(isExportOpen);
  const mountImport = useMountOnFirstOpen(isImportOpen);
  const mountBackup = useMountOnFirstOpen(isBackupOpen);
  const mountMaintenance = useMountOnFirstOpen(isMaintenanceOpen);
  const mountConfirm = useMountOnFirstOpen(!!deletingManga);
  const mountStats = useMountOnFirstOpen(isStatsOpen);
  const mountDetail = useMountOnFirstOpen(!!selectedManga);

  useEffect(() => {
    const idle = (window as any).requestIdleCallback as ((cb: () => void) => number) | undefined;
    const id = idle ? idle(prefetchModals) : window.setTimeout(prefetchModals, 1500);
    return () => {
      if (idle) (window as any).cancelIdleCallback?.(id);
      else clearTimeout(id);
    };
  }, []);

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
    document.documentElement.classList.remove('dark');
  }, []);

  const lenisRef = useRef<Lenis | null>(null);
  const isInitialMount = useRef(true);
  const prevPageRef = useRef(currentPage);

  // Lenis smooth scrolling
  useEffect(() => {
    // autoRaf lets Lenis own its rAF loop and stop it on destroy
    // (the previous hand-rolled loop kept running after unmount).
    const lenis = new Lenis({
      autoRaf: true,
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
      className="min-h-screen text-[#fffcef] selection:bg-[#fffcef]/20 flex flex-col relative"
    >
      {/* Dynamic Animated Gradient Mesh Background with 4 moving tones & fine grain overlay */}
      <MeshBackground view={mainView} />

      <LeftRailControls
        isExpanded={isFilterDrawerOpen}
        onToggleExpand={() => setIsFilterDrawerOpen(!isFilterDrawerOpen)}
        mainView={mainView}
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
        mainView={mainView}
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
      />

      <div className="flex-1 flex flex-col min-h-screen lg:pl-[72px] lg:pr-[72px]">
        {/* Upper Center Header at 72px with transparent background and #fffcef line */}
        <header className="h-[72px] w-full border-b border-[#fffcef] flex items-center justify-between lg:justify-center px-4 sm:px-6 md:px-8 lg:px-12 bg-transparent shrink-0">
          {/* Left Drawer Mobile/Tablet Quick Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setIsFilterDrawerOpen(true)}
              className={`p-2.5 border border-[#fffcef] transition-colors flex items-center gap-2 ${
                Boolean(filter.searchQuery || filter.selectedDemography || filter.selectedPublisher || filter.sortField !== 'score' || filter.sortOrder !== 'desc')
                  ? (mainView === 'database' ? 'bg-[#fffcef] text-[#7b75b4]' : mainView === 'search' ? 'bg-[#fffcef] text-[#207686]' : 'bg-[#fffcef] text-[#f0867b]')
                  : 'bg-transparent text-[#fffcef] hover:bg-[#fffcef]/15'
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
              className="p-2.5 border border-[#fffcef] bg-transparent text-[#fffcef] hover:bg-[#fffcef]/15 transition-colors"
              title={`${t('view')}: ${viewMode === 'grid' ? t('list') : t('grid')}`}
              aria-label={t('view')}
            >
              {viewMode === 'grid' ? <LayoutList size={16} strokeWidth={2} /> : <LayoutGrid size={16} strokeWidth={2} />}
            </button>
          </div>

          <h1 className="text-xs sm:text-sm font-bold uppercase tracking-[0.25em] text-[#fffcef] text-center truncate px-2">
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
              className="p-2.5 border border-[#fffcef] bg-transparent text-[#fffcef] hover:bg-[#fffcef]/15 transition-colors flex items-center gap-2"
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
                  <div className="w-10 h-10 border-2 border-[#fffcef] border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs uppercase tracking-[0.2em] font-semibold opacity-75 text-[#fffcef]">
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
      {mountStyle && (
        <Suspense fallback={null}>
          <StyleModal
            isOpen={isStyleModalOpen}
            onClose={() => setIsStyleModalOpen(false)}
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={(val) => {
              setItemsPerPage(val);
              localStorage.setItem('manga_db_items_per_page', val.toString());
              setCurrentPage(1);
            }}
            gridColumns={gridColumns}
            onGridColumnsChange={handleGridColumnsChange}
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 4. Delete Everything Modal */}
      {mountDeleteAll && (
        <Suspense fallback={null}>
          <DeleteAllModal
            isOpen={isDeleteAllOpen}
            onClose={() => setIsDeleteAllOpen(false)}
            onConfirm={handleConfirmDeleteAll}
            itemCount={mangas.length}
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 5. Add / Edit Modal (for editing existing entries) */}
      {mountAddEdit && (
        <Suspense fallback={null}>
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
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 6. Export Modal */}
      {mountExport && (
        <Suspense fallback={null}>
          <ExportModal
            mangas={filteredAndSortedMangas}
            isOpen={isExportOpen}
            onClose={() => setIsExportOpen(false)}
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 7. Import Modal */}
      {mountImport && (
        <Suspense fallback={null}>
          <ImportModal
            isOpen={isImportOpen}
            onClose={() => setIsImportOpen(false)}
            onImportComplete={loadData}
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 8. Backup Modal */}
      {mountBackup && (
        <Suspense fallback={null}>
          <BackupModal
            isOpen={isBackupOpen}
            onClose={() => setIsBackupOpen(false)}
            onRestored={loadData}
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 8b. Database Maintenance Modal */}
      {mountMaintenance && (
        <Suspense fallback={null}>
          <MaintenanceModal
            isOpen={isMaintenanceOpen}
            onClose={() => setIsMaintenanceOpen(false)}
            onUpdated={loadData}
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 9. Single Manga Delete Confirm Modal */}
      {mountConfirm && (
        <Suspense fallback={null}>
          <ConfirmModal
            manga={deletingManga}
            isOpen={!!deletingManga}
            onClose={() => setDeletingManga(null)}
            onConfirm={handleConfirmDelete}
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 10. Statistics Modal */}
      {mountStats && (
        <Suspense fallback={null}>
          <StatsModal
            mangas={mangas}
            isOpen={isStatsOpen}
            onClose={() => setIsStatsOpen(false)}
            mainView={mainView}
          />
        </Suspense>
      )}

      {/* 11. Manga Detail View Modal */}
      {mountDetail && (
        <Suspense fallback={null}>
          <MangaDetailModal
            manga={selectedManga}
            isOpen={!!selectedManga}
            onClose={() => setSelectedManga(null)}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteManga}
            mainView={mainView}
          />
        </Suspense>
      )}


      {/* 12. Toast Feedback Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} mainView={mainView} />
    </motion.div>
  );
}
