import { saveFile } from '../lib/download';
import { formatAuthors, plain, sameTitle } from '../lib/text';
import { type Language, type StringKey, STRINGS } from '../i18n/strings';
import { genreName, STATUS_NAMES } from '../lib/pending';
import { DEMOGRAPHIES, type Manga, type OwnSeries, type PendingManga, type PendingSeries } from '../types';
import { addMangas, newId, replaceCollection } from './collection';
import { countMissingCovers, inlineCover, internalizeCover } from './covers';
import { db, type PendingMark } from './db';
import { addDecisions, restoreDecisions } from './restore';
import { type Decisions, readDecisions, takeSnapshot } from './snapshots';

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

const tableOf = (mangas: Manga[], language: 'es' | 'en') => [
  COLUMNS.map((column) => column.header[language]),
  ...mangas.map((manga) => COLUMNS.map((column) => cell(manga, column.key))),
];

/** The series that are not in "Leídas", by shelf. */
export type OtherShelves = Record<'reading' | 'pending' | 'dropped', PendingManga[]>;

const SHELF_HEADER = { es: 'Estantería', en: 'Shelf' };
const OTHER_SHELVES = [
  ['reading', 'shelfReading'],
  ['pending', 'shelfPending'],
  ['dropped', 'shelfDropped'],
] as const;

/** What is known of a series that has not been read. */
const OTHER_COLUMNS: {
  heading: StringKey;
  width: number;
  of: (series: PendingManga, language: Language) => string | number | undefined;
}[] = [
  { heading: 'title', width: 32, of: ({ title }) => title },
  { heading: 'authors', width: 28, of: ({ authors }) => authors },
  { heading: 'volumes', width: 9, of: ({ volumes }) => volumes },
  { heading: 'demography', width: 14, of: ({ demography }) => demography },
  { heading: 'publisher', width: 20, of: ({ publisher }) => publisher },
  { heading: 'readUpTo', width: 16, of: ({ progress }) => progress?.seen && Number(progress.seen) },
  { heading: 'lastChapter', width: 16, of: ({ pending }) => pending.chapter && Number(pending.chapter) },
  {
    heading: 'statusInJapan',
    width: 14,
    of: ({ pending }, language) => STRINGS[language][STATUS_NAMES[pending.status]],
  },
  { heading: 'publicationYear', width: 18, of: ({ pending }) => pending.year || '' },
  { heading: 'licenseEs', width: 18, of: ({ pending }) => pending.licenseEs },
  { heading: 'licenseEn', width: 18, of: ({ pending }) => pending.licenseEn },
  {
    heading: 'genres',
    width: 28,
    of: ({ pending }, language) => pending.genres?.map((genre) => genreName(genre, language)).join(', '),
  },
  { heading: 'link', width: 28, of: ({ pending }) => pending.url },
];

const otherTable = (series: PendingManga[], language: Language) => [
  OTHER_COLUMNS.map(({ heading }) => STRINGS[language][heading]),
  ...series.map((one) => OTHER_COLUMNS.map((column) => column.of(one, language) ?? '')),
];

/** One table for every shelf: the columns of the first one, and after them the ones only the others have. */
function wholeTable(mangas: Manga[], others: OtherShelves, language: Language) {
  const [headings, ...rows] = tableOf(mangas, language);
  const names = STRINGS[language];
  const extra = OTHER_COLUMNS.map(({ heading }) => names[heading]).filter((name) => !headings.includes(name));
  const all = [...headings, ...extra];
  return [
    [SHELF_HEADER[language], ...all],
    ...rows.map((row) => [names.shelfRead, ...row, ...extra.map(() => '')]),
    ...OTHER_SHELVES.flatMap(([shelf, name]) => {
      const [own, ...series] = otherTable(others[shelf], language);
      return series.map((row) => [names[name], ...all.map((heading) => row[own.indexOf(heading)] ?? '')]);
    }),
  ];
}

/** The JSON file with the three shelves. The one with only some series read is a plain list. */
interface FullCopy extends Decisions {
  app: 'Desubase';
  version: 1;
  mangas: Manga[];
  /** The lists, for a device that has no store to take them from. Their covers stay in the store. */
  pending: PendingSeries[];
  reading: PendingSeries[];
}

