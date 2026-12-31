import type { Language, StringKey } from '../i18n';
import type { EditableFact, Gap, Manga, OwnSeries, PendingManga, PendingSeries, Progress } from '../types';

const isPending = (manga: Manga): manga is PendingManga => 'pending' in manga;
/** What the catalogue says of it, or undefined for a series of the collection. */
export const pendingOf = (manga: Manga): PendingSeries | undefined => (isPending(manga) ? manga.pending : undefined);

/** How far someone is with it, or undefined for a series that is not being read. */
export const progressOf = (manga: Manga): Progress | undefined => (isPending(manga) ? manga.progress : undefined);

export const GAPS: Gap[] = ['demography', 'publisher', 'cover'];
/** What is still to be filled in. */
export function gapsOf(manga: Pick<Manga, 'demography' | 'publisher' | 'coverImage'>): Gap[] {
  const has = {
    demography: !!manga.demography,
    publisher: !!manga.publisher,
    cover: !!manga.coverImage || ('pending' in manga && !!(manga as PendingManga).pending.cover),
  };
  return GAPS.filter((gap) => !has[gap]);
}
export const hasGap = (manga: Parameters<typeof gapsOf>[0], gap: Gap | 'any') =>
  gap === 'any' ? gapsOf(manga).length > 0 : gapsOf(manga).includes(gap);

export const STATUS_NAMES: Record<PendingSeries['status'], StringKey> = {
  finished: 'statusFinished',
  ongoing: 'statusOngoing',
  hiatus: 'statusHiatus',
  cancelled: 'statusCancelled',
};

/** "ES EN": where it can be bought, at a glance. */
export const editionsOf = ({ licenseEs, licenseEn }: PendingSeries) =>
  [licenseEs && 'ES', licenseEn && 'EN'].filter(Boolean).join(' ');

/** A series as it is shown: what the lists say of it, with what was corrected in the app. */
export function withEdits(series: PendingSeries, own: OwnSeries | undefined): PendingSeries {
  if (!own) return series;
  const { edits = {}, coverImage } = own;
  const result: PendingSeries = { ...own.base, ...series, ...(coverImage && { coverImage }) };
  for (const [fact, value] of Object.entries(edits)) {
    if (fact === 'volumes' && series.volumes !== own.volumesBefore) continue;
    Object.assign(result, { [fact]: value ?? undefined });
  }
  return result;
}

const FACTS: EditableFact[] = [
  'title',
  'authors',
  'volumes',
  'year',
  'status',
  'demography',
  'publisher',
  'licenseEs',
  'licenseEn',
  'genres',
];
/** What has to be corrected in `series` for it to say what `wanted` says. */
export function editsBetween(series: PendingSeries, wanted: Partial<PendingSeries>): OwnSeries['edits'] {
  const changed = FACTS.filter((fact) => JSON.stringify(series[fact]) !== JSON.stringify(wanted[fact]));
  return Object.fromEntries(changed.map((fact) => [fact, wanted[fact] ?? null]));
}

/** The catalogue is written in Spanish. */
const GENRES_EN: Record<string, string> = {
  Acción: 'Action',
  'Artes marciales': 'Martial arts',
  Aventura: 'Adventure',
  BL: 'BL',
  'Cambio de género': 'Gender bender',
  'Ciencia ficción': 'Science fiction',
  Comedia: 'Comedy',
  Deportes: 'Sports',
  Drama: 'Drama',
  Ecchi: 'Ecchi',
  Erótico: 'Erotic',
  Escolar: 'School life',
  Fantasía: 'Fantasy',
  Harem: 'Harem',
  Histórico: 'Historical',
  Mecha: 'Mecha',
  Misterio: 'Mystery',
  Psicológico: 'Psychological',
  'Recuentos de la vida': 'Slice of life',
  Romance: 'Romance',
  Sobrenatural: 'Supernatural',
  Terror: 'Horror',
  Tragedia: 'Tragedy',
  Yuri: 'Yuri',
};
export const GENRES = Object.keys(GENRES_EN);
const AWARD_WORDS: Record<string, string> = { Hombre: 'Men', Mujer: 'Women', Papel: 'Print' };

export const genreName = (genre: string, language: Language) =>
  language === 'es' ? genre : (GENRES_EN[genre] ?? genre);
/** The opposite of `genreName`. */
export const genreCalled = (name: string, language: Language) =>
  language === 'es' ? name : (GENRES.find((genre) => GENRES_EN[genre] === name) ?? name);
export const awardName = (award: string, language: Language) =>
  language === 'es' ? award : award.replace(/Hombre|Mujer|Papel/, (word) => AWARD_WORDS[word]);
