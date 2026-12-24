import { motion } from 'motion/react';
import { useMemo } from 'react';
import { useTranslation } from '../../i18n';
import { viewMotion } from '../../lib/motion';
import { buildPage, isRestricted } from '../../lib/query';
import type { GridColumns, ItemsPerPage, Manga, MangaFilter, Segment, ViewMode } from '../../types';
import { SeriesGroups } from '../series/SeriesGroups';
import { EmptyState } from '../ui/EmptyState';

interface DatabaseViewProps {
  /** Already filtered and sorted. */
  mangas: Manga[];
  filter: MangaFilter;
  segments: Segment[];
  page: number;
  pages: number;
  itemsPerPage: ItemsPerPage;
  viewMode: ViewMode;
  columns: GridColumns;
  onPage: (page: number) => void;
  onOpen: (manga: Manga) => void;
  onAdd: () => void;
  onImport: () => void;
  onResetFilter: () => void;
}

export function DatabaseView({
  mangas,
  filter,
  segments,
  page,
  pages,
  itemsPerPage,
  viewMode,
  columns,
  onPage,
  onOpen,
  onAdd,
  onImport,
  onResetFilter,
}: DatabaseViewProps) {
  const { t } = useTranslation();
  const groups = useMemo(
    () => buildPage(mangas, filter.sortField, page, itemsPerPage, segments, t),
    [mangas, filter.sortField, page, itemsPerPage, segments, t]
  );

  if (!mangas.length) {
    return isRestricted(filter) ? (
      <EmptyState symbol="database" title={t('noMatchTitle')} text={t('noMatchFilters')}>
        <button type="button" onClick={onResetFilter} className="ds-main ui-hover">
          {t('resetFilters')}
        </button>
      </EmptyState>
    ) : (
      <EmptyState symbol="database" title={t('emptyTitle')} text={t('emptyText')}>
        <button type="button" onClick={onAdd} className="ds-main ui-hover">
          {t('addSeries')}
        </button>
        <button type="button" onClick={onImport} className="ds-quiet ui-hover">
          {t('importData')}
        </button>
      </EmptyState>
    );
  }

  return (
    <motion.div exit={viewMotion.exit}>
      <SeriesGroups
        // A new page or another order enters again from the top.
        key={`${viewMode}-${filter.sortField}-${page}`}
        groups={groups}
        field={filter.sortField}
        viewMode={viewMode}
        columns={columns}
        onOpen={onOpen}
      />
      {pages > 1 && (
        <nav className="ds-pager" aria-label={t('pages')}>
          <p>{t('pageOf', { n: page, total: pages })}</p>
          <div>
            <button type="button" onClick={() => onPage(page - 1)} disabled={page === 1} className="ds-quiet ui-hover">
              {t('previous')}
            </button>
            <button
              type="button"
              onClick={() => onPage(page + 1)}
              disabled={page === pages}
              className="ds-quiet ui-hover"
            >
              {t('next')}
            </button>
          </div>
        </nav>
      )}
    </motion.div>
  );
}
