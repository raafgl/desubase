import type { Translate } from '../i18n';
import type { ItemsPerPage, Manga, MangaFilter, Segment, SortField } from '../types';
import { plain } from './text';

export const DEFAULT_FILTER: MangaFilter = {
  sortField: 'score',
  sortOrder: 'desc',
  demographies: [],
  publishers: [],
};

export const isRestricted = (filter: MangaFilter) =>
  filter.demographies.length > 0 ||
  filter.publishers.length > 0 ||
  [filter.minScore, filter.maxScore, filter.minYear, filter.maxYear].some((limit) => limit !== undefined);

export const isDefaultFilter = (filter: MangaFilter) =>
  !isRestricted(filter) && filter.sortField === 'score' && filter.sortOrder === 'desc';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const byTitle = (a: Manga, b: Manga) => collator.compare(a.title, b.title);

const COMPARE: Record<SortField, (a: Manga, b: Manga) => number> = {
  title: byTitle,
  score: (a, b) => a.score - b.score,
  readingYear: (a, b) => a.readingYear - b.readingYear,
  volumes: (a, b) => a.volumes - b.volumes,
  demography: (a, b) => collator.compare(a.demography ?? '', b.demography ?? ''),
  publisher: (a, b) => collator.compare(a.publisher ?? '', b.publisher ?? ''),
};

export function queryMangas(mangas: Manga[], filter: MangaFilter) {
  const demographies = new Set(filter.demographies.map(plain));
  const publishers = new Set(filter.publishers.map(plain));
  const { minScore = -Infinity, maxScore = Infinity, minYear = -Infinity, maxYear = Infinity } = filter;
  const direction = filter.sortOrder === 'desc' ? -1 : 1;
  return mangas
    .filter(
      (manga) =>
        (!demographies.size || demographies.has(plain(manga.demography).trim())) &&
        (!publishers.size || publishers.has(plain(manga.publisher).trim())) &&
        Math.round(manga.score) >= minScore &&
        Math.round(manga.score) <= maxScore &&
        manga.readingYear >= minYear &&
        manga.readingYear <= maxYear
    )
    .sort((a, b) => direction * COMPARE[filter.sortField](a, b) || COMPARE.score(b, a) || byTitle(a, b));
}

/* ------------------------------------------------------------------ */
/* Groups                                                              */
/* ------------------------------------------------------------------ */

const VOLUME_RANGES: [limit: number, label: string][] = [
  [5, '1-5'],
  [10, '6-10'],
  [20, '11-20'],
  [30, '21-30'],
  [40, '31-40'],
  [50, '41-50'],
];

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The heading a series falls under when the collection is sorted by `field`. */
export function groupOf(manga: Manga, field: SortField, t: Translate): { key: string; label: string } {
  switch (field) {
    case 'score':
      return { key: `score-${Math.round(manga.score)}`, label: String(Math.round(manga.score)) };
    case 'readingYear':
      return { key: `year-${manga.readingYear}`, label: String(manga.readingYear || t('none')) };
    case 'volumes': {
      const label = VOLUME_RANGES.find(([limit]) => manga.volumes <= limit)?.[1] ?? '+50';
      return { key: `volumes-${label}`, label };
    }
    case 'title': {
      const initial = plain(manga.title).trim().charAt(0).toUpperCase();
      const label = /[A-Z]/.test(initial) ? initial : '#';
      return { key: `letter-${label}`, label };
    }
    case 'demography':
    case 'publisher': {
      const value = manga[field]?.trim();
      return { key: `${field}-${plain(value)}`, label: value ? capitalize(value) : t('none') };
    }
  }
}

export interface Group {
  key: string;
  label: string;
  mangas: Manga[];
  /** Size of the whole group, which may continue on other pages. */
  total: number;
}

export function buildSegments(mangas: Manga[], field: SortField, itemsPerPage: ItemsPerPage, t: Translate): Segment[] {
  const segments = new Map<string, Segment>();
  mangas.forEach((manga, index) => {
    const { key, label } = groupOf(manga, field, t);
    const segment = segments.get(key);
    if (segment) segment.count++;
    else {
      segments.set(key, {
        key,
        label,
        shortLabel: /^\d$/.test(label) ? label.padStart(2, '0') : label.slice(0, 5),
        count: 1,
        page: itemsPerPage === 'all' ? 1 : Math.floor(index / itemsPerPage) + 1,
      });
    }
  });
  return [...segments.values()];
}

export const pageCount = (total: number, itemsPerPage: ItemsPerPage) =>
  itemsPerPage === 'all' ? 1 : Math.max(1, Math.ceil(total / itemsPerPage));

export function buildPage(
  mangas: Manga[],
  field: SortField,
  page: number,
  itemsPerPage: ItemsPerPage,
  segments: Segment[],
  t: Translate
): Group[] {
  const visible = itemsPerPage === 'all' ? mangas : mangas.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  const totals = new Map(segments.map((segment) => [segment.key, segment.count]));
  const groups = new Map<string, Group>();
  for (const manga of visible) {
    const { key, label } = groupOf(manga, field, t);
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { key, label, mangas: [], total: totals.get(key) ?? 0 }));
    group.mangas.push(manga);
  }
  return [...groups.values()];
}