const withCover = async <T extends { coverImage?: string }>(series: T): Promise<T> =>
  series.coverImage ? { ...series, coverImage: await inlineCover(series.coverImage) } : series;

const selfContained = (mangas: Manga[]) =>
  Promise.all(mangas.map(({ rev: _rev, ...manga }) => withCover<Manga>(manga)));

async function buildFullCopy(mangas: Manga[]): Promise<Blob> {
  const { marks, own } = await readDecisions();
  const copy: FullCopy = {
    app: 'Desubase',
    version: 1,
    mangas: await selfContained(mangas),
    marks,
    // The key of a cover only holds for the store it was given by.
    own: await Promise.all(own.map(({ coverKey: _key, ...series }) => withCover<OwnSeries>(series))),
    pending: await db.pending.toArray(),
    reading: await db.reading.toArray(),
  };
  return new Blob([JSON.stringify(copy, null, 2)], { type: 'application/json' });
}

const BUILDERS: Record<FileFormat, (mangas: Manga[], language: Language, others?: OtherShelves) => Promise<Blob>> = {
  async xlsx(mangas, language, others) {
    const { writeXlsx } = await import('./spreadsheet');
    const widths = COLUMNS.map((column) => column.width);
    const names = STRINGS[language];
    const file = writeXlsx([
      // The first one is the one that is read when importing.
      { name: names.shelfRead, rows: tableOf(mangas, language), widths },
      ...OTHER_SHELVES.filter(([shelf]) => others?.[shelf].length).map(([shelf, name]) => ({
        name: names[name],
        rows: otherTable(others![shelf], language),
        widths: OTHER_COLUMNS.map(({ width }) => width),
      })),
    ]);
    return new Blob([file as Uint8Array<ArrayBuffer>], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  },
  async csv(mangas, language, others) {
    const { writeCsv } = await import('./spreadsheet');
    // Without the byte-order mark, Excel reads accents as other characters.
    const table = others ? wholeTable(mangas, others, language) : tableOf(mangas, language);
    return new Blob(['\ufeff', writeCsv(table)], { type: 'text/csv;charset=utf-8' });
  },
  async json(mangas) {
    return new Blob([JSON.stringify(await selfContained(mangas), null, 2)], { type: 'application/json' });
  },
};

/** Returns the file name, whether it was saved and how many covers it lacks. With `others`, every shelf. */
export async function exportFile(format: FileFormat, mangas: Manga[], language: Language, others?: OtherShelves) {
  const name = `${FILE_NAME}-${new Date().toLocaleDateString('sv')}.${format}`;
  const file = others && format === 'json' ? buildFullCopy(mangas) : BUILDERS[format](mangas, language, others);
  // On a new device some may still be on their way.
  const missingCovers = format === 'json' ? await countMissingCovers(mangas) : 0;
  return { name, saved: await saveFile(name, await file), missingCovers };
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

type Shelves = Pick<FullCopy, 'marks' | 'own' | 'pending' | 'reading'>;

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';
const itemsWithId = <T extends { id: string }>(value: unknown) =>
  (Array.isArray(value) ? value : []).filter((item): item is T => isObject(item) && typeof item.id === 'string');
const MARK_STATES: PendingMark['state'][] = ['read', 'dropped', 'pending', 'reading'];

const shelvesOf = (copy: Record<string, unknown>): Shelves => ({
  marks: itemsWithId<PendingMark>(copy.marks).filter(({ state }) => MARK_STATES.includes(state)),
  own: itemsWithId<OwnSeries>(copy.own),
  pending: itemsWithId<PendingSeries>(copy.pending),
  reading: itemsWithId<PendingSeries>(copy.reading),
});

async function readRows(file: File): Promise<{ rows: RawSeries[]; shelves?: Shelves }> {
  const buffer = await file.arrayBuffer();
  if (!buffer.byteLength) throw new ImportError('empty');
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'json') {
    const parsed: unknown = JSON.parse(decodeText(buffer));
    const list = isObject(parsed) && 'mangas' in parsed ? parsed.mangas : parsed;
    if (!Array.isArray(list)) throw new ImportError('notSeries');
    return { rows: list.filter(isObject), shelves: list === parsed ? undefined : shelvesOf(parsed as RawSeries) };
  }
  const { readCsv, readXlsx } = await import('./spreadsheet');
  const [headings = [], ...lines] =
    extension === 'csv' ? readCsv(decodeText(buffer)) : readXlsx(new Uint8Array(buffer));
  // The other shelves come back with the JSON file. Here they would be taken as read.
  const shelfAt = headings.findIndex((heading) => Object.values(SHELF_HEADER).includes(String(heading)));
  const isRead = (line: (string | number)[]) =>
    shelfAt < 0 || Object.values(STRINGS).some(({ shelfRead }) => line[shelfAt] === shelfRead);
  const rows = lines
    .filter((line) => line.some((value) => value !== '') && isRead(line))
    .map((line) =>
      Object.fromEntries(headings.flatMap((heading, i) => (heading === '' ? [] : [[String(heading), line[i] ?? '']])))
    );
  return { rows };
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
  /** "Leyendo" and "Pendientes", when the file is a copy of everything. */
  shelves?: Shelves;
  /** How many series of those shelves have something decided in the file and nothing here. */
  undecided: number;
}

async function countUndecided({ marks, own }: Shelves) {
  const [knownMarks, knownOwn] = await Promise.all([
    db.pendingMarks.toCollection().primaryKeys(),
    db.own.toCollection().primaryKeys(),
  ]);
  const isNew = (known: unknown[]) => {
    const here = new Set(known);
    return ({ id }: { id: string }) => !here.has(id);
  };
  return new Set([...marks.filter(isNew(knownMarks)), ...own.filter(isNew(knownOwn))].map(({ id }) => id)).size;
}

/** The store brings its own lists. The ones of the file are for a device that has none. */
async function fillLists({ pending, reading }: Shelves) {
  await db.transaction('rw', db.pending, db.reading, async () => {
    if (!(await db.pending.count())) await db.pending.bulkPut(pending);
    if (!(await db.reading.count())) await db.reading.bulkPut(reading);
  });
}

/** Reads a file and compares it with the collection. Nothing is saved yet. */
export async function planImport(file: File): Promise<ImportPlan> {
  let rows: RawSeries[];
  let shelves: Shelves | undefined;
  try {
    ({ rows, shelves } = await readRows(file));
  } catch (error) {
    throw error instanceof ImportError ? error : new ImportError('unreadable');
  }
  if (!rows.length && !shelves) throw new ImportError('empty');

  const current = await db.mangas.toArray();
  const byId = new Map(current.map((manga) => [manga.id, manga]));
  const matched = new Set<string>();
  const used = new Set<string>();
  const series: Manga[] = [];
  const added: Manga[] = [];
  /** The id of each series in the file → the one it has here. */
  const ids = new Map<string, string>();

  for (const row of rows) {
    const manga = toManga(renameKeys(row));
    if (!manga) continue;
    const idInFile = manga.id;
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
    const { id } = series[series.length - 1];
    used.add(id);
    ids.set(idInFile, id);
  }
  if (!series.length && !shelves) throw new ImportError('notSeries');
  if (shelves) {
    shelves.marks = shelves.marks.map((mark) =>
      mark.series ? { ...mark, series: ids.get(mark.series) ?? mark.series } : mark
    );
  }
  return {
    fileName: file.name,
    series,
    added,
    known: matched.size,
    absent: current.length - matched.size,
    shelves,
    undecided: shelves ? await countUndecided(shelves) : 0,
  };
}

/** `add` keeps the collection and adds what is new; `replace` leaves only what the file has. */
export async function applyImport(plan: ImportPlan, mode: 'add' | 'replace') {
  const incoming = mode === 'add' ? plan.added : plan.series;
  const ready: Manga[] = [];
  for (const manga of incoming) {
    ready.push({ ...manga, coverImage: await internalizeCover(manga.coverImage).catch(() => '') });
  }
  const { shelves } = plan;
  if (shelves) {
    for (const own of shelves.own) own.coverImage = await internalizeCover(own.coverImage).catch(() => '');
  }
  await takeSnapshot('import');
  // All or nothing.
  await db.transaction('rw', [db.mangas, db.tombstones, db.pendingMarks, db.own, db.pending, db.reading], async () => {
    if (mode === 'add') await addMangas(ready);
    else await replaceCollection(ready);
    if (!shelves) return;
    await fillLists(shelves);
    await (mode === 'add' ? addDecisions(shelves) : restoreDecisions(shelves));
  });
  return ready.length;
}
