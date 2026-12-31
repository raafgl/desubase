import { AnimatePresence } from 'motion/react';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Background } from './components/Background';
import { FloatingNav } from './components/FloatingNav';
import { Header } from './components/Header';
import { LeftRail } from './components/rails/LeftRail';
import { PendingFilters } from './components/rails/PendingFilters';
import { ReadFilters } from './components/rails/ReadFilters';
import { ReadingFilters } from './components/rails/ReadingFilters';
import { RightRail } from './components/rails/RightRail';
import { EmptyShelf } from './components/series/EmptyShelf';
import { Shelves } from './components/series/Shelves';
import {
  DetailModal,
  PendingModal,
  ReadingModal,
  EditModal,
  DeleteModal,
  DeleteAllModal,
  ExportModal,
  ImportModal,
  IndexModal,
  BackupsModal,
  MaintenanceModal,
  StatisticsModal,
  SyncModal,
  fetchModals,
} from './components/modals/lazy';
import { EmptyState } from './components/ui/EmptyState';
import { FACT_ICONS, Icon, SHELF_ICONS } from './components/ui/Icon';
import { ConfirmModal } from './components/ui/Modal';
import { NoticeBar } from './components/ui/NoticeBar';
import { ADD_FORM_ID, AddView } from './components/views/AddView';
import { DatabaseView } from './components/views/DatabaseView';
import { type SearchMemory, SearchView } from './components/views/SearchView';
import { useBoot } from './data/boot';
import { deleteEverything, deleteManga, type MangaInput, revOf, saveManga, useCollection } from './data/collection';
import { hasDraft, keepDraft, readDraft } from './data/draft';
import {
  adoptCover,
  beginPending,
  deleteAdded,
  dropPending,
  markChapter,
  markRead,
  markUpToDate,
  recoverPending,
  savePending,
  type Undo,
  usePending,
} from './data/pending';
import { useSyncState } from './data/sync';
import { useAppNotices } from './hooks/useAppNotices';
import { usePersistentState } from './hooks/usePersistentState';
import { useSection } from './hooks/useSection';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { useTranslation } from './i18n';
import { useAnyLayerOpen } from './lib/layers';
import {
  emptyForm,
  factsFound,
  fillForm,
  formOf,
  formOfPending,
  type FormValues,
  mangaOf,
  pendingInputOf,
} from './lib/mangaForm';
import { notify } from './lib/notices';
import { keepPlace, type Place, readPlace } from './lib/place';
import { hasGap, progressOf, pendingOf } from './lib/pending';
import { sameTitle } from './lib/text';
import {
  buildSegments,
  DEFAULT_FILTER,
  DEFAULT_PENDING_FILTER,
  isDefaultFilter,
  isDefaultPendingFilter,
  isDefaultReadingFilter,
  isPendingRestricted,
  isRestricted,
  pageCount,
  queryMangas,
  queryPending,
  queryReading,
} from './lib/query';
import { plain, uniqueSorted } from './lib/text';
import { useMode } from './lib/theme';
import { useUpdateReady } from './lib/update';
import { ViewContext } from './lib/view';
import type {
  GridColumns,
  ItemsPerPage,
  MainView,
  Manga,
  MangaFilter,
  MenuModal,
  PendingFilter,
  PendingManga,
  ReadingFilter,
  Segment,
  Shelf,
  ViewMode,
} from './types';

