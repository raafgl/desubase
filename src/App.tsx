import { AnimatePresence } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Background } from './components/Background';
import { FloatingNav } from './components/FloatingNav';
import { Header } from './components/Header';
import { LeftRail } from './components/rails/LeftRail';
import { RightRail } from './components/rails/RightRail';
import { EmptyState } from './components/ui/EmptyState';
import { NoticeBar } from './components/ui/NoticeBar';
import { ADD_FORM_ID, AddView } from './components/views/AddView';
import { DatabaseView } from './components/views/DatabaseView';
import { type SearchMemory, SearchView } from './components/views/SearchView';
import { useBoot } from './data/boot';
import { deleteEverything, deleteManga, type MangaInput, revOf, saveManga, useCollection } from './data/collection';
import { useSyncState } from './data/sync';
import { usePersistentState } from './hooks/usePersistentState';
import { useSection } from './hooks/useSection';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { useTranslation } from './i18n';
import { useAnyLayerOpen } from './lib/layers';
import { notify } from './lib/notices';
import { buildSegments, DEFAULT_FILTER, pageCount, queryMangas } from './lib/query';
import { plain, uniqueSorted } from './lib/text';
import { useMode } from './lib/theme';
import { ViewContext } from './lib/view';
import type { GridColumns, ItemsPerPage, MainView, Manga, MangaFilter, MenuModal, Segment, ViewMode } from './types';

const modals = {
  detail: () => import('./components/modals/DetailModal'),
  edit: () => import('./components/modals/EditModal'),
  delete: () => import('./components/modals/DeleteModals'),
  export: () => import('./components/modals/ExportModal'),
  import: () => import('./components/modals/ImportModal'),
  backups: () => import('./components/modals/BackupsModal'),
  maintenance: () => import('./components/modals/MaintenanceModal'),
  statistics: () => import('./components/modals/StatisticsModal'),
  sync: () => import('./components/modals/SyncModal'),
};
const DetailModal = lazy(() => modals.detail().then((m) => ({ default: m.DetailModal })));
const EditModal = lazy(() => modals.edit().then((m) => ({ default: m.EditModal })));
const DeleteModal = lazy(() => modals.delete().then((m) => ({ default: m.DeleteModal })));
const DeleteAllModal = lazy(() => modals.delete().then((m) => ({ default: m.DeleteAllModal })));
const ExportModal = lazy(() => modals.export().then((m) => ({ default: m.ExportModal })));
const ImportModal = lazy(() => modals.import().then((m) => ({ default: m.ImportModal })));
const BackupsModal = lazy(() => modals.backups().then((m) => ({ default: m.BackupsModal })));
const MaintenanceModal = lazy(() => modals.maintenance().then((m) => ({ default: m.MaintenanceModal })));
const StatisticsModal = lazy(() => modals.statistics().then((m) => ({ default: m.StatisticsModal })));
const SyncModal = lazy(() => modals.sync().then((m) => ({ default: m.SyncModal })));

/** The modal on screen. `list` has the ids that "previous" and "next" go through. */
type ModalState =
  { name: 'detail' | 'edit' | 'delete'; id: string; list: string[]; fromDetail: boolean } | { name: MenuModal };

/** Colour of the browser's own bars, taken from the side lanes. */
const BROWSER_COLORS = {
  light: { add: '#f2b197', database: '#c9bad9', search: '#6aa4a6' },
  dark: { add: '#5a1d16', database: '#3e3580', search: '#11434b' },
};

const parseViewMode = (saved: string | null): ViewMode => (saved === 'list' ? 'list' : 'grid');
const parseColumns = (saved: string | null) => {
  const n = Number(saved);
  return (n >= 5 && n <= 8 ? n : 5) as GridColumns;
};
const parsePerPage = (saved: string | null): ItemsPerPage => (saved === 'all' ? 'all' : Number(saved) || 48);

