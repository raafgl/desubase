import { saveFile } from '../lib/download';
import { formatAuthors, plain, sameTitle } from '../lib/text';
import { DEMOGRAPHIES, type Manga } from '../types';
import { addMangas, newId, replaceCollection } from './collection';
import { inlineCover, internalizeCover } from './covers';
import { db } from './db';
import { takeSnapshot } from './snapshots';

export type FileFormat = 'xlsx' | 'csv' | 'json';
const FILE_NAME = 'Desubase';

/* ------------------------------------------------------------------ */
/* Columns                                                             */
/* ------------------------------------------------------------------ */

type ColumnKey =
  | 'id'
  | 'title'
  | 'originalTitle'
  | 'authors'
  | 'artist'
  | 'volumes'
  | 'readingYear'
  | 'score'
  | 'demography'
  | 'publisher'
  | 'magazine'
  | 'genres'
  | 'notes'
  | 'coverImage'
  | 'createdAt';

interface Column {
  key: ColumnKey;
  header: { es: string; en: string };
  width: number;
  /** Other headings accepted when importing. */
  aliases?: string[];
}

/** One table for both directions: whatever the app exports, it can read back. */
const COLUMNS: Column[] = [
  { key: 'title', header: { es: 'Título', en: 'Title' }, width: 32, aliases: ['nombre', 'name'] },
  { key: 'authors', header: { es: 'Autores', en: 'Authors' }, width: 28, aliases: ['autor(es)', 'autor', 'author'] },
  { key: 'volumes', header: { es: 'Tomos', en: 'Volumes' }, width: 9, aliases: ['volumenes', 'vols'] },
  {
    key: 'readingYear',
    header: { es: 'Año de lectura', en: 'Reading year' },
    width: 14,
    aliases: ['ano', 'year', 'readingyear'],
  },
  { key: 'score', header: { es: 'Nota', en: 'Score' }, width: 8, aliases: ['nota (0-10)', 'puntuacion', 'rating'] },
  { key: 'demography', header: { es: 'Demografía', en: 'Demography' }, width: 14 },
  { key: 'publisher', header: { es: 'Editorial', en: 'Publisher' }, width: 20 },
  { key: 'notes', header: { es: 'Notas', en: 'Notes' }, width: 40, aliases: ['comentarios', 'comments'] },
  {
    key: 'originalTitle',
    header: { es: 'Título original', en: 'Original title' },
    width: 20,
    aliases: ['originaltitle'],
  },
  { key: 'artist', header: { es: 'Dibujo', en: 'Artist' }, width: 20, aliases: ['artista/dibujante', 'dibujante'] },
  { key: 'magazine', header: { es: 'Revista', en: 'Magazine' }, width: 18 },
  { key: 'genres', header: { es: 'Géneros', en: 'Genres' }, width: 24, aliases: ['genero'] },
  {
    key: 'coverImage',
    header: { es: 'Portada (enlace)', en: 'Cover (link)' },
    width: 24,
    aliases: ['cover', 'cover image', 'coverimage', 'imagen', 'image url'],
  },
  {
    key: 'createdAt',
    header: { es: 'Fecha de registro', en: 'Date added' },
    width: 24,
    aliases: ['fecha registro', 'createdat'],
  },
  { key: 'id', header: { es: 'ID', en: 'ID' }, width: 26 },
];

const HEADINGS = new Map<string, ColumnKey>(
  COLUMNS.flatMap(({ key, header, aliases = [] }) =>
    [header.es, header.en, key, ...aliases].map((heading) => [plain(heading).trim(), key] as const)
  )
);

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */

const cell = (manga: Manga, key: ColumnKey): string | number => {
  // Stored covers only travel in the JSON file: a spreadsheet cell cannot hold an image.
  if (key === 'coverImage') return manga.coverImage.startsWith('http') ? manga.coverImage : '';
  if (key === 'genres') return manga.genres?.join(', ') ?? '';
  return manga[key] ?? '';
};

