import type { StringKey } from '../i18n';
import type { Manga, PendingManga } from '../types';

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
});

export const formOf = (manga: Manga): FormValues => ({
  title: manga.title,
  authors: manga.authors,
  volumes: String(manga.volumes),
  readingYear: String(manga.readingYear),
  score: String(Math.round(manga.score)),
  demography: manga.demography ?? '',
  publisher: manga.publisher ?? '',
  notes: manga.notes ?? '',
  coverImage: manga.coverImage,
  pendingId: '',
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

export const sameForm = (a: FormValues, b: FormValues) =>
  (Object.keys(a) as FieldName[]).every((name) => a[name].trim() === b[name].trim());

export function checkForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const year = Number(values.readingYear);
  if (!values.title.trim()) errors.title = 'errorTitle';
  if (!values.authors.trim()) errors.authors = 'errorAuthors';
  if (!Number(values.volumes)) errors.volumes = 'errorVolumes';
  if (!values.score) errors.score = 'errorScore';
  if (!values.demography) errors.demography = 'errorDemography';
  if (!(year >= 1900 && year <= LAST_YEAR)) errors.readingYear = 'errorYear';
  if (!values.publisher.trim()) errors.publisher = 'errorPublisher';
  return errors;
}
