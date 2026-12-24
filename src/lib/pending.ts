import type { Language } from '../i18n';
import type { Manga, PendingManga, PendingSeries, Progress } from '../types';

const isPending = (manga: Manga): manga is PendingManga => 'pending' in manga;
/** What the catalogue says of it, or undefined for a series of the collection. */
export const pendingOf = (manga: Manga): PendingSeries | undefined => (isPending(manga) ? manga.pending : undefined);

/** Whether it belongs to the catalogue of series still to read. The others were put straight on the list being read. */
export const isCatalogued = (id: string) => id.startsWith('p');

/** How far someone is with it, or undefined for a series that is not being read. */
export const progressOf = (manga: Manga): Progress | undefined => (isPending(manga) ? manga.progress : undefined);

/** "ES EN": where it can be bought, at a glance. */
export const editionsOf = ({ licenseEs, licenseEn }: PendingSeries) =>
  [licenseEs && 'ES', licenseEn && 'EN'].filter(Boolean).join(' ');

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
const AWARD_WORDS: Record<string, string> = { Hombre: 'Men', Mujer: 'Women', Papel: 'Print' };

export const genreName = (genre: string, language: Language) =>
  language === 'es' ? genre : (GENRES_EN[genre] ?? genre);
export const awardName = (award: string, language: Language) =>
  language === 'es' ? award : award.replace(/Hombre|Mujer|Papel/, (word) => AWARD_WORDS[word]);