async function buildTable(mangas: Manga[], language: 'es' | 'en') {
  const xlsx = await import('xlsx');
  const rows = [
    COLUMNS.map((column) => column.header[language]),
    ...mangas.map((m) => COLUMNS.map((c) => cell(m, c.key))),
  ];
  const sheet = xlsx.utils.aoa_to_sheet(rows);
  sheet['!cols'] = COLUMNS.map((column) => ({ wch: column.width }));
  return { xlsx, sheet };
}

const BUILDERS: Record<FileFormat, (mangas: Manga[], language: 'es' | 'en') => Promise<Blob>> = {
  async xlsx(mangas, language) {
    const { xlsx, sheet } = await buildTable(mangas, language);
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, sheet, language === 'es' ? 'Colección' : 'Collection');
    return new Blob([xlsx.write(book, { type: 'array', bookType: 'xlsx' })], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  },
  async csv(mangas, language) {
    const { xlsx, sheet } = await buildTable(mangas, language);
    // Without the byte-order mark, Excel reads accents as other characters.
    return new Blob(['\ufeff', xlsx.utils.sheet_to_csv(sheet)], { type: 'text/csv;charset=utf-8' });
  },
  async json(mangas) {
    const full = await Promise.all(
      mangas.map(async ({ rev: _rev, ...manga }) => ({ ...manga, coverImage: await inlineCover(manga.coverImage) }))
    );
    return new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' });
  },
};

/** Returns the file name and whether it was saved. */
export async function exportFile(format: FileFormat, mangas: Manga[], language: 'es' | 'en') {
  const name = `${FILE_NAME}-${new Date().toLocaleDateString('sv')}.${format}`;
  return { name, saved: await saveFile(name, await BUILDERS[format](mangas, language)) };
}

/* ------------------------------------------------------------------ */
/* Import                                                              */
/* ------------------------------------------------------------------ */

export type ImportErrorCode = 'empty' | 'notSeries' | 'unreadable';
export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode) {
    super(code);
  }
}

const text = (value: unknown) => (value === undefined || value === null ? '' : String(value).trim());
const optional = (value: unknown) => text(value) || undefined;
const list = (value: unknown) => {
  const items = (Array.isArray(value) ? value : text(value).split(/[,;]/)).map(text).filter(Boolean);
  return items.length ? items : undefined;
};
const wholeNumber = (value: unknown, min: number, max: number, fallback: number) => {
  const number = typeof value === 'number' ? value : parseFloat(text(value).replace(',', '.'));
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
};
const demography = (value: unknown) =>
  DEMOGRAPHIES.find(
    (name) => plain(name) === plain(value).trim().replace('shounen', 'shonen').replace('shoujo', 'shojo')
  ) ?? optional(value);
const isoDate = (value: unknown) => {
  const time = Date.parse(text(value));
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
};

type RawSeries = Record<string, unknown>;

/** A clean series from whatever the file had. Covers are kept as they come until the import is confirmed. */
function toManga(raw: RawSeries): Manga | null {
  const title = text(raw.title);
  if (!title) return null;
  const now = new Date().toISOString();
  return {
    id: text(raw.id),
    title,
    authors: formatAuthors(text(raw.authors)),
    volumes: wholeNumber(raw.volumes, 1, 9999, 1),
    readingYear: wholeNumber(raw.readingYear, 1900, 2100, new Date().getFullYear()),
    score: wholeNumber(raw.score, 0, 10, 0),
    coverImage: /^(data:image\/|https?:\/\/)/.test(text(raw.coverImage)) ? text(raw.coverImage) : '',
    demography: demography(raw.demography),
    publisher: optional(raw.publisher),
    notes: optional(raw.notes),
    createdAt: isoDate(raw.createdAt) ?? now,
    updatedAt: isoDate(raw.updatedAt) ?? now,
    originalTitle: optional(raw.originalTitle),
    artist: optional(raw.artist),
    genres: list(raw.genres),
    magazine: optional(raw.magazine),
    publicationYear: raw.publicationYear ? wholeNumber(raw.publicationYear, 1800, 2100, 0) || undefined : undefined,
    status: optional(raw.status),
    tags: list(raw.tags),
    exactReadingDate: optional(raw.exactReadingDate),
  };
}

