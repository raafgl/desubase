export type Demography = 'Shonen' | 'Shojo' | 'Seinen' | 'Josei' | 'Kodomo' | '';

export interface Manga {
  id: string;
  coverImage: string;
  title: string;
  authors: string;
  volumes: number;
  readingYear: number;
  score: number; // 0.0 - 10.0
  createdAt: string;
  updatedAt: string;

  demography?: string;
  publisher?: string; // Editorial

  // Future extension fields
  originalTitle?: string;
  artist?: string;
  genres?: string[];
  magazine?: string;
  publicationYear?: number;
  status?: string;
  tags?: string[];
  exactReadingDate?: string;
  
  notes?: string;
}

export type ViewMode = 'grid' | 'list';

export type GridColumns = 5 | 6 | 7 | 8;

export type MainView = 'add' | 'database' | 'search';

export type SortField = 'score' | 'title' | 'readingYear' | 'volumes' | 'demography' | 'publisher';

export type SortOrder = 'asc' | 'desc';

export interface MangaFilter {
  searchQuery: string;
  sortField: SortField;
  sortOrder: SortOrder;
  selectedGenre?: string;
  selectedDemography?: string;
  selectedPublisher?: string;
  minScore?: number;
  selectedYear?: number;
  onlyFavorites?: boolean;
}

export interface BackupItem {
  fileName: string;
  createdAt: string;
  sizeBytes: number;
  itemCount: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  timestamp?: string;
}

export interface ImportedMetadata {
  title: string;
  authors: string;
  volumes: number;
  readingYear: number;
  score: number;
  coverImage: string;
  demography?: string;
  originalTitle?: string;
  artist?: string;
  genres?: string[];
  publisher?: string;
  magazine?: string;
  publicationYear?: number;
  status?: string;
}

/** A quick-navigation section in the database view (e.g. all mangas scored 9). */
export interface Segment {
  key: string;
  label: string;
  count: number;
  page?: number;
}
