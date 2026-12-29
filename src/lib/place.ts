import type { MainView, MangaFilter, PendingFilter, ReadingFilter, Shelf } from '../types';
import { DEFAULT_FILTER, DEFAULT_PENDING_FILTER, DEFAULT_READING_FILTER } from './query';
import { entry } from './entry';
import { readSetting, writeSetting } from './storage';

/**
 * Where someone was. The shelf and the order of each one last from one visit to
 * the next. The rest (section, filters, page, scroll and search) only survives a
 * reload, so that a filter from another day never hides series.
 */
export interface Place {
  view: MainView;
  shelf: Shelf;
  filter: MangaFilter;
  readingFilter: ReadingFilter;
  pendingFilter: PendingFilter;
  page: number;
  scroll: number;
  search: { query: string; shown: number };
}

const LASTING = 'desubase-shelf';
/** `theme-init.js` reads its `view` too. */
const VISIT = 'desubase-visit';

const SHELVES: Shelf[] = ['read', 'reading', 'pending'];
const SORTS = {
  filter: ['score', 'title', 'readingYear', 'volumes', 'demography', 'publisher'],
  readingFilter: ['news', 'title', 'authors', 'volumes'],
  pendingFilter: ['title', 'authors', 'publicationYear', 'volumes'],
};
type FilterName = keyof typeof SORTS;

const orderOf = ({ sortField, sortOrder }: { sortField: string; sortOrder: string }) => ({ sortField, sortOrder });

/** A saved filter over the usual one, unless it comes from a version that sorted in another way. */
function withSaved<T extends object>(name: FilterName, usual: T, saved: unknown): T {
  if (!saved || typeof saved !== 'object') return usual;
  const { sortField, sortOrder } = saved as Record<string, unknown>;
  const isKnown = SORTS[name].includes(String(sortField)) && (sortOrder === 'asc' || sortOrder === 'desc');
  return isKnown ? { ...usual, ...saved } : usual;
}

const parse = (text: string | null): Record<string, unknown> => {
  try {
    const value: unknown = JSON.parse(text ?? '');
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

export function readPlace(): Place {
  const lasting = parse(readSetting(LASTING));
  const visit = parse(readSetting(VISIT, 'session'));
  const filterOf = <T extends object>(name: FilterName, usual: T) =>
    withSaved(name, withSaved(name, usual, lasting[name]), visit[name]);
  const search = visit.search as Place['search'] | undefined;
  return {
    view: entry.view ?? (visit.view === 'add' || visit.view === 'search' ? visit.view : 'database'),
    shelf: SHELVES.find((shelf) => shelf === lasting.shelf) ?? 'read',
    filter: filterOf('filter', DEFAULT_FILTER),
    readingFilter: filterOf('readingFilter', DEFAULT_READING_FILTER),
    pendingFilter: filterOf('pendingFilter', DEFAULT_PENDING_FILTER),
    page: Number(visit.page) || 1,
    scroll: entry.view ? 0 : Number(visit.scroll) || 0,
    search: { query: search?.query ?? '', shown: search?.shown ?? 36 },
  };
}

export function keepPlace(place: Place) {
  const { shelf, filter, readingFilter, pendingFilter } = place;
  writeSetting(
    LASTING,
    JSON.stringify({
      shelf,
      filter: orderOf(filter),
      readingFilter: orderOf(readingFilter),
      pendingFilter: orderOf(pendingFilter),
    })
  );
  writeSetting(VISIT, JSON.stringify(place), 'session');
}
