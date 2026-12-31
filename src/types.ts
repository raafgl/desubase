import type { IconName } from './components/ui/Icon';

export const DEMOGRAPHIES = ['Shonen', 'Seinen', 'Shojo', 'Josei', 'Kodomo'] as const;

export interface Manga {
  id: string;
  title: string;
  /** Comma-separated names. */
  authors: string;
  volumes: number;
  readingYear: number;
  /** Whole number from 0 to 10. */
  score: number;
  /** `cover:<hash>` (a file in the covers table), an https link, or empty. Older records may still hold a data URL. */
  coverImage: string;
  demography?: string;
  publisher?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  /** Milliseconds of the last change on any device; the newest one wins when syncing. */
  rev?: number;

  // Not shown in the app, but kept when they come in an imported file.
  originalTitle?: string;
  artist?: string;
  genres?: string[];
  magazine?: string;
  publicationYear?: number;
  status?: string;
  tags?: string[];
  exactReadingDate?: string;
}

/** A series still to read, as the catalogue describes it. */
export interface PendingSeries {
  id: string;
  /** The one to show: Spanish edition, English edition or romaji, in that order. */
  title: string;
  titleEs?: string;
  titleEn?: string;
  romaji?: string;
  /** Other titles, only for searching. */
  names?: string[];
  /** Comma-separated names. */
  authors: string;
  /** 0 when no volume has come out yet. */
  volumes: number;
  /** Year it began in Japan. */
  year: number;
  status: 'finished' | 'ongoing' | 'hiatus' | 'cancelled';
  demography?: string;
  /** The original, Japanese one, as in the collection. */
  publisher?: string;
  /** Publishers of the Spanish and English editions. */
  licenseEs?: string;
  licenseEn?: string;
  /** In Spanish, the most telling first. */
  genres?: string[];
  awards?: string[];
  /** Its page on MangaUpdates. */
  url?: string;
  /** Has chapters in English on MangaDex. */
  mangadex?: boolean;
  cover?: boolean;
  /** A cover of the collection's own ones, put by hand or found with its link. It goes before the catalogue's. */
  coverImage?: string;
  mangadexId?: string;
  mangaupdatesId?: number;

  // Only in the ones being read, brought up to date every day.
  /** The last one out, on MANGA Plus when it is there. */
  chapter?: string;
  /** YYYY-MM-DD. */
  chapterDate?: string;
  /** Only on MANGA Plus. */
  chapterUrl?: string;
}
/** What was added or corrected in the app about a series still to read or being read. The newest one wins when syncing. */
export interface OwnSeries {
  id: string;
  rev: number;
  /** The whole series, when it was added in the app and not taken from the lists. */
  base?: Omit<PendingSeries, 'id'>;
  /** It was added here and then deleted. Kept so that no device or list brings it back. */
  deleted?: boolean;
  /** The corrections. They go before what the lists say; an empty one removes the fact. */
  edits?: { [K in EditableFact]?: PendingSeries[K] | null };
  /** The volumes the lists gave when they were corrected. Once the lists change, they are right again. */
  volumesBefore?: number;
  coverImage?: string;
  /** Where the store keeps the cover file, when it has it. */
  coverKey?: string;
}
export type EditableFact =
  | 'title'
  | 'authors'
  | 'volumes'
  | 'year'
  | 'status'
  | 'demography'
  | 'publisher'
  | 'licenseEs'
  | 'licenseEn'
  | 'genres';

/** How far someone is with a series being read. */
export interface Progress {
  /** The last chapter read. Absent until it is marked for the first time. */
  seen?: string;
  /** Chapters out since then. */
  fresh: number;
}
/** A series still to read, or being read, in the shape the views understand. It is never saved in the collection. */
export type PendingManga = Manga & {
  pending: PendingSeries;
  progress?: Progress;
  /** It was added in the app, so it can also be deleted. */
  added?: boolean;
};

/** The parts of the database. */
export type Shelf = 'read' | 'reading' | 'pending';

export type MainView = 'add' | 'database' | 'search';
export type ViewMode = 'grid' | 'list';
export type GridColumns = 5 | 6 | 7 | 8;
export type ItemsPerPage = number | 'all';

export type SortField = 'score' | 'title' | 'readingYear' | 'volumes' | 'demography' | 'publisher';
export type SortOrder = 'asc' | 'desc';
export type PendingSortField = 'title' | 'authors' | 'publicationYear' | 'volumes';
export type ReadingSortField = 'news' | 'title' | 'authors' | 'volumes';
/** Everything a shelf can be grouped by. */
export type GroupField = SortField | PendingSortField | ReadingSortField;

export interface MangaFilter {
  sortField: SortField;
  sortOrder: SortOrder;
  /** Empty lists and undefined limits mean "no restriction". */
  demographies: string[];
  publishers: string[];
  /** Only the ones that lack this. */
  gap?: Gap | 'any';
  minScore?: number;
  maxScore?: number;
  minYear?: number;
  maxYear?: number;
}

export type VolumeRange = '0' | '1' | '2-5' | '6-10' | '11-20' | '21-';
/** A fact worth completing by hand. */
export type Gap = 'demography' | 'publisher' | 'cover';

export interface PendingFilter {
  /** Dropped series are kept apart, in case one is wanted back. */
  dropped: boolean;
  sortField: PendingSortField;
  sortOrder: SortOrder;
  license?: 'es' | 'en' | 'both' | 'none';
  status?: 'finished' | 'ongoing';
  volumes?: VolumeRange;
  /** A series must have them all. */
  genres: string[];
  award?: 'any' | 'Tsugi Manga' | 'Kono Manga' | 'Manga Taishō';
  mangadex?: 'yes' | 'no';
  /** Only the ones that lack this. */
  gap?: Gap | 'any';
}

export interface ReadingFilter {
  sortField: ReadingSortField;
  sortOrder: SortOrder;
}

/** One group of the database (a score, a year, a publisher…) and the page where it starts. */
export interface Segment {
  key: string;
  label: string;
  shortLabel: string;
  count: number;
  page: number;
}

export type NoticeType = 'success' | 'error' | 'info';
export interface Notice {
  id: number;
  message: string;
  type: NoticeType;
  action?: NoticeAction;
}
export interface NoticeAction {
  label: string;
  icon?: IconName;
  run: () => void;
  /** The notice waits until it is answered. */
  stays?: boolean;
}

/** Modals opened from the menu. */
export type MenuModal = 'sync' | 'export' | 'import' | 'backups' | 'maintenance' | 'statistics' | 'deleteAll';
