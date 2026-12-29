import type { Manga } from '../types';
import { pendingOf } from './pending';

/** Lower case without accents, for comparing and searching. */
export const plain = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Long vowels are written in several ways: "Yuugo", "Yūgo" and "Yugo" are the same name. */
export const loose = (value: unknown) =>
  plain(value)
    .replace(/ou|oh(?![aeiou])|oo/g, 'o')
    .replace(/uu/g, 'u');

const AUTHOR_SEPARATOR = /\s*[,;/&]+\s*(?:(?:y|e|and|&)\s+)?|\s+(?:y|e|and)\s+/i;

export const splitAuthors = (authors: string | undefined) =>
  (authors ?? '')
    .split(AUTHOR_SEPARATOR)
    .map((name) => name.trim())
    .filter(Boolean);

/** "Tsugumi Ohba y Takeshi Obata" → "Tsugumi Ohba, Takeshi Obata". */
export const formatAuthors = (authors: string | undefined) => splitAuthors(authors).join(', ');

export const sameTitle = (a: string, b: string) => plain(a).trim() === plain(b).trim();

/** Unique, trimmed and sorted values, for suggestion lists and filters. */
export const uniqueSorted = (values: (string | undefined)[]) =>
  [...new Set(values.map((value) => value?.trim()).filter((value): value is string => !!value))].sort((a, b) =>
    a.localeCompare(b)
  );

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

interface SearchEntry {
  manga: Manga;
  title: string;
  authors: string;
  publisher: string;
  notes: string;
  /** Short facts that only match as whole words: "one" must not find every Shonen. */
  facts: Set<string>;
}

export const buildSearchIndex = (mangas: Manga[]): SearchEntry[] =>
  mangas.map((manga) => ({
    manga,
    title: plain(`${manga.title} ${manga.originalTitle ?? ''}`).trim(),
    authors: loose(manga.authors),
    publisher: plain(
      [manga.publisher, pendingOf(manga)?.licenseEs, pendingOf(manga)?.licenseEn].filter(Boolean).join(' ')
    ),
    notes: plain(manga.notes),
    facts: new Set([plain(manga.demography), String(manga.readingYear || manga.publicationYear)]),
  }));

const startsWord = (text: string, word: string) => {
  let at = text.indexOf(word);
  while (at !== -1) {
    if (at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1])) return true;
    at = text.indexOf(word, at + 1);
  }
  return false;
};

function wordScore(entry: SearchEntry, word: string) {
  const name = loose(word);
  if (startsWord(entry.title, word)) return 60;
  if (startsWord(entry.authors, name)) return 40;
  if (entry.title.includes(word)) return 25;
  if (startsWord(entry.publisher, word)) return 20;
  if (entry.facts.has(word)) return 18;
  if (entry.authors.includes(name)) return 12;
  // A short fragment inside a long note says little, so notes match from the start of a word.
  if (word.length > 2 && startsWord(entry.notes, word)) return 4;
  return 0;
}

/** Every word must match somewhere; the best matches come first, then alphabetical order. */
export function searchMangas(index: SearchEntry[], query: string): Manga[] {
  const phrase = plain(query).trim();
  if (!phrase) return index.map((entry) => entry.manga).sort((a, b) => a.title.localeCompare(b.title));
  const words = phrase.split(/\s+/);
  const hits: { manga: Manga; score: number }[] = [];
  for (const entry of index) {
    let score = 0;
    for (const word of words) {
      const points = wordScore(entry, word);
      if (!points) {
        score = 0;
        break;
      }
      score += points;
    }
    if (!score) continue;
    if (entry.title === phrase || entry.authors === loose(phrase)) score += 200;
    else if (entry.title.startsWith(phrase)) score += 100;
    hits.push({ manga: entry.manga, score });
  }
  return hits.sort((a, b) => b.score - a.score || a.manga.title.localeCompare(b.manga.title)).map((hit) => hit.manga);
}
