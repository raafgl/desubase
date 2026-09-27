import Dexie, { type EntityTable } from 'dexie';
import { Manga, BackupItem, ImportedMetadata } from '../types';
import { INITIAL_SAMPLE_MANGAS } from '../utils/sampleData';
import { compressDataUrlIfNeeded } from '../utils/imageUtils';

// Create Dexie database
const db = new Dexie('MangaDatabase') as Dexie & {
  mangas: EntityTable<Manga, 'id'>;
  backups: EntityTable<BackupItem & { data: string }, 'fileName'>;
};

db.version(1).stores({
  mangas: 'id, title, authors, readingYear, score',
  backups: 'fileName, createdAt'
});

db.version(3).stores({
  mangas: 'id, title, authors, readingYear, score',
  backups: 'fileName, createdAt'
}).upgrade(async tx => {
  const existingIds = new Set(await tx.table('mangas').toCollection().primaryKeys());
  const toAdd = INITIAL_SAMPLE_MANGAS.filter(m => !existingIds.has(m.id));
  if (toAdd.length > 0) {
    await tx.table('mangas').bulkAdd(toAdd);
  }
});

db.on('populate', async () => {
  await db.mangas.bulkAdd(INITIAL_SAMPLE_MANGAS);
});

export async function fetchAllMangas(): Promise<Manga[]> {
  try {
    const mangas = await db.mangas.toArray();
    return mangas;
  } catch (err) {
    console.error("Error fetching mangas from IndexedDB", err);
    return [];
  }
}

export async function deleteAllMangas(): Promise<boolean> {
  await db.mangas.clear();
  return true;
}

export async function checkUnnormalizedAuthorsCount(): Promise<{
  count: number;
  examples: { title: string; current: string; proposed: string }[];
}> {
  try {
    const mangas = await db.mangas.toArray();
    const separatorRegex = /(?:[,;\/&]|\s+(?:y|e|and|&)\s+)/i;
    const examples: { title: string; current: string; proposed: string }[] = [];

    for (const m of mangas) {
      if (!m.authors) continue;
      const raw = m.authors.trim();
      const parts = raw
        .split(separatorRegex)
        .map((s) => s.trim())
        .filter(Boolean);
      const normalized = parts.join(', ');
      if (normalized && normalized !== raw) {
        examples.push({
          title: m.title,
          current: raw,
          proposed: normalized
        });
      }
    }

    return { count: examples.length, examples };
  } catch (err) {
    return { count: 0, examples: [] };
  }
}

export async function normalizeAuthorsInDatabase(): Promise<{
  updatedCount: number;
  affectedTitles: string[];
}> {
  try {
    const mangas = await db.mangas.toArray();
    const toUpdate: Manga[] = [];
    const affectedTitles: string[] = [];
    const separatorRegex = /(?:[,;\/&]|\s+(?:y|e|and|&)\s+)/i;

    for (const m of mangas) {
      if (!m.authors) continue;
      const raw = m.authors.trim();
      const parts = raw
        .split(separatorRegex)
        .map((s) => s.trim())
        .filter(Boolean);

      const normalized = parts.join(', ');
      if (normalized && normalized !== raw) {
        toUpdate.push({
          ...m,
          authors: normalized,
          updatedAt: new Date().toISOString()
        });
        affectedTitles.push(m.title);
      }
    }

    if (toUpdate.length > 0) {
      await db.mangas.bulkPut(toUpdate);
    }

    return { updatedCount: toUpdate.length, affectedTitles };
  } catch (err) {
    console.error("Error normalizing authors in database", err);
    return { updatedCount: 0, affectedTitles: [] };
  }
}