type Fillable = 'demography' | 'publisher';
/** The modal on screen. `list` has the ids that "previous" and "next" go through. */
type ModalState =
  | {
      name: 'detail' | 'edit' | 'delete' | 'replaceDraft';
      id: string;
      list: string[];
      fromDetail: boolean;
      field?: Fillable;
    }
  | { name: MenuModal | 'allUpToDate' | 'index' }
  /** What was searched is going to the form, where there is another series already. */
  | { name: 'replaceDraftWith'; title: string };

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
  const { available, pending, dropped, reading, names, findSame, loaded: shelvesLoaded } = usePending(mangas);
  const boot = useBoot();
  const sync = useSyncState();
  const mode = useMode();
  const updateReady = useUpdateReady();

  const [viewMode, setViewMode] = usePersistentState('manga_db_view_mode', parseViewMode);
  const [columns, setColumns] = usePersistentState('manga_db_grid_columns', parseColumns);
  const [perPage, savePerPage] = usePersistentState('manga_db_items_per_page', parsePerPage);
  const [start] = useState(readPlace);
  const [filter, setFilter] = useState<MangaFilter>(start.filter);
  const [chosenShelf, setShelf] = useState<Shelf>(start.shelf);
  const [pendingFilter, setPendingFilter] = useState<PendingFilter>(start.pendingFilter);
  const [readingFilter, setReadingFilter] = useState<ReadingFilter>(start.readingFilter);
  const [wantedPage, setPage] = useState(start.page);
  const [wantedGroup, setWantedGroup] = useState<string | null>(null);
  const [openRail, setOpenRail] = useState<'left' | 'right' | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [searchMemory, setSearchMemory] = useState<SearchMemory>(start.search);
  const [searchCount, setSearchCount] = useState(0);
  const cancelAdd = useRef(() => {});
  /** What the form of "Edit" started with. */
  const editing = useRef<FormValues>(null);

  const layerOpen = useAnyLayerOpen();
  const scroll = useSmoothScroll(layerOpen);
  const scroller = useRef(scroll);
  const { view, go, settle } = useSection(scroller, start);

  const place = useRef<Omit<Place, 'scroll'>>(start);
  place.current = {
    view,
    shelf: chosenShelf,
    filter,
    readingFilter,
    pendingFilter,
    page: wantedPage,
    search: searchMemory,
  };
  useEffect(() => {
    // A phone may close the app without another word once it is out of sight.
    const keep = () => keepPlace({ ...place.current, scroll: window.scrollY });
    const keepHidden = () => document.visibilityState === 'hidden' && keep();
    window.addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', keepHidden);
    return () => {
      window.removeEventListener('pagehide', keep);
      document.removeEventListener('visibilitychange', keepHidden);
    };
  }, []);

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_COLORS[mode][view]);
  }, [mode, view]);
  useEffect(() => {
    document.documentElement.classList.toggle('modal-open', modal !== null);
  }, [modal]);
  const openSync = () => {
    setOpenRail(null);
    setModal({ name: 'sync' });
  };
  const { needsAttention } = useAppNotices(boot, sync, updateReady, openSync);
  useEffect(() => {
    const timer = setTimeout(fetchModals, 2500);
    return () => clearTimeout(timer);
  }, []);

  /* ---- Database ---- */

  const shelf = chosenShelf !== 'read' && available[chosenShelf] ? chosenShelf : 'read';
  const visibleRead = useMemo(() => queryMangas(mangas, filter), [mangas, filter]);
  const visiblePending = useMemo(
    () => queryPending(pendingFilter.dropped ? dropped : pending, pendingFilter),
    [pending, dropped, pendingFilter]
  );
  const visibleReading = useMemo(() => queryReading(reading, readingFilter), [reading, readingFilter]);
  const visible: Manga[] = { read: visibleRead, reading: visibleReading, pending: visiblePending }[shelf];
  const gap = { read: filter.gap, reading: undefined, pending: pendingFilter.gap }[shelf];
  const field = { read: filter, reading: readingFilter, pending: pendingFilter }[shelf].sortField;
  const restricted = { read: isRestricted(filter), reading: false, pending: isPendingRestricted(pendingFilter) }[shelf];
  const isDefault = {
    read: isDefaultFilter(filter),
    reading: isDefaultReadingFilter(readingFilter),
    pending: isDefaultPendingFilter(pendingFilter),
  }[shelf];
  const segments = useMemo(() => buildSegments(visible, field, perPage, t), [visible, field, perPage, t]);
  const pages = pageCount(visible.length, perPage);
  const page = Math.min(wantedPage, pages);

  const changeFilter = useCallback((next: MangaFilter) => {
    setFilter(next);
    setPage(1);
  }, []);
  const changePendingFilter = (next: PendingFilter) => {
    setPendingFilter(next);
    setPage(1);
  };
  const changeReadingFilter = (next: ReadingFilter) => {
    setReadingFilter(next);
    setPage(1);
  };
  const changeShelf = (next: Shelf) => {
    setShelf(next);
    setPage(1);
  };
  /** Shows the whole shelf again, in the order it has. */
  const resetLimits = () => {
    const { sortField, sortOrder } = pendingFilter;
    if (shelf === 'pending') changePendingFilter({ ...DEFAULT_PENDING_FILTER, sortField, sortOrder });
    else changeFilter({ ...DEFAULT_FILTER, sortField: filter.sortField, sortOrder: filter.sortOrder });
  };
  const changePerPage = (n: ItemsPerPage) => {
    savePerPage(n);
    setPage(1);
  };
  const changePage = (n: number) => {
    setPage(n);
    scroll.to(0);
  };
  /** From the index of phones and tablets, once it no longer holds the page still. */
  const jump = useRef<() => void>(null);
  const jumpTo = (action: () => void) => {
    jump.current = action;
    setModal(null);
  };
  useEffect(() => {
    if (layerOpen) return;
    jump.current?.();
    jump.current = null;
  }, [layerOpen]);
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

  const notRead = useMemo(() => [...reading, ...pending, ...dropped], [reading, pending, dropped]);
  const everything = useMemo(() => [...mangas, ...notRead], [mangas, notRead]);
  const series = modal && 'id' in modal ? modal : null;
  const byId = useMemo(() => new Map<string, Manga>(everything.map((manga) => [manga.id, manga])), [everything]);
  const manga = series && byId.get(series.id);
  const siblings = useMemo(() => series?.list.filter((id) => byId.has(id)) ?? [], [series?.list, byId]);
  const position = series ? siblings.indexOf(series.id) : -1;
  useEffect(() => {
    // It was deleted from another tab or device while it was open.
    if (series && !manga) setModal(null);
  }, [series, manga]);

  const shelfNameOf = (one: Manga): keyof typeof SHELF_ICONS => {
    if (!pendingOf(one)) return 'shelfRead';
    if (progressOf(one)) return 'shelfReading';
    return dropped.some(({ id }) => id === one.id) ? 'shelfDropped' : 'shelfPending';
  };

  const closeModal = useCallback(() => setModal(null), []);
  /** Cancelling an edit or a deletion goes back to the series it started from. */
  const backToDetail = () => setModal(series?.fromDetail ? { ...series, name: 'detail' } : null);
  const stepDetail = useCallback(
    (step: 1 | -1) => series && setModal({ ...series, id: siblings[position + step] ?? series.id }),
    [series, siblings, position]
  );

  /** The ones on the other shelves that are this one, by its link or by any of its titles. */
  const sameSeries = (values: FormValues) => {
    const { title, authors } = values;
    const facts = factsFound(values);
    // What was found also has its own title, which may have been changed in the form.
    return findSame({ ...facts, title, authors, names: [...(facts.names ?? []), facts.title ?? ''] });
  };
  /** The one that has just left "Leyendo" or "Pendientes". Its sheet opens as soon as the collection has it. */
  const [arrival, setArrival] = useState('');
  useEffect(() => {
    if (!arrival || !byId.has(arrival)) return;
    setArrival('');
    const ids = visibleIds.current;
    // The filters may leave it out.
    setModal({ name: 'detail', id: arrival, list: ids.includes(arrival) ? ids : [arrival], fromDetail: false });
  }, [arrival, byId]);

  const add = async (values: FormValues) => {
    const { shelf: target } = values;
    if (target === 'read') {
      // Once read, it is on no other shelf.
      const others = [values.pendingId, ...sameSeries(values)].filter(Boolean);
      const id = await save(mangaOf(values), [...new Set(others)]);
      if (!id) return false;
      setShelf('read');
      setPage(1);
      if (values.pendingId) setArrival(id);
      return true;
    }
    try {
      const same = sameSeries(values).find((id) => byId.has(id));
      await savePending(pendingInputOf(values), target, same);
      const name = values.title.trim();
      notify(t('noticeAdded', { shelf: t(target === 'reading' ? 'shelfReading' : 'shelfPending'), name }));
      setShelf(target);
      setPage(1);
      return true;
    } catch (error) {
      console.error('[desubase] Saving failed', error);
      notify(t('noticeSaveError'), 'error');
      return false;
    }
  };
  /** The cover has to be ready before the form opens, to know later whether it was changed. */
  const openEdit = async (target: PendingManga, field?: Fillable) => {
    const { progress, pending: facts } = target;
    const coverImage = await adoptCover(facts);
    editing.current = fillForm({ ...emptyForm(), shelf: progress ? 'reading' : 'pending' }, facts, coverImage);
    setModal((current) =>
      current && 'id' in current ? { ...current, name: 'edit', fromDetail: true, field } : current
    );
  };
  const saveEdit = async (values: FormValues) => {
    if (!manga) return false;
    if (values.shelf === 'read') return !!(await save({ ...mangaOf(values), id: manga.id }));
    const input = pendingInputOf(values);
    // The catalogue keeps giving its cover while it is not replaced.
    const isNew = values.coverImage !== editing.current?.coverImage;
    try {
      await savePending({ ...input, coverImage: isNew ? values.coverImage : '' }, undefined, manga.id);
      notify(t('noticeSaved', { name: input.title }));
      return true;
    } catch (error) {
      console.error('[desubase] Saving failed', error);
      notify(t('noticeSaveError'), 'error');
      return false;
    }
  };

  /** Going through the ones that lack something, the next one follows as soon as it is given. */
  const afterEdit = (values: FormValues) => {
    if (!series || !gap || hasGap(values, gap) || view !== 'database') return backToDetail();
    const next = siblings[position + 1];
    setModal(next ? { ...series, id: next, name: 'detail' } : null);
  };

  /** Returns its id, or nothing when it could not be saved. */
  const save = async (input: MangaInput, pendingIds: string[] = []) => {
    try {
      const { id } = await saveManga(input);
      if (pendingIds.length)
        await markRead(pendingIds, id).catch((error) => console.error('[desubase] Not marked as read', error));
      notify(t('noticeSaved', { name: input.title }));
      return id;
    } catch (error) {
      console.error('[desubase] Saving failed', error);
      notify(t('noticeSaveError'), 'error');
    }
  };
  const remove = async (target: Manga) => {
    try {
      await (pendingOf(target) ? deleteAdded : deleteManga)(target.id);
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

  /* ---- Series still to read ---- */

  /** Takes it to "Add" with everything filled in but the score. */
  const startReading = async (target: PendingManga) => {
    const coverImage = await adoptCover(target.pending);
    keepDraft(formOfPending(target, coverImage));
    setModal(null);
    go('add');
  };
  const askToRead = (target: PendingManga) => {
    if (series && hasDraft() && readDraft().pendingId !== target.id) setModal({ ...series, name: 'replaceDraft' });
    else void startReading(target);
  };
  const undoing = (undo: Undo, after = () => {}) => ({
    label: t('undo'),
    icon: 'undo' as const,
    run: () => {
      undo().then(after, (error) => {
        console.error('[desubase] The decision was not taken back', error);
        notify(t('noticeSaveError'), 'error');
      });
    },
  });
  /** `goesOn`: shows the next one of the list, to go through many of them. */
  const decide = async (
    target: PendingManga,
    decision: typeof dropPending,
    notice: 'noticeDropped' | 'noticeRecovered' | 'noticeBegun',
    goesOn = false
  ) => {
    try {
      const undo = await decision(target.id);
      const next = goesOn && siblings[position + 1];
      const back = () =>
        goesOn &&
        series &&
        // Not over something else that was opened meanwhile.
        setModal((current) => (current && current.name !== 'detail' ? current : { ...series, id: target.id }));
      notify(t(notice, { name: target.title }), 'info', undoing(undo, back));
      setModal(series && next ? { ...series, id: next } : null);
    } catch (error) {
      console.error('[desubase] The decision was not saved', error);
      notify(t('noticeSaveError'), 'error');
    }
  };

  /* ---- Series being read ---- */

  const behind = useMemo(
    () =>
      reading.filter(
        ({ pending: { chapter }, progress }) => chapter && (progress?.seen === undefined || progress.fresh)
      ),
    [reading]
  );
  const catchUp = async (targets: PendingManga[], notice: string) => {
    try {
      const undo = await markUpToDate(targets.map((target) => target.pending));
      notify(notice, 'success', undoing(undo));
    } catch (error) {
      console.error('[desubase] The chapters were not marked', error);
      notify(t('noticeSaveError'), 'error');
    }
  };

  const setChapter = async (target: PendingManga, chapter: string) => {
    try {
      await markChapter(target.id, chapter);
    } catch (error) {
      console.error('[desubase] The chapter was not saved', error);
      notify(t('noticeSaveError'), 'error');
    }
  };

  /* ---- Moving around ---- */

  const changeView = (next: MainView) => {
    setOpenRail(null);
    go(next);
  };
  /** From a search without results to the form, with the title written. */
  const startAdding = (title: string) => {
    if (title) keepDraft({ ...emptyForm(), shelf, title });
    setModal(null);
    go('add');
  };
  const askToAdd = (title: string) => {
    if (title && hasDraft() && !sameTitle(readDraft().title, title)) setModal({ name: 'replaceDraftWith', title });
    else if (hasDraft()) go('add');
    else startAdding(title);
  };
  const showAuthor = (author: string) => {
    setModal(null);
    setSearchMemory({ query: author, shown: 36 });
    setSearchCount((n) => n + 1);
    go('search', { fromTop: true });
  };
  const showFiltered = (limits: Partial<MangaFilter>) => {
    setModal(null);
    setOpenRail(null);
    setShelf('read');
    changeFilter({ ...DEFAULT_FILTER, ...limits });
    go('database', { fromTop: true });
  };
  const showPublisher = (name: string) => {
    const names = uniqueSorted(mangas.map(({ publisher }) => publisher));
    showFiltered({ publishers: [names.find((other) => plain(other) === plain(name)) ?? name] });
  };

  const lastChange = useMemo(() => mangas.reduce((latest, item) => Math.max(latest, revOf(item)), 0), [mangas]);
  const isWaiting =
    (!mangas.length && (status === 'loading' || !boot.done)) || (chosenShelf !== 'read' && !shelvesLoaded);

  const renderSection = () => {
    if (status === 'error') {
      return (
        <EmptyState key="error" symbol="database" title={t('loadErrorTitle')} text={t('loadErrorText')}>
          <button type="button" onClick={retry} className="ds-main ui-hover">
            <Icon name="refresh" size={16} />
            {t('retry')}
          </button>
        </EmptyState>
      );
    }
    if (view === 'add') {
      return (
        <AddView
          key="add"
          mangas={everything}
          shelf={shelf}
          canChoose={sync.place !== 'claude'}
          canLookUp={sync.place === 'github'}
          onSave={add}
          onLeave={() => go('database')}
          cancelRef={cancelAdd}
        />
      );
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
          reading={reading}
          pending={pending}
          dropped={dropped}
          viewMode={viewMode}
          columns={columns}
          memory={searchMemory}
          onOpen={openFromSearch}
          onAdd={askToAdd}
        />
      );
    }
    return (
      <DatabaseView
        key={`database-${shelf}`}
        mangas={visible}
        field={field}
        segments={segments}
        page={page}
        pages={pages}
        itemsPerPage={perPage}
        viewMode={viewMode}
        columns={columns}
        onPage={changePage}
        onOpen={openFromDatabase}
        showGaps={!!gap}
        shelves={
          (available.pending || available.reading) && (
            <Shelves
              shelf={shelf}
              counts={{
                read: mangas.length,
                reading: available.reading ? reading.length : undefined,
                pending: available.pending ? pending.length : undefined,
              }}
              fresh={reading.filter(({ progress }) => progress?.fresh).length}
              onPick={changeShelf}
            />
          )
        }
        empty={
          <EmptyShelf
            shelf={shelf}
            filter={filter}
            onFilter={changeFilter}
            pendingFilter={pendingFilter}
            onPendingFilter={changePendingFilter}
            onAdd={() => go('add')}
            onImport={() => setModal({ name: 'import' })}
          />
        }
      />
    );
  };

  /** The form only holds one series at a time. */
  const renderReplaceDraft = (onConfirm: () => void, onCancel: () => void) => (
    <ConfirmModal title={t('replaceDraftTitle')} confirmLabel={t('goOn')} onCancel={onCancel} onConfirm={onConfirm}>
      <p className="ds-p">{t('replaceDraftText', { name: readDraft().title.trim() || t('replaceDraftUntitled') })}</p>
    </ConfirmModal>
  );

  const renderModal = () => {
    if (!modal) return null;
    if ('id' in modal) {
      if (!manga) return null;
      const sheet = {
        manga,
        shelf: shelfNameOf(manga),
        position,
        total: siblings.length,
        onStep: stepDetail,
        onAuthor: showAuthor,
        onClose: closeModal,
      };
      if (modal.name === 'edit' && editing.current) {
        return (
          <EditModal
            id={manga.id}
            initial={editing.current}
            field={modal.field}
            mangas={everything}
            onSave={saveEdit}
            onSaved={afterEdit}
            onClose={backToDetail}
          />
        );
      }
      const unread = pendingOf(manga) && (manga as PendingManga);
      if (unread && modal.name === 'replaceDraft') {
        return renderReplaceDraft(
          () => void startReading(unread),
          () => setModal({ ...modal, name: 'detail' })
        );
      }
      const askToDelete = () => setModal({ ...modal, name: 'delete', fromDetail: true });
      if (modal.name === 'delete') {
        return <DeleteModal manga={manga} onConfirm={() => remove(manga)} onCancel={backToDetail} />;
      }
      if (unread?.progress) {
        return (
          <ReadingModal
            {...sheet}
            series={unread.pending}
            progress={unread.progress}
            onUpToDate={() => void catchUp([unread], t('noticeUpToDate', { name: unread.title }))}
            onChapter={(chapter) => void setChapter(unread, chapter)}
            onFinish={() => askToRead(unread)}
            onReturn={() => decide(unread, recoverPending, 'noticeRecovered')}
            onEdit={(fact) => void openEdit(unread, fact)}
            onDelete={unread.added ? askToDelete : undefined}
          />
        );
      }
      if (unread) {
        return (
          <PendingModal
            {...sheet}
            series={unread.pending}
            dropped={dropped.includes(unread)}
            onBegin={() => decide(unread, beginPending, 'noticeBegun')}
            onRead={() => askToRead(unread)}
            onDrop={() => decide(unread, dropPending, 'noticeDropped', true)}
            onRecover={() => decide(unread, recoverPending, 'noticeRecovered', true)}
            onEdit={(fact) => void openEdit(unread, fact)}
            onDelete={unread.added ? askToDelete : undefined}
          />
        );
      }
      return (
        <DetailModal
          {...sheet}
          onEdit={(field) => {
            editing.current = formOf(manga);
            setModal({ ...modal, name: 'edit', fromDetail: true, field });
          }}
          onDelete={askToDelete}
          onPublisher={showPublisher}
          onYear={(year) => showFiltered({ minYear: year, maxYear: year })}
        />
      );
    }
    switch (modal.name) {
      case 'replaceDraftWith':
        return renderReplaceDraft(() => startAdding(modal.title), closeModal);
      case 'allUpToDate':
        return (
          <ConfirmModal
            title={t('allUpToDateTitle')}
            confirmLabel={t('goOn')}
            onCancel={closeModal}
            onConfirm={() => {
              setModal(null);
              void catchUp(behind, t('noticeAllUpToDate'));
            }}
          >
            <p className="ds-p">{t('allUpToDateText', { n: behind.length })}</p>
          </ConfirmModal>
        );
      case 'index':
        return (
          <IndexModal
            title={t(field)}
            icon={FACT_ICONS[field]}
            segments={segments}
            onSegment={(segment) => jumpTo(() => goToSegment(segment))}
            page={page}
            pages={pages}
            onPage={(n) => jumpTo(() => changePage(n))}
            onClose={closeModal}
          />
        );
      case 'sync':
        return <SyncModal sync={sync} onClose={closeModal} />;
      case 'export':
        return (
          <ExportModal all={mangas} visible={visibleRead} others={{ reading, pending, dropped }} onClose={closeModal} />
        );
      case 'import':
        return <ImportModal onClose={closeModal} />;
      case 'backups':
        return <BackupsModal onClose={closeModal} />;
      case 'maintenance':
        return <MaintenanceModal mangas={mangas} names={names} onClose={closeModal} />;
      case 'statistics':
        return (
          <StatisticsModal mangas={mangas} onFilter={showFiltered} onPublisher={showPublisher} onClose={closeModal} />
        );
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
          onIndex={segments.length > 1 || pages > 1 ? () => setModal({ name: 'index' }) : undefined}
        />
        <LeftRail
          open={openRail === 'left'}
          onOpenChange={(open) => setOpenRail(open ? 'left' : null)}
          field={field}
          onlySorts={shelf === 'reading'}
          restricted={restricted}
          onReset={resetLimits}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          columns={columns}
          onColumnsChange={setColumns}
          segments={segments}
          activeSegment={wantedGroup}
          onSegment={goToSegment}
        >
          {shelf === 'read' && <ReadFilters mangas={mangas} filter={filter} onChange={changeFilter} />}
          {shelf === 'reading' && (
            <ReadingFilters
              filter={readingFilter}
              onChange={changeReadingFilter}
              onAllUpToDate={behind.length ? () => setModal({ name: 'allUpToDate' }) : undefined}
            />
          )}
          {shelf === 'pending' && (
            <PendingFilters
              series={pending}
              dropped={dropped.length}
              filter={pendingFilter}
              onChange={changePendingFilter}
            />
          )}
        </LeftRail>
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
          updateReady={updateReady}
          onOpenModal={(name) => setModal({ name })}
        />
        <div className="flex-1 flex flex-col min-h-screen lg:pl-[72px] lg:pr-[72px]">
          <Header
            filtered={!isDefault}
            onlySorts={shelf === 'reading'}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            alert={needsAttention ? t('syncProblem') : updateReady ? t('updateReady') : undefined}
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