export function App() {
  const { t } = useTranslation();
  const { status, mangas, retry } = useCollection();
  const boot = useBoot();
  const sync = useSyncState();
  const mode = useMode();

  const [viewMode, setViewMode] = usePersistentState('manga_db_view_mode', parseViewMode);
  const [columns, setColumns] = usePersistentState('manga_db_grid_columns', parseColumns);
  const [perPage, savePerPage] = usePersistentState('manga_db_items_per_page', parsePerPage);
  const [filter, setFilter] = useState<MangaFilter>(DEFAULT_FILTER);
  const [wantedPage, setPage] = useState(1);
  const [wantedGroup, setWantedGroup] = useState<string | null>(null);
  const [openRail, setOpenRail] = useState<'left' | 'right' | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [searchMemory, setSearchMemory] = useState<SearchMemory>({ query: '', shown: 36 });
  const [searchCount, setSearchCount] = useState(0);
  const cancelAdd = useRef(() => {});

  const layerOpen = useAnyLayerOpen();
  const scroll = useSmoothScroll(layerOpen);
  const scroller = useRef(scroll);
  const { view, go, settle } = useSection(scroller);

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_COLORS[mode][view]);
  }, [mode, view]);
  useEffect(() => {
    document.documentElement.classList.toggle('modal-open', modal !== null);
  }, [modal]);
  useEffect(() => {
    if (boot.failed) notify(t('libraryFailed'), 'error');
  }, [boot.failed]);
  useEffect(() => {
    // Fetches the modals in advance, so that opening one never waits for its code.
    const timer = setTimeout(() => Object.values(modals).forEach((load) => void load()), 2500);
    return () => clearTimeout(timer);
  }, []);

  /* ---- Database ---- */

  const visible = useMemo(() => queryMangas(mangas, filter), [mangas, filter]);
  const segments = useMemo(() => buildSegments(visible, filter.sortField, perPage, t), [visible, filter, perPage, t]);
  const pages = pageCount(visible.length, perPage);
  const page = Math.min(wantedPage, pages);

  const changeFilter = useCallback((next: MangaFilter) => {
    setFilter(next);
    setPage(1);
  }, []);
  const changePerPage = (n: ItemsPerPage) => {
    savePerPage(n);
    setPage(1);
  };
  const changePage = (n: number) => {
    setPage(n);
    scroll.to(0);
  };
  const goToSegment = (segment: Segment) => {
    setPage(segment.page);
    setWantedGroup(segment.key);
  };
  useEffect(() => {
    if (!wantedGroup) return;
    const group = document.getElementById(wantedGroup);
    if (group) scroll.to(group);
    // The mark in the index lasts for as long as the trip.
    const timer = setTimeout(() => setWantedGroup(null), 1200);
    return () => clearTimeout(timer);
  }, [wantedGroup, scroll]);

  /* ---- Series ---- */

  const visibleIds = useRef<string[]>([]);
  visibleIds.current = useMemo(() => visible.map((manga) => manga.id), [visible]);
  const openFromDatabase = useCallback(
    (manga: Manga) => setModal({ name: 'detail', id: manga.id, list: visibleIds.current, fromDetail: false }),
    []
  );
  const openFromSearch = useCallback(
    (manga: Manga, results: Manga[]) =>
      setModal({ name: 'detail', id: manga.id, list: results.map(({ id }) => id), fromDetail: false }),
    []
  );

  const series = modal && 'id' in modal ? modal : null;
  const byId = useMemo(() => new Map(mangas.map((manga) => [manga.id, manga])), [mangas]);
  const manga = series && byId.get(series.id);
  const siblings = useMemo(() => series?.list.filter((id) => byId.has(id)) ?? [], [series?.list, byId]);
  const position = series ? siblings.indexOf(series.id) : -1;
  useEffect(() => {
    // It was deleted from another tab or device while it was open.
    if (series && !manga) setModal(null);
  }, [series, manga]);

  const closeModal = useCallback(() => setModal(null), []);
  /** Cancelling an edit or a deletion goes back to the series it started from. */
  const backToDetail = () => setModal(series?.fromDetail ? { ...series, name: 'detail' } : null);
  const stepDetail = useCallback(
    (step: 1 | -1) => series && setModal({ ...series, id: siblings[position + step] ?? series.id }),
    [series, siblings, position]
  );

  const save = async (input: MangaInput) => {
    try {
      await saveManga(input);
      notify(t('noticeSaved', { name: input.title }));
      return true;
    } catch (error) {
      console.error('[desubase] Saving failed', error);
      notify(t('noticeSaveError'), 'error');
      return false;
    }
  };
  const remove = async (target: Manga) => {
    try {
      await deleteManga(target.id);
      notify(t('noticeDeleted', { name: target.title }), 'info');
      setModal(null);
    } catch (error) {
      console.error('[desubase] Deleting failed', error);
      notify(t('noticeDeleteError'), 'error');
    }
  };
  const removeAll = async () => {
    try {
      await deleteEverything();
      notify(t('noticeAllDeleted'), 'info');
      setModal(null);
    } catch (error) {
      console.error('[desubase] Deleting everything failed', error);
      notify(t('noticeDeleteError'), 'error');
    }
  };

  /* ---- Moving around ---- */

  const changeView = (next: MainView) => {
    setOpenRail(null);
    go(next);
  };
  const showAuthor = (author: string) => {
    setModal(null);
    setSearchMemory({ query: author, shown: 36 });
    setSearchCount((n) => n + 1);
    go('search', { fromTop: true });
  };
  const showFiltered = (limits: Partial<MangaFilter>) => {
    setModal(null);
    changeFilter({ ...DEFAULT_FILTER, ...limits });
    go('database', { fromTop: true });
  };
  const showPublisher = (name: string) => {
    const names = uniqueSorted(mangas.map(({ publisher }) => publisher));
    showFiltered({ publishers: [names.find((other) => plain(other) === plain(name)) ?? name] });
  };

  const lastChange = useMemo(() => mangas.reduce((latest, item) => Math.max(latest, revOf(item)), 0), [mangas]);
  const isWaiting = !mangas.length && (status === 'loading' || !boot.done);

  const renderSection = () => {
    if (status === 'error') {
      return (
        <EmptyState key="error" symbol="database" title={t('loadErrorTitle')} text={t('loadErrorText')}>
          <button type="button" onClick={retry} className="ds-main ui-hover">
            {t('retry')}
          </button>
        </EmptyState>
      );
    }
    if (view === 'add') {
      return <AddView key="add" mangas={mangas} onSave={save} onLeave={() => go('database')} cancelRef={cancelAdd} />;
    }
    if (isWaiting) {
      return (
        <EmptyState
          key="waiting"
          busy
          symbol={view}
          title={boot.progress ? t('loadingLibrary', boot.progress) : t('loadingCollection')}
        />
      );
    }
    if (view === 'search') {
      return (
        <SearchView
          // A search asked from a series starts afresh.
          key={`search-${searchCount}`}
          mangas={mangas}
          viewMode={viewMode}
          columns={columns}
          memory={searchMemory}
          onOpen={openFromSearch}
          onAdd={() => go('add')}
        />
      );
    }
    return (
      <DatabaseView
        key="database"
        mangas={visible}
        filter={filter}
        segments={segments}
        page={page}
        pages={pages}
        itemsPerPage={perPage}
        viewMode={viewMode}
        columns={columns}
        onPage={changePage}
        onOpen={openFromDatabase}
        onAdd={() => go('add')}
        onImport={() => setModal({ name: 'import' })}
        onResetFilter={() => changeFilter(DEFAULT_FILTER)}
      />
    );
  };

  const renderModal = () => {
    if (!modal) return null;
    if ('id' in modal) {
      if (!manga) return null;
      switch (modal.name) {
        case 'detail':
          return (
            <DetailModal
              manga={manga}
              position={position}
              total={siblings.length}
              onStep={stepDetail}
              onEdit={() => setModal({ ...modal, name: 'edit', fromDetail: true })}
              onDelete={() => setModal({ ...modal, name: 'delete', fromDetail: true })}
              onAuthor={showAuthor}
              onPublisher={showPublisher}
              onYear={(year) => showFiltered({ minYear: year, maxYear: year })}
              onClose={closeModal}
            />
          );
        case 'edit':
          return <EditModal manga={manga} mangas={mangas} onSave={save} onClose={backToDetail} />;
        case 'delete':
          return <DeleteModal manga={manga} onConfirm={() => remove(manga)} onCancel={backToDetail} />;
      }
    }
    switch (modal.name) {
      case 'sync':
        return <SyncModal sync={sync} onClose={closeModal} />;
      case 'export':
        return <ExportModal all={mangas} visible={visible} onClose={closeModal} />;
      case 'import':
        return <ImportModal onClose={closeModal} />;
      case 'backups':
        return <BackupsModal onClose={closeModal} />;
      case 'maintenance':
        return <MaintenanceModal mangas={mangas} onClose={closeModal} />;
      case 'statistics':
        return <StatisticsModal mangas={mangas} onClose={closeModal} />;
      case 'deleteAll':
        return (
          <DeleteAllModal count={mangas.length} synced={!!sync.place} onConfirm={removeAll} onCancel={closeModal} />
        );
    }
  };

  const modalContent = renderModal();

  return (
    <ViewContext.Provider value={view}>
      <div className="min-h-screen flex flex-col relative" data-view={view}>
        <Background view={view} paused={layerOpen} />
        {/* Before the content, so that the keyboard reaches them without going through every series. */}
        <FloatingNav
          view={view}
          onView={changeView}
          count={mangas.length}
          addFormId={ADD_FORM_ID}
          onCancelAdd={() => cancelAdd.current()}
        />
        <LeftRail
          open={openRail === 'left'}
          onOpenChange={(open) => setOpenRail(open ? 'left' : null)}
          mangas={mangas}
          filter={filter}
          onFilterChange={changeFilter}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          columns={columns}
          onColumnsChange={setColumns}
          segments={segments}
          activeSegment={wantedGroup}
          onSegment={goToSegment}
        />
        <RightRail
          open={openRail === 'right'}
          onOpenChange={(open) => setOpenRail(open ? 'right' : null)}
          page={page}
          pages={pages}
          onPage={changePage}
          itemsPerPage={perPage}
          onItemsPerPage={changePerPage}
          sync={sync}
          lastChange={lastChange}
          onOpenModal={(name) => setModal({ name })}
        />
        <div className="flex-1 flex flex-col min-h-screen lg:pl-[72px] lg:pr-[72px]">
          <Header
            filter={filter}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onHome={() => {
              setPage(1);
              go('database', { fromTop: true });
            }}
            onOpenFilters={() => setOpenRail('left')}
            onOpenMenu={() => setOpenRail('right')}
          />
          <main className="content-column w-full max-w-[2000px] mx-auto px-3 sm:px-5 md:px-7 lg:px-8 pt-0 pb-36 sm:pb-40 md:pb-44 flex flex-col flex-1">
            <AnimatePresence mode="wait" onExitComplete={settle}>
              {renderSection()}
            </AnimatePresence>
          </main>
        </div>
        <AnimatePresence>
          {modalContent && (
            <Suspense key={modal?.name} fallback={null}>
              {modalContent}
            </Suspense>
          )}
        </AnimatePresence>
        <NoticeBar />
      </div>
    </ViewContext.Provider>
  );
}