export async function saveManga(manga: Partial<Manga>): Promise<Manga> {
  const fullManga: Manga = {
    id: manga.id || ('manga_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6)),
    title: manga.title || 'Sin Título',
    authors: manga.authors || 'Desconocido',
    volumes: Number(manga.volumes) || 0,
    readingYear: Number(manga.readingYear) || new Date().getFullYear(),
    score: Math.min(10, Math.max(0, Math.round(Number(manga.score) || 0))),
    coverImage: manga.coverImage || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
    createdAt: manga.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    originalTitle: manga.originalTitle,
    artist: manga.artist,
    genres: manga.genres,
    publisher: manga.publisher,
    demography: manga.demography,
    magazine: manga.magazine,
    publicationYear: manga.publicationYear,
    status: manga.status,
    tags: manga.tags,
    exactReadingDate: manga.exactReadingDate,
    notes: manga.notes
  };

  await db.mangas.put(fullManga);
  return fullManga;
}

export async function deleteManga(id: string): Promise<boolean> {
  await db.mangas.delete(id);
  return true;
}

export async function forceSaveNow(): Promise<{ message: string; timestamp: string }> {
  return {
    message: "Guardado automático activo (IndexedDB).",
    timestamp: new Date().toLocaleTimeString()
  };
}

export async function uploadCoverImage(base64: string, fileName?: string): Promise<string> {
  // Since we don't have a backend, we just return the base64 string to be stored directly
  return base64;
}

export async function batchImportMangas(mangas: Partial<Manga>[], replace: boolean = false): Promise<boolean> {
  const sanitizedList = mangas.filter((m) => m && typeof m === 'object');

  const fullMangas: Manga[] = await Promise.all(
    sanitizedList.map(async (manga, idx) => {
      let cover = manga.coverImage || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80';
      if (cover.startsWith('data:image/') && cover.length > 150000) {
        try {
          cover = await compressDataUrlIfNeeded(cover, 600, 900, 0.8);
        } catch {
          // Keep as is if compression fails
        }
      }

      const genres = Array.isArray(manga.genres)
        ? manga.genres.map(String).filter(Boolean)
        : typeof manga.genres === 'string'
        ? (manga.genres as string).split(/[,;]/).map((g) => g.trim()).filter(Boolean)
        : [];

      const tags = Array.isArray(manga.tags)
        ? manga.tags.map(String).filter(Boolean)
        : typeof manga.tags === 'string'
        ? (manga.tags as string).split(/[,;]/).map((t) => t.trim()).filter(Boolean)
        : [];

      return {
        id: manga.id ? String(manga.id) : ('manga_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).substring(2, 6)),
        title: (manga.title ? String(manga.title) : 'Sin Título').trim(),
        authors: (manga.authors ? String(manga.authors) : 'Desconocido').trim(),
        volumes: Math.max(0, Math.round(Number(manga.volumes) || 1)),
        readingYear: Math.max(1900, Math.min(2100, Math.round(Number(manga.readingYear) || new Date().getFullYear()))),
        score: Math.min(10, Math.max(0, Math.round(Number(manga.score) || 0))),
        coverImage: cover,
        createdAt: manga.createdAt ? String(manga.createdAt) : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        originalTitle: manga.originalTitle ? String(manga.originalTitle).trim() : undefined,
        artist: manga.artist ? String(manga.artist).trim() : undefined,
        genres: genres.length > 0 ? genres : undefined,
        publisher: manga.publisher ? String(manga.publisher).trim() : undefined,
        demography: manga.demography ? String(manga.demography).trim() : undefined,
        magazine: manga.magazine ? String(manga.magazine).trim() : undefined,
        publicationYear: manga.publicationYear ? Math.round(Number(manga.publicationYear)) : undefined,
        status: manga.status ? String(manga.status).trim() : undefined,
        tags: tags.length > 0 ? tags : undefined,
        exactReadingDate: manga.exactReadingDate ? String(manga.exactReadingDate).trim() : undefined,
        notes: manga.notes ? String(manga.notes).trim() : undefined
      };
    })
  );

  if (replace) {
    await db.mangas.clear();
  }
  
  await db.mangas.bulkPut(fullMangas);
  return true;
}

export async function fetchBackupsList(): Promise<BackupItem[]> {
  const backups = await db.backups.toArray();
  return backups.map(b => ({
    fileName: b.fileName,
    createdAt: b.createdAt,
    sizeBytes: b.sizeBytes,
    itemCount: b.itemCount
  })).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createServerBackup(): Promise<boolean> {
  const mangas = await db.mangas.toArray();
  const data = JSON.stringify(mangas);
  
  const now = new Date();
  const fileName = `manga_backup_${now.toISOString().replace(/[:.]/g, '-')}.json`;
  
  await db.backups.put({
    fileName,
    createdAt: now.toISOString(),
    sizeBytes: new Blob([data]).size,
    itemCount: mangas.length,
    data
  });
  
  // Keep only the last 10 backups
  const backups = await db.backups.orderBy('createdAt').toArray();
  if (backups.length > 10) {
    const toDelete = backups.slice(0, backups.length - 10);
    for (const b of toDelete) {
      await db.backups.delete(b.fileName);
    }
  }
  
  return true;
}

export async function restoreServerBackup(fileName: string): Promise<boolean> {
  const backup = await db.backups.get(fileName);
  if (!backup) return false;
  
  try {
    const mangas: Manga[] = JSON.parse(backup.data);
    if (!Array.isArray(mangas)) return false;
    
    await db.mangas.clear();
    await db.mangas.bulkAdd(mangas);
    return true;
  } catch (e) {
    console.error("Failed to restore backup", e);
    return false;
  }
}

export async function importMetadataOnline(query: string): Promise<ImportedMetadata | null> {
  // Mock function for now, since we don't have a backend to scrape data.
  // Ideally this would make a client-side fetch to Jikan API (MyAnimeList) or similar.
  try {
    const res = await fetch(`https://api.jikan.moe/v4/manga?q=${encodeURIComponent(query)}&limit=1`);
    if (res.ok) {
      const data = await res.json();
      if (data.data && data.data.length > 0) {
        const item = data.data[0];
        return {
          title: item.title,
          authors: item.authors?.map((a: any) => a.name).join(', ') || 'Desconocido',
          volumes: item.volumes || 0,
          readingYear: new Date().getFullYear(),
          score: item.score ? Math.round(item.score) : 0,
          coverImage: item.images?.webp?.large_image_url || item.images?.jpg?.large_image_url || '',
          originalTitle: item.title_japanese,
          genres: item.genres?.map((g: any) => g.name) || [],
          demography: item.demographics?.[0]?.name || '',
          publisher: item.serializations?.[0]?.name,
          publicationYear: item.published?.prop?.from?.year,
          status: item.status
        };
      }
    }
  } catch (e) {
    console.warn("Failed to fetch from Jikan API", e);
  }
  throw new Error('No se pudo encontrar información online. Añade los datos manualmente.');
}
