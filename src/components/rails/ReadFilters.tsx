import { useMemo } from 'react';
import { useTranslation } from '../../i18n';
import { DEFAULT_FILTER, isDefaultFilter, isRestricted } from '../../lib/query';
import { uniqueSorted } from '../../lib/text';
import { DEMOGRAPHIES, type Manga, type MangaFilter, type SortField } from '../../types';
import { ActionRow } from '../ui/Menu';
import { GapFilter } from './GapFilter';
import { Checks, FoldRow, Range, rangeText, SortRow, useFoldRows } from './FilterRows';

const SORT_FIELDS: SortField[] = ['score', 'title', 'readingYear', 'volumes', 'demography', 'publisher'];
const SCORES = Array.from({ length: 11 }, (_, score) => score);

interface ReadFiltersProps {
  mangas: Manga[];
  filter: MangaFilter;
  onChange: (filter: MangaFilter) => void;
}

/** Filters of the series already read. */
export function ReadFilters({ mangas, filter, onChange }: ReadFiltersProps) {
  const { t } = useTranslation();
  const row = useFoldRows();
  const publishers = useMemo(() => uniqueSorted(mangas.map((manga) => manga.publisher)), [mangas]);
  const years = useMemo(() => [...new Set(mangas.map((manga) => manga.readingYear))].sort((a, b) => a - b), [mangas]);
  const change = (part: Partial<MangaFilter>) => onChange({ ...filter, ...part });
  const listText = (values: string[]) => (values.length ? values.join(', ') : t('all'));

  return (
    <>
      <SortRow
        fields={SORT_FIELDS}
        field={filter.sortField}
        order={filter.sortOrder}
        changed={filter.sortField !== 'score' || filter.sortOrder !== 'desc'}
        onField={(sortField) => change({ sortField })}
        onOrder={(sortOrder) => change({ sortOrder })}
        {...row('sort')}
      />
      <FoldRow
        icon="star"
        label={t('score')}
        value={rangeText(filter.minScore, filter.maxScore, t('any'))}
        changed={filter.minScore !== undefined || filter.maxScore !== undefined}
        {...row('score')}
      >
        <Range
          label={t('score')}
          options={SCORES}
          min={filter.minScore}
          max={filter.maxScore}
          onChange={(minScore, maxScore) => change({ minScore, maxScore })}
        />
      </FoldRow>
      <FoldRow
        icon="calendar"
        label={t('readingYear')}
        value={rangeText(filter.minYear, filter.maxYear, t('any'))}
        changed={filter.minYear !== undefined || filter.maxYear !== undefined}
        {...row('year')}
      >
        <Range
          label={t('readingYear')}
          options={years}
          min={filter.minYear}
          max={filter.maxYear}
          onChange={(minYear, maxYear) => change({ minYear, maxYear })}
        />
      </FoldRow>
      <FoldRow
        icon="users"
        label={t('demography')}
        value={listText(filter.demographies)}
        changed={filter.demographies.length > 0}
        {...row('demography')}
      >
        <Checks
          label={t('demography')}
          options={[...DEMOGRAPHIES]}
          selected={filter.demographies}
          onChange={(demographies) => change({ demographies })}
        />
      </FoldRow>
      {publishers.length > 0 && (
        <FoldRow
          icon="building"
          label={t('publisher')}
          value={listText(filter.publishers)}
          changed={filter.publishers.length > 0}
          {...row('publisher')}
        >
          <Checks
            label={t('publisher')}
            options={publishers}
            selected={filter.publishers}
            onChange={(selected) => change({ publishers: selected })}
          />
        </FoldRow>
      )}
      <GapFilter series={mangas} value={filter.gap} onPick={(gap) => change({ gap })} {...row('gap')} />
      {!isDefaultFilter(filter) && (
        <ActionRow
          icon="close"
          label={t(isRestricted(filter) ? 'resetFilters' : 'resetSort')}
          onClick={() => onChange(DEFAULT_FILTER)}
        />
      )}
    </>
  );
}
