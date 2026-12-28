import type { Manga } from '../types';
import { db, getMeta, type SnapshotRecord } from './db';

/**
 * Covers live in their own table, once each, named by a hash of their bytes.
 * Series and snapshots only keep the reference `cover:<hash>`, which is what
 * makes saving, automatic snapshots and syncing cheap.
 */
const PREFIX = 'cover:';
const REFERENCE = /cover:([0-9a-f]{40})/g;
const MAX_WIDTH = 600;
const MAX_HEIGHT = 900;

export const coverHash = (reference: string | undefined) =>
  reference?.startsWith(PREFIX) ? reference.slice(PREFIX.length) : null;
const toReference = (hash: string) => PREFIX + hash;

/** Object URLs of the covers in use. They live as long as the page. */
const urls = new Map<string, string>();

const remember = (hash: string, blob: Blob) => {
  if (!urls.has(hash)) urls.set(hash, URL.createObjectURL(blob));
};

/** Address for an <img>. Empty when there is no cover, or while its file is still on the way. */
export function coverSrc(reference: string | undefined) {
  const hash = coverHash(reference);
  return hash ? (urls.get(hash) ?? '') : (reference ?? '');
}

/** Makes the files of these series ready for `coverSrc`. Runs inside the live query, so a late cover refreshes the view. */
export async function prepareCovers(mangas: Pick<Manga, 'coverImage'>[]) {
  const missing = new Set<string>();
  for (const manga of mangas) {
    const hash = coverHash(manga.coverImage);
    if (hash && !urls.has(hash)) missing.add(hash);
  }
  if (!missing.size) return;
  for (const record of await db.covers.bulkGet([...missing])) {
    if (record) remember(record.hash, record.blob);
  }
}

export async function hashBlob(blob: Blob) {
  const digest = await crypto.subtle.digest('SHA-1', await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Saves a file as it is and returns its reference. */
export async function storeCover(blob: Blob, remote?: Record<string, string>) {
  const hash = await hashBlob(blob);
  const known = await db.covers.get(hash);
  if (!known) await db.covers.put({ hash, blob, addedAt: Date.now(), remote });
  else if (remote) await db.covers.update(hash, { remote: { ...known.remote, ...remote } });
  remember(hash, blob);
  return toReference(hash);
}

export function dataUrlToBlob(dataUrl: string) {
  const comma = dataUrl.indexOf(',');
  const type = /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? 'image/jpeg';
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Scales an image down to cover size. Throws when the file is not an image the browser can read. */
async function shrink(file: Blob) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!blob) throw new Error('canvas');
  return blob;
}

export const storeUploadedCover = async (file: Blob) => storeCover(await shrink(file));

/** Turns a data URL into a stored cover; anything else is returned untouched. */
export async function internalizeCover(coverImage: string | undefined) {
  if (!coverImage?.startsWith('data:image/')) return coverImage ?? '';
  const blob = dataUrlToBlob(coverImage);
  // Files made by this app are already small. Only outsized ones are compressed again.
  return blob.size > 400_000 ? storeUploadedCover(blob).catch(() => storeCover(blob)) : storeCover(blob);
}

/** Covers that these series mention and have not been downloaded here yet. */
export async function countMissingCovers(mangas: Pick<Manga, 'coverImage'>[]) {
  const hashes = mangas.map((manga) => coverHash(manga.coverImage)).filter((hash) => hash !== null);
  return (await db.covers.bulkGet(hashes)).filter((cover) => !cover).length;
}

/** The opposite: a self-contained data URL, for exported files. */
export async function inlineCover(coverImage: string) {
  const hash = coverHash(coverImage);
  if (!hash) return coverImage;
  const record = await db.covers.get(hash);
  return record ? blobToDataUrl(record.blob) : '';
}

export type CoverUrlResult = { status: 'copied' | 'linked'; coverImage: string } | { status: 'failed' };

/** Copies the image behind a pasted address when its site allows it, links it when it only allows showing it. */
export async function coverFromUrl(url: string): Promise<CoverUrlResult> {
  if (!/^https?:\/\/\S+$/i.test(url)) return { status: 'failed' };
  try {
    const response = await fetch(url);
    if (response.ok) return { status: 'copied', coverImage: await storeUploadedCover(await response.blob()) };
  } catch {
    /* the site does not allow copying; try to show it instead */
  }
  return new Promise((resolve) => {
    const image = new Image();
    const finish = (result: CoverUrlResult) => {
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => finish({ status: 'failed' }), 12_000);
    image.referrerPolicy = 'no-referrer';
    image.onload = () => finish({ status: 'linked', coverImage: url });
    image.onerror = () => finish({ status: 'failed' });
    image.src = url;
  });
}

/* ------------------------------------------------------------------ */
/* Housekeeping                                                        */
/* ------------------------------------------------------------------ */

const isInline = (manga: Manga) => manga.coverImage?.startsWith('data:image/');

/** Collections from earlier releases keep each cover inside its series. Moves them out, a few at a time. */
export async function moveInlineCovers() {
  const ids = (await db.mangas.filter(isInline).primaryKeys()) as string[];
  for (let i = 0; i < ids.length; i += 48) {
    const batch = (await db.mangas.bulkGet(ids.slice(i, i + 48))).filter((manga): manga is Manga => !!manga);
    const moved = await Promise.all(batch.map((manga) => internalizeCover(manga.coverImage).catch(() => null)));
    await db.transaction('rw', db.mangas, async () => {
      for (const [index, manga] of batch.entries()) {
        const reference = moved[index];
        const latest = await db.mangas.get(manga.id);
        if (reference && latest?.coverImage === manga.coverImage) {
          await db.mangas.update(manga.id, { coverImage: reference });
        }
      }
    });
  }
  for (const fileName of (await db.backups.toCollection().primaryKeys()) as string[]) {
    const snapshot = await db.backups.get(fileName);
    if (!snapshot?.data.includes('"data:image/')) continue;
    const saved: Manga[] | { mangas: Manga[] } = JSON.parse(snapshot.data);
    for (const manga of Array.isArray(saved) ? saved : saved.mangas)
      manga.coverImage = await internalizeCover(manga.coverImage);
    const data = JSON.stringify(saved);
    await db.backups.update(fileName, { data, sizeBytes: data.length } satisfies Partial<SnapshotRecord>);
  }
}

/** Deletes files that no series, snapshot or draft mentions any more. */
export async function pruneCovers() {
  const used = new Set<string>();
  const collect = (text: string) => {
    for (const match of text.matchAll(REFERENCE)) used.add(match[1]);
  };
  await db.mangas.each((manga) => collect(manga.coverImage ?? ''));
  await db.backups.each((snapshot) => collect(snapshot.data));
  await db.own.each((own) => collect(own.coverImage ?? ''));
  collect(JSON.stringify((await getMeta('draft')) ?? ''));
  const dayAgo = Date.now() - 86_400_000;
  const unused: string[] = [];
  await db.covers.each((cover) => {
    if (!used.has(cover.hash) && cover.addedAt < dayAgo) unused.push(cover.hash);
  });
  await db.covers.bulkDelete(unused);
}
