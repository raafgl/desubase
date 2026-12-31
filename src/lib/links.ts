import type { Shelf } from '../types';

/** The addresses that can be looked up, and the shelf that each one is usually for. */
const PLACES: [RegExp, Shelf][] = [
  [/(?:x|twitter)\.com\/\w+\/status\/\d+/, 'read'],
  [/mangaplus\.shueisha\.co\.jp\/titles\/\d+/, 'reading'],
  [/mangaupdates\.com\/series\/[0-9a-z]{5,9}(?:[/?#]|$)/, 'pending'],
  [/mangadex\.org\/(?:title|manga)\/[0-9a-f-]{36}/, 'pending'],
  [/anilist\.co\/manga\/\d+/, 'pending'],
  [/weebcentral\.com\/series\/[0-9A-Z]{26}/, 'pending'],
];

const LINKS = PLACES.map(([{ source }, shelf]) => ({
  pattern: new RegExp(`^https?://(?:www\\.|mobile\\.)?${source}`),
  shelf,
}));

export const isSeriesLink = (text: string) => LINKS.some(({ pattern }) => pattern.test(text.trim()));

/** The first link to a series within a text, as other apps share them. */
export function findSeriesLink(text: string) {
  for (const link of text.match(/https?:\/\/\S+/g) ?? []) {
    const known = LINKS.find(({ pattern }) => pattern.test(link));
    if (known) return { link, shelf: known.shelf };
  }
}
