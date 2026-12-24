import { useTranslation } from '../../i18n';
import { DEFAULT_READING_FILTER, isDefaultReadingFilter } from '../../lib/query';
import type { ReadingFilter, ReadingSortField } from '../../types';
import { ActionRow } from '../ui/Menu';
import { SortRow, useFoldRows } from './FilterRows';

const SORT_FIELDS: ReadingSortField[] = ['news', 'title', 'authors', 'volumes'];

interface ReadingFiltersProps {
  filter: ReadingFilter;
  onChange: (filter: ReadingFilter) => void;
  /** Absent when there is nothing to mark. */
  onAllUpToDate?: () => void;
}

/** Order of the series being read. They are few, so there is nothing to filter. */
export function ReadingFilters({ filter, onChange, onAllUpToDate }: ReadingFiltersProps) {
  const { t } = useTranslation();
  const row = useFoldRows();
  return (
    <>
      <SortRow
        fields={SORT_FIELDS}
        field={filter.sortField}
        order={filter.sortOrder}
        changed={!isDefaultReadingFilter(filter)}
        onField={(sortField) => onChange({ ...filter, sortField })}
        onOrder={(sortOrder) => onChange({ ...filter, sortOrder })}
        {...row('sort')}
      />
      {onAllUpToDate && <ActionRow icon="check" label={t('allUpToDate')} onClick={onAllUpToDate} />}
      {!isDefaultReadingFilter(filter) && (
        <ActionRow icon="close" label={t('resetFilters')} onClick={() => onChange(DEFAULT_READING_FILTER)} />
      )}
    </>
  );
}
