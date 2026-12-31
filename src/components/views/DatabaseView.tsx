import { motion } from 'motion/react';
import { type ReactNode, useMemo } from 'react';
import { useTranslation } from '../../i18n';
import { viewMotion } from '../../lib/motion';
import { buildPage } from '../../lib/query';
import type { GridColumns, ItemsPerPage, GroupField, Manga, Segment, ViewMode } from '../../types';
import { Icon } from '../ui/Icon';
import { SeriesGroups } from '../series/SeriesGroups';

interface DatabaseViewProps {
  /** Already filtered and sorted. */
  mangas: Manga[];
  /** What they are grouped by. */
  field: GroupField;
  segments: Segment[];
  page: number;
  pages: number;
  itemsPerPage: ItemsPerPage;
  viewMode: ViewMode;
  columns: GridColumns;
  onPage: (page: number) => void;
  onOpen: (manga: Manga) => void;
  /** Whether the cards say what each series lacks. */
  showGaps?: boolean;
  /** The choice between read and pending, if there is one. */
  shelves?: ReactNode;
  /** Shown when there are no series. */
  empty: ReactNode;
}

export function DatabaseView({
  mangas,
  field,
  segments,
  page,
  pages,
  itemsPerPage,
  viewMode,
  columns,
  onPage,
  onOpen,
  showGaps,
  shelves,
  empty,
}: DatabaseViewProps) {
  const { t } = useTranslation();
  const groups = useMemo(
    () => buildPage(mangas, field, page, itemsPerPage, segments, t),
    [mangas, field, page, itemsPerPage, segments, t]
  );

  // Without shelves, the empty state fills the section by itself.
  if (!mangas.length && !shelves) return empty;

  return (
    <motion.div exit={viewMotion.exit}>
      {shelves}
      {!mangas.length && empty}
      <SeriesGroups
        // A new page or another order enters again from the top.
        key={`${viewMode}-${field}-${page}`}
        groups={groups}
        field={field}
        viewMode={viewMode}
        columns={columns}
        onOpen={onOpen}
        showGaps={showGaps}
      />
      {pages > 1 && (
        <nav className="ds-pager" aria-label={t('pages')}>
          <p>{t('pageOf', { n: page, total: pages })}</p>
          <div>
            <button type="button" onClick={() => onPage(page - 1)} disabled={page === 1} className="ds-quiet ui-hover">
              <Icon name="chevron-left" size={16} />
              {t('previous')}
            </button>
            <button
              type="button"
              onClick={() => onPage(page + 1)}
              disabled={page === pages}
              className="ds-quiet ui-hover"
            >
              {t('next')}
              <Icon name="chevron-right" size={16} />
            </button>
          </div>
        </nav>
      )}
    </motion.div>
  );
}
