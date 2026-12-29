import type { ReactNode } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { type StringKey, useTranslation } from '../../i18n';
import { useView } from '../../lib/view';
import type { GridColumns, GroupField, Segment, ViewMode } from '../../types';
import { Icon } from '../ui/Icon';
import { GroupHead, OptionRow } from '../ui/Menu';
import { IndexList, Rail } from './Rail';

const INDEX_TITLES: Record<GroupField, StringKey> = {
  score: 'indexScore',
  title: 'indexTitle',
  readingYear: 'indexReadingYear',
  volumes: 'indexVolumes',
  demography: 'indexDemography',
  publisher: 'indexPublisher',
  authors: 'indexAuthors',
  publicationYear: 'indexPublicationYear',
  news: 'indexNews',
};

interface LeftRailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the series on screen are grouped by. */
  field: GroupField;
  /** Whether the shelf has nothing to filter, only an order. */
  onlySorts: boolean;
  /** Whether some series are left out. */
  restricted: boolean;
  /** Shows them all again, in the same order. */
  onReset: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  columns: GridColumns;
  onColumnsChange: (columns: GridColumns) => void;
  segments: Segment[];
  activeSegment: string | null;
  onSegment: (segment: Segment) => void;
  /** The filters of the shelf on screen. */
  children: ReactNode;
}

/** What is shown and in what order. The narrow column jumps to each group. */
export function LeftRail({
  open,
  onOpenChange,
  field,
  onlySorts,
  restricted,
  onReset,
  viewMode,
  onViewModeChange,
  columns,
  onColumnsChange,
  segments,
  activeSegment,
  onSegment,
  children,
}: LeftRailProps) {
  const { t } = useTranslation();
  const view = useView();
  // Narrower screens fit a number of columns of their own.
  const choosesColumns = useMediaQuery('(min-width: 1280px)') && viewMode === 'grid';
  const inDatabase = view === 'database';

  return (
    <Rail
      side="left"
      open={open}
      onClose={() => onOpenChange(false)}
      label={t(onlySorts ? 'sort' : 'filtersAndSort')}
      head={
        <>
          <button
            type="button"
            onClick={() => onOpenChange(!open)}
            aria-expanded={open}
            aria-label={t(onlySorts ? (open ? 'closeSort' : 'openSort') : open ? 'closeFilters' : 'openFilters')}
            disabled={!inDatabase}
            className="ds-rail__cell ui-hover"
          >
            <Icon name={onlySorts ? 'sort' : 'sliders'} />
            {restricted && <i className="ds-dot" aria-hidden="true" />}
            <span className="ds-rail__lab">{t(onlySorts ? 'sort' : 'filters')}</span>
            <Icon name="close" className="ml-auto" />
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange(viewMode === 'grid' ? 'list' : 'grid')}
            aria-label={t(viewMode === 'grid' ? 'switchToList' : 'switchToGrid')}
            title={t(viewMode === 'grid' ? 'switchToList' : 'switchToGrid')}
            disabled={view === 'add'}
            className="ds-rail__cell ui-hover"
          >
            <Icon name={viewMode} />
            <Icon name={viewMode} className="ds-rail__ic" />
            <span className="ds-rail__lab">{t(viewMode)}</span>
          </button>
        </>
      }
      index={
        <IndexList
          title={t(INDEX_TITLES[field])}
          items={segments}
          keyOf={(segment) => segment.key}
          labelOf={(segment) => segment.shortLabel}
          nameOf={(segment) => `${segment.label} (${segment.count})`}
          isActive={(segment) => segment.key === activeSegment}
          onPick={onSegment}
          disabled={!inDatabase}
        >
          {restricted && (
            <button
              type="button"
              onClick={onReset}
              className="ds-index__reset ui-hover"
              aria-label={t('resetFilters')}
              title={t('resetFilters')}
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </IndexList>
      }
    >
      {choosesColumns && (
        <section className="ds-g">
          <GroupHead n={1} icon="grid">
            {t('view')}
          </GroupHead>
          <OptionRow
            icon="columns"
            label={t('columns')}
            value={columns}
            options={([5, 6, 7, 8] as const).map((n) => ({ value: n, label: String(n) }))}
            onPick={onColumnsChange}
          />
        </section>
      )}
      <section className="ds-g">
        <GroupHead n={choosesColumns ? 2 : 1} icon={onlySorts ? 'sort' : 'sliders'}>
          {t(onlySorts ? 'sort' : 'filtersAndSort')}
        </GroupHead>
        {children}
      </section>
    </Rail>
  );
}