/** Renames the headings of a file to the app's own field names. */
const renameKeys = (row: RawSeries) => {
  const renamed: RawSeries = {};
  for (const [heading, value] of Object.entries(row)) {
    const key = HEADINGS.get(plain(heading).trim()) ?? heading;
    if (renamed[key] === undefined || renamed[key] === '') renamed[key] = value;
  }
  return renamed;
};

/** UTF-8 first; files saved by older versions of Excel use the Windows encoding. */
function decodeText(buffer: ArrayBuffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}

async function readRows(file: File): Promise<RawSeries[]> {
  const buffer = await file.arrayBuffer();
  if (!buffer.byteLength) throw new ImportError('empty');
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'json') {
    const parsed: unknown = JSON.parse(decodeText(buffer));
    if (!Array.isArray(parsed)) throw new ImportError('notSeries');
    return parsed.filter((row): row is RawSeries => !!row && typeof row === 'object');
  }
  const xlsx = await import('xlsx');
  const book =
    extension === 'csv'
      ? xlsx.read(decodeText(buffer), { type: 'string', raw: true })
      : xlsx.read(buffer, { type: 'array' });
  const sheet = book.Sheets[book.SheetNames[0]];
  return sheet ? xlsx.utils.sheet_to_json<RawSeries>(sheet) : [];
}

export interface ImportPlan {
  fileName: string;
  /** Every series in the file, already matched with the collection. */
  series: Manga[];
  added: Manga[];
  /** Series of the file that are already in the collection. */
  known: number;
  /** Series of the collection that are not in the file. */
  absent: number;
}

/** Reads a file and compares it with the collection. Nothing is saved yet. */
export async function planImport(file: File): Promise<ImportPlan> {
  let rows: RawSeries[];
  try {
    rows = await readRows(file);
  } catch (error) {
    throw error instanceof ImportError ? error : new ImportError('unreadable');
  }
  if (!rows.length) throw new ImportError('empty');

  const current = await db.mangas.toArray();
  const byId = new Map(current.map((manga) => [manga.id, manga]));
  const matched = new Set<string>();
  const used = new Set<string>();
  const series: Manga[] = [];
  const added: Manga[] = [];

  for (const row of rows) {
    const manga = toManga(renameKeys(row));
    if (!manga) continue;
    const existing =
      byId.get(manga.id) ??
      current.find(
        (other) =>
          !matched.has(other.id) && sameTitle(other.title, manga.title) && sameTitle(other.authors, manga.authors)
      );
    if (existing && !matched.has(existing.id)) {
      matched.add(existing.id);
      // Spreadsheets carry no covers and few of the extra fields: keep what the collection already has.
      const filled = Object.fromEntries(
        Object.entries(manga).filter(([, value]) => value !== undefined && value !== '')
      );
      series.push({ ...existing, ...filled, id: existing.id, createdAt: existing.createdAt });
    } else {
      if (!manga.id || used.has(manga.id) || byId.has(manga.id)) manga.id = newId();
      series.push(manga);
      added.push(manga);
    }
    used.add(series[series.length - 1].id);
  }
  if (!series.length) throw new ImportError('notSeries');
  return { fileName: file.name, series, added, known: matched.size, absent: current.length - matched.size };
}

/** `add` keeps the collection and adds what is new; `replace` leaves only what the file has. */
export async function applyImport(plan: ImportPlan, mode: 'add' | 'replace') {
  const incoming = mode === 'add' ? plan.added : plan.series;
  const ready: Manga[] = [];
  for (const manga of incoming) {
    ready.push({ ...manga, coverImage: await internalizeCover(manga.coverImage).catch(() => '') });
  }
  await takeSnapshot('import');
  if (mode === 'add') await addMangas(ready);
  else await replaceCollection(ready);
  return ready.length;
}
