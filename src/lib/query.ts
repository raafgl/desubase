import type { Translate } from '../i18n';
import type {
  GroupField,
  ItemsPerPage,
  Manga,
  MangaFilter,
  PendingFilter,
  PendingManga,
  ReadingFilter,
  Segment,
  VolumeRange,
} from '../types';
import { hasGap, pendingOf, progressOf } from './pending';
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
  filter.gap !== undefined ||
  [filter.minScore, filter.maxScore, filter.minYear, filter.maxYear].some((limit) => limit !== undefined);

export const isDefaultFilter = (filter: MangaFilter) =>
  !isRestricted(filter) && filter.sortField === 'score' && filter.sortOrder === 'desc';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
/** "¡Yotsuba!" goes under Y. */
const withoutMarks = (text: string) => text.replace(/^[^\p{L}\p{N}]+/u, '');
const byTitle = (a: Manga, b: Manga) => collator.compare(withoutMarks(a.title), withoutMarks(b.title));

/** Where a series being read stands: with chapters to catch up on first. */
const NEWS = ['fresh', 'unmarked', 'done'] as const;
const newsOf = (manga: Manga): (typeof NEWS)[number] => {
  const progress = progressOf(manga);
  if (progress?.fresh) return 'fresh';
  return progress?.seen === undefined ? 'unmarked' : 'done';
};
const chapterDateOf = (manga: Manga) => pendingOf(manga)?.chapterDate ?? '';

const COMPARE: Record<GroupField, (a: Manga, b: Manga) => number> = {
  title: byTitle,
  score: (a, b) => a.score - b.score,
  readingYear: (a, b) => a.readingYear - b.readingYear,
  volumes: (a, b) => a.volumes - b.volumes,
  authors: (a, b) => collator.compare(a.authors, b.authors),
  publicationYear: (a, b) => (a.publicationYear ?? 0) - (b.publicationYear ?? 0),
  demography: (a, b) => collator.compare(a.demography ?? '', b.demography ?? ''),
  publisher: (a, b) => collator.compare(a.publisher ?? '', b.publisher ?? ''),
  news: (a, b) =>
    NEWS.indexOf(newsOf(a)) - NEWS.indexOf(newsOf(b)) || collator.compare(chapterDateOf(b), chapterDateOf(a)),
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
        (!filter.gap || hasGap(manga, filter.gap)) &&
        Math.round(manga.score) >= minScore &&
        Math.round(manga.score) <= maxScore &&
        manga.readingYear >= minYear &&
        manga.readingYear <= maxYear
    )
    .sort((a, b) => direction * COMPARE[filter.sortField](a, b) || COMPARE.score(b, a) || byTitle(a, b));
}

/* ------------------------------------------------------------------ */
/* Series still to read                                                */
/* ------------------------------------------------------------------ */

export const DEFAULT_PENDING_FILTER: PendingFilter = {
  dropped: false,
  sortField: 'title',
  sortOrder: 'asc',
  genres: [],
};

export const isPendingRestricted = ({
  dropped,
  license,
  status,
  volumes,
  genres,
  award,
  mangadex,
  gap,
}: PendingFilter) =>
  dropped || genres.length > 0 || [license, status, volumes, award, mangadex, gap].some((value) => value !== undefined);

export const isDefaultPendingFilter = (filter: PendingFilter) =>
  !isPendingRestricted(filter) && filter.sortField === 'title' && filter.sortOrder === 'asc';

const LICENSED: Record<NonNullable<PendingFilter['license']>, (es: boolean, en: boolean) => boolean> = {
  es: (es) => es,
  en: (_, en) => en,
  both: (es, en) => es && en,
  none: (es, en) => !es && !en,
};

const inRange = (volumes: number, range: VolumeRange) => {
  const [from, to = from] = range.split('-');
  return volumes >= Number(from) && volumes <= (to === '' ? Infinity : Number(to));
};

export function queryPending(series: PendingManga[], filter: PendingFilter) {
  const { license, status, volumes, genres, award, mangadex } = filter;
  const direction = filter.sortOrder === 'desc' ? -1 : 1;
  return series
    .filter((manga) => !filter.gap || hasGap(manga, filter.gap))
    .filter(
      ({ pending }) =>
        (!license || LICENSED[license](!!pending.licenseEs, !!pending.licenseEn)) &&
        // On hiatus or cancelled is not finished either.
        (!status || (pending.status === 'finished') === (status === 'finished')) &&
        (!volumes || inRange(pending.volumes, volumes)) &&
        genres.every((genre) => pending.genres?.includes(genre)) &&
        (!award || !!pending.awards?.some((name) => award === 'any' || name.startsWith(award))) &&
        (!mangadex || !!pending.mangadex === (mangadex === 'yes'))
    )
    .sort((a, b) => direction * COMPARE[filter.sortField](a, b) || byTitle(a, b));
}

/* ------------------------------------------------------------------ */
/* Series being read                                                   */
/* ------------------------------------------------------------------ */

export const DEFAULT_READING_FILTER: ReadingFilter = { sortField: 'news', sortOrder: 'asc' };

export const isDefaultReadingFilter = ({ sortField, sortOrder }: ReadingFilter) =>
  sortField === DEFAULT_READING_FILTER.sortField && sortOrder === DEFAULT_READING_FILTER.sortOrder;

export function queryReading(series: PendingManga[], { sortField, sortOrder }: ReadingFilter) {
  const direction = sortOrder === 'desc' ? -1 : 1;
  return [...series].sort((a, b) => direction * COMPARE[sortField](a, b) || byTitle(a, b));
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

const NEWS_NAMES = { fresh: 'newsFresh', unmarked: 'newsUnmarked', done: 'newsDone' } as const;
const NEWS_SHORT = { fresh: 'newsFreshShort', unmarked: 'newsUnmarkedShort', done: 'newsDone' } as const;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The heading a series falls under when the collection is sorted by `field`. */
export function groupOf(manga: Manga, field: GroupField, t: Translate): { key: string; label: string; short?: string } {
  switch (field) {
    case 'news': {
      const news = newsOf(manga);
      return { key: `news-${news}`, label: t(NEWS_NAMES[news]), short: t(NEWS_SHORT[news]) };
    }
    case 'score':
      return { key: `score-${Math.round(manga.score)}`, label: String(Math.round(manga.score)) };
    case 'readingYear':
      return { key: `year-${manga.readingYear}`, label: String(manga.readingYear || t('none')) };
    case 'publicationYear':
      return { key: `began-${manga.publicationYear}`, label: String(manga.publicationYear || t('none')) };
    case 'volumes': {
      if (!manga.volumes) return { key: 'volumes-0', label: '0' };
      const label = VOLUME_RANGES.find(([limit]) => manga.volumes <= limit)?.[1] ?? '+50';
      return { key: `volumes-${label}`, label };
    }
    case 'authors':
    case 'title': {
      const initial = withoutMarks(plain(manga[field])).charAt(0).toUpperCase();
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

export function buildSegments(mangas: Manga[], field: GroupField, itemsPerPage: ItemsPerPage, t: Translate): Segment[] {
  const segments = new Map<string, Segment>();
  mangas.forEach((manga, index) => {
    const { key, label, short } = groupOf(manga, field, t);
    const segment = segments.get(key);
    if (segment) segment.count++;
    else {
      segments.set(key, {
        key,
        label,
        shortLabel: short ?? (/^\d$/.test(label) ? label.padStart(2, '0') : label.slice(0, 5)),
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
  field: GroupField,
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
