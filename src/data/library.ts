import type { Manga } from '../types';
import { internalizeCover } from './covers';
import { db } from './db';

/**
 * Optional starting library: `library-1.json` … `library-4.json` next to
 * index.html. A site without those files simply starts empty.
 */
const DONE_KEY = 'desubase:library:v1';
const PARTS = 4;

export function libraryPending() {
  try {
    return localStorage.getItem(DONE_KEY) !== '1';
  } catch {
    return false;
  }
}

export function markLibraryDone() {
  try {
    localStorage.setItem(DONE_KEY, '1');
  } catch {
    /* private browsing */
  }
}

export async function loadLibrary(onProgress: (done: number, total: number) => void) {
  for (let part = 1; part <= PARTS; part++) {
    const response = await fetch(`./library-${part}.json`);
    const isJson = response.headers.get('content-type')?.includes('json');
    if (response.status === 404 || (response.ok && !isJson)) break;
    if (!response.ok) throw new Error(`library-${part}.json: ${response.status}`);
    const series: Manga[] = await response.json();
    for (const manga of series) manga.coverImage = await internalizeCover(manga.coverImage);
    await db.transaction('rw', db.mangas, db.tombstones, async () => {
      const ids = series.map((manga) => manga.id);
      const [known, deleted] = await Promise.all([db.mangas.bulkGet(ids), db.tombstones.bulkGet(ids)]);
      await db.mangas.bulkAdd(series.filter((_, i) => !known[i] && !deleted[i]));
    });
    onProgress(part, PARTS);
  }
  markLibraryDone();
}
