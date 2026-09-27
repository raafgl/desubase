import { Manga, SortField } from '../types';

export function getMangaCategoryKeyAndLabel(
  manga: Manga,
  sortField: SortField | string
): { key: string; label: string } {
  if (sortField === 'readingYear') {
    const year = manga.readingYear || 'Unknown';
    return {
      key: `section-year-${year}`,
      label: `${year}`
    };
  }

  if (sortField === 'score') {
    const scoreInt = Math.round(manga.score || 0);
    return {
      key: `section-score-${scoreInt}`,
      label: `${scoreInt}`
    };
  }

  if (sortField === 'volumes') {
    const vols = manga.volumes || 1;
    if (vols <= 5) return { key: 'section-vols-1-5', label: '1-5' };
    if (vols <= 10) return { key: 'section-vols-6-10', label: '6-10' };
    if (vols <= 20) return { key: 'section-vols-11-20', label: '11-20' };
    if (vols <= 30) return { key: 'section-vols-21-30', label: '21-30' };
    if (vols <= 40) return { key: 'section-vols-31-40', label: '31-40' };
    if (vols <= 50) return { key: 'section-vols-41-50', label: '41-50' };
    return { key: 'section-vols-50plus', label: '+50' };
  }

  if (sortField === 'title') {
    const firstLetter = (manga.title || '').trim().charAt(0).toUpperCase();
    const isAlpha = /[A-Z]/.test(firstLetter);
    const letter = isAlpha ? firstLetter : '#';
    return {
      key: `section-letter-${letter}`,
      label: letter
    };
  }

  if (sortField === 'demography') {
    const demo = (manga.demography || 'Unknown').trim();
    return {
      key: `section-demo-${demo.toLowerCase()}`,
      label: demo.charAt(0).toUpperCase() + demo.slice(1).toLowerCase()
    };
  }

  if (sortField === 'publisher') {
    const rawPub = (manga.publisher || 'Unknown').trim();
    const key = `section-pub-${rawPub.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
    let label = '';
    if (rawPub === rawPub.toUpperCase() && rawPub.length > 3) {
      label = rawPub.charAt(0).toUpperCase() + rawPub.slice(1).toLowerCase();
    } else {
      label = rawPub.charAt(0).toUpperCase() + rawPub.slice(1);
    }
    return { key, label };
  }

  return {
    key: 'section-all',
    label: 'Archive'
  };
}

/**
 * Returns a map of category key -> total count of mangas in that category
 * across the entire provided list of mangas.
 */
export function getCategoryTotals(mangas: Manga[], sortField: SortField | string): Map<string, number> {
  const totals = new Map<string, number>();
  for (const manga of mangas) {
    const { key } = getMangaCategoryKeyAndLabel(manga, sortField);
    totals.set(key, (totals.get(key) || 0) + 1);
  }
  return totals;
}
