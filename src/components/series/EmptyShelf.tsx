import { useTranslation } from '../../i18n';
import { DEFAULT_FILTER, DEFAULT_PENDING_FILTER, isPendingRestricted, isRestricted } from '../../lib/query';
import type { MangaFilter, PendingFilter, Shelf } from '../../types';
import { EmptyState } from '../ui/EmptyState';
import { Icon, SHELF_ICONS } from '../ui/Icon';

interface EmptyShelfProps {
  shelf: Shelf;
  filter: MangaFilter;
  onFilter: (filter: MangaFilter) => void;
  pendingFilter: PendingFilter;
  onPendingFilter: (filter: PendingFilter) => void;
  onAdd: () => void;
  onImport: () => void;
}

/** Why the shelf has nothing to show, and what to do about it. */
export function EmptyShelf(props: EmptyShelfProps) {
  const { shelf, filter, onFilter, pendingFilter, onPendingFilter, onAdd, onImport } = props;
  const { t } = useTranslation();

  if (shelf === 'reading') {
    return <EmptyState symbol="database" title={t('readingEmptyTitle')} text={t('readingEmptyText')} />;
  }
  const { dropped: inDropped, ...limits } = pendingFilter;
  if (shelf === 'read' ? isRestricted(filter) : isPendingRestricted({ ...limits, dropped: false })) {
    const { gap } = shelf === 'read' ? filter : pendingFilter;
    const reset = () =>
      shelf === 'read' ? onFilter(DEFAULT_FILTER) : onPendingFilter({ ...DEFAULT_PENDING_FILTER, dropped: inDropped });
    return (
      <EmptyState
        symbol="database"
        title={t(gap ? 'gapEmptyTitle' : 'noMatchTitle')}
        text={t(gap ? 'gapEmptyText' : 'noMatchFilters')}
      >
        <button type="button" onClick={reset} className="ds-main ui-hover">
          <Icon name="close" size={16} />
          {t('resetFilters')}
        </button>
      </EmptyState>
    );
  }
  if (shelf === 'pending' && !inDropped) {
    return <EmptyState symbol="database" title={t('pendingEmptyTitle')} text={t('pendingEmptyText')} />;
  }
  if (shelf === 'pending') {
    return (
      <EmptyState symbol="database" title={t('droppedEmptyTitle')} text={t('droppedEmptyText')}>
        <button
          type="button"
          onClick={() => onPendingFilter({ ...pendingFilter, dropped: false })}
          className="ds-main ui-hover"
        >
          <Icon name={SHELF_ICONS.shelfPending} size={16} />
          {t('seePending')}
        </button>
      </EmptyState>
    );
  }
  return (
    <EmptyState symbol="database" title={t('emptyTitle')} text={t('emptyText')}>
      <button type="button" onClick={onAdd} className="ds-main ui-hover">
        <Icon name="plus" size={16} />
        {t('addSeries')}
      </button>
      <button type="button" onClick={onImport} className="ds-quiet ui-hover">
        <Icon name="upload" size={16} />
        {t('importData')}
      </button>
    </EmptyState>
  );
}
