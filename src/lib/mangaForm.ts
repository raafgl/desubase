import type { StringKey } from '../i18n';
import { splitAuthors } from './text';
import type { MangaInput } from '../data/collection';
import type { PendingInput } from '../data/pending';
import type { ReadingNote } from '../data/remote/types';
import type { Manga, PendingManga, PendingSeries, Shelf } from '../types';

/** What the form holds while someone types: text, until it is checked. */
export interface FormValues {
  title: string;
  authors: string;
  volumes: string;
  readingYear: string;
  /** Empty until a score is chosen. */
  score: string;
  demography: string;
  publisher: string;
  notes: string;
  coverImage: string;
  /** The pending series it comes from, if any. Not a field. */
  pendingId: string;
  /** Where it goes. The next ones are only asked for the series that have not been read. */
  shelf: Shelf;
  publicationYear: string;
  status: PendingSeries['status'];
  licenseEs: string;
  licenseEn: string;
  /** In Spanish, separated by commas. */
  genres: string;
  /** The rest of what is known of a series that has not been read, as JSON. Not a field. */
  found: string;
}

export type FieldName = keyof FormValues;
export type FormErrors = Partial<Record<FieldName, StringKey>>;

export const LAST_YEAR = new Date().getFullYear() + 1;

export const emptyForm = (): FormValues => ({
  title: '',
  authors: '',
  volumes: '1',
  readingYear: String(new Date().getFullYear()),
  score: '',
  demography: '',
  publisher: '',
  notes: '',
  coverImage: '',
  pendingId: '',
  shelf: 'read',
  publicationYear: '',
  status: 'ongoing',
  licenseEs: '',
  licenseEn: '',
  genres: '',
  found: '',
});

export const formOf = (manga: Manga): FormValues => ({
  ...emptyForm(),
  title: manga.title,
  authors: manga.authors,
  volumes: String(manga.volumes),
  readingYear: String(manga.readingYear),
  score: String(Math.round(manga.score)),
  demography: manga.demography ?? '',
  publisher: manga.publisher ?? '',
  notes: manga.notes ?? '',
  coverImage: manga.coverImage,
});

/** Everything the catalogue knows, so that usually only the score is left to choose. */
export const formOfPending = ({ pending }: PendingManga, coverImage: string): FormValues => ({
  ...emptyForm(),
  title: pending.titleEn ?? pending.title,
  authors: pending.authors,
  volumes: String(pending.volumes || 1),
  demography: pending.demography ?? '',
  publisher: pending.publisher ?? '',
  coverImage,
  pendingId: pending.id,
});

type Facts = Omit<PendingSeries, 'id'>;

/** Fills in what a link or the lists say, and leaves alone what only the reader can say, unless it is a post of theirs. */
export function fillForm(form: FormValues, facts: Facts, coverImage: string, reading?: ReadingNote): FormValues {
  const { title, titleEn, authors, volumes, year, status, demography, publisher, licenseEs, licenseEn, genres } = facts;
  const isRead = form.shelf === 'read';
  return {
    ...form,
    ...(isRead && reading && { readingYear: String(reading.year), notes: reading.notes || form.notes }),
    title: isRead ? (reading?.title ?? titleEn ?? title) : title,
    authors,
    volumes: String(isRead ? volumes || 1 : volumes),
    demography: demography ?? '',
    publisher: publisher ?? '',
    coverImage: coverImage || form.coverImage,
    publicationYear: year ? String(year) : '',
    status,
    licenseEs: licenseEs ?? '',
    licenseEn: licenseEn ?? '',
    genres: genres?.join(', ') ?? '',
    found: JSON.stringify(facts),
  };
}

export const factsFound = ({ found }: FormValues): Partial<Facts> => (found ? JSON.parse(found) : {});

export const mangaOf = (values: FormValues): Omit<MangaInput, 'id'> => ({
  title: values.title.trim(),
  authors: values.authors.trim(),
  volumes: Number(values.volumes),
  readingYear: Number(values.readingYear),
  score: Number(values.score),
  demography: values.demography,
  publisher: values.publisher.trim(),
  notes: values.notes.trim(),
  coverImage: values.coverImage,
});

export function pendingInputOf(values: FormValues): PendingInput {
  const { cover: _cover, ...facts } = factsFound(values);
  const genres = splitAuthors(values.genres);
  return {
    ...facts,
    title: values.title.trim(),
    authors: values.authors.trim(),
    volumes: Number(values.volumes),
    // 0 when it is not known.
    year: Number(values.publicationYear),
    status: values.status,
    demography: values.demography || undefined,
    publisher: values.publisher.trim() || undefined,
    licenseEs: values.licenseEs.trim() || undefined,
    licenseEn: values.licenseEn.trim() || undefined,
    genres: genres.length ? genres : undefined,
    coverImage: values.coverImage,
  };
}

/** Choosing where it goes is not writing yet. */
export const isBlank = (values: FormValues) => sameForm({ ...values, shelf: 'read' }, emptyForm());

export const sameForm = (a: FormValues, b: FormValues) =>
  (Object.keys(a) as FieldName[]).every((name) => a[name].trim() === b[name].trim());

export function checkForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const year = Number(values.readingYear);
  if (!values.title.trim()) errors.title = 'errorTitle';
  if (!values.authors.trim()) errors.authors = 'errorAuthors';
  if (values.shelf !== 'read') {
    const began = Number(values.publicationYear);
    if (values.publicationYear && !(began >= 1900 && began <= LAST_YEAR)) errors.publicationYear = 'errorYear';
    return errors;
  }
  if (!Number(values.volumes)) errors.volumes = 'errorVolumes';
  if (!values.score) errors.score = 'errorScore';
  if (!values.demography) errors.demography = 'errorDemography';
  if (!(year >= 1900 && year <= LAST_YEAR)) errors.readingYear = 'errorYear';
  if (!values.publisher.trim()) errors.publisher = 'errorPublisher';
  return errors;
}
