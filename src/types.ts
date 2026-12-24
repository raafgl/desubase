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

export type MainView = 'add' | 'database' | 'search';
export type ViewMode = 'grid' | 'list';
export type GridColumns = 5 | 6 | 7 | 8;
export type ItemsPerPage = number | 'all';

export type SortField = 'score' | 'title' | 'readingYear' | 'volumes' | 'demography' | 'publisher';
export type SortOrder = 'asc' | 'desc';

export interface MangaFilter {
  sortField: SortField;
  sortOrder: SortOrder;
  /** Empty lists and undefined limits mean "no restriction". */
  demographies: string[];
  publishers: string[];
  minScore?: number;
  maxScore?: number;
  minYear?: number;
  maxYear?: number;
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
}

/** Modals opened from the menu. */
export type MenuModal = 'sync' | 'export' | 'import' | 'backups' | 'maintenance' | 'statistics' | 'deleteAll';
