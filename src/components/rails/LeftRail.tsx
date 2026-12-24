import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useMemo, useState } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { type StringKey, useTranslation } from '../../i18n';
import { foldTransition } from '../../lib/motion';
import { DEFAULT_FILTER, isDefaultFilter, isRestricted } from '../../lib/query';
import { uniqueSorted } from '../../lib/text';
import { useView } from '../../lib/view';
import {
  DEMOGRAPHIES,
  type GridColumns,
  type Manga,
  type MangaFilter,
  type Segment,
  type SortField,
  type ViewMode,
} from '../../types';
import { Icon, type IconName } from '../ui/Icon';
import { ActionRow, GroupHead, OptionRow } from '../ui/Menu';
import { IndexList, Rail } from './Rail';

const SORT_FIELDS: SortField[] = ['score', 'title', 'readingYear', 'volumes', 'demography', 'publisher'];

const INDEX_TITLES: Record<SortField, StringKey> = {
  score: 'indexScore',
  title: 'indexTitle',
  readingYear: 'indexReadingYear',
  volumes: 'indexVolumes',
  demography: 'indexDemography',
  publisher: 'indexPublisher',
};

interface FoldRowProps {
  icon: IconName;
  label: string;
  value: string;
  /** Whether the value differs from the default. */
  changed: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** A filter: its name and current value, with the options underneath. */
const FoldRow = ({ icon, label, value, changed, open, onToggle, children }: FoldRowProps) => (
  <>
    <button type="button" onClick={onToggle} aria-expanded={open} className="ds-act ds-act--v ui-hover">
      <Icon name={icon} />
      <span className="ds-act__t">{label}</span>
      <span className={`ds-act__value ${changed ? 'font-bold' : ''}`}>{value}</span>
      <Icon name="chevron-down" size={16} className={`ds-chev ${open ? 'rotate-180' : ''}`} />
    </button>
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={foldTransition}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  </>
);

interface ChecksProps {
  label: string;
  options: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

/** Any number of options at once. None selected means all of them. */
function Checks({ label, options, selected, onChange }: ChecksProps) {
  const { t } = useTranslation();
  const toggle = (option: string) =>
    onChange(selected.includes(option) ? selected.filter((other) => other !== option) : [...selected, option]);
  return (
    <div role="group" aria-label={label} className="ds-checks">
      <button type="button" aria-pressed={!selected.length} onClick={() => onChange([])} className="ui-hover">
        {t('all')}
      </button>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={selected.includes(option)}
          onClick={() => toggle(option)}
          className="ui-hover"
        >
          {option}
        </button>
      ))}
    </div>
  );
}

interface RangeProps {
  label: string;
  /** From the lowest to the highest. */
  options: number[];
  min?: number;
  max?: number;
  onChange: (min: number | undefined, max: number | undefined) => void;
}

function Range({ label, options, min, max, onChange }: RangeProps) {
  const { t } = useTranslation();
  const limit = (name: string, value: number | undefined, set: (value: number | undefined) => void) => (
    <label>
      {name}
      <select
        value={value ?? ''}
        aria-label={`${label}: ${name}`}
        onChange={(event) => set(event.target.value === '' ? undefined : Number(event.target.value))}
      >
        <option value="">—</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="ds-range">
      {limit(t('from'), min, (value) =>
        onChange(value, value !== undefined && max !== undefined && value > max ? value : max)
      )}
      {limit(t('to'), max, (value) =>
        onChange(value !== undefined && min !== undefined && value < min ? value : min, value)
      )}
    </div>
  );
}

const rangeText = (min: number | undefined, max: number | undefined, all: string) => {
  if (min === undefined && max === undefined) return all;
  if (min === max) return String(min);
  if (max === undefined) return `≥ ${min}`;
  if (min === undefined) return `≤ ${max}`;
  return `${min} – ${max}`;
};

const SCORES = Array.from({ length: 11 }, (_, score) => score);

interface LeftRailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mangas: Manga[];
  filter: MangaFilter;
  onFilterChange: (filter: MangaFilter) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  columns: GridColumns;
  onColumnsChange: (columns: GridColumns) => void;
  segments: Segment[];
  activeSegment: string | null;
  onSegment: (segment: Segment) => void;
}

/** What is shown and in what order. The narrow column jumps to each group. */
export function LeftRail({
  open,
  onOpenChange,
  mangas,
  filter,
  onFilterChange,
  viewMode,
  onViewModeChange,
  columns,
  onColumnsChange,
  segments,
  activeSegment,
  onSegment,
}: LeftRailProps) {
  const { t } = useTranslation();
  const view = useView();
  const [openRow, setOpenRow] = useState<string | null>(null);
  // Narrower screens fit a number of columns of their own.
  const choosesColumns = useMediaQuery('(min-width: 1280px)') && viewMode === 'grid';
  const inDatabase = view === 'database';

  const publishers = useMemo(() => uniqueSorted(mangas.map((manga) => manga.publisher)), [mangas]);
  const years = useMemo(() => [...new Set(mangas.map((manga) => manga.readingYear))].sort((a, b) => a - b), [mangas]);

  const change = (part: Partial<MangaFilter>) => onFilterChange({ ...filter, ...part });
  const row = (id: string) => ({
    open: openRow === id,
    onToggle: () => setOpenRow((current) => (current === id ? null : id)),
  });
  const listText = (values: string[]) => (values.length ? values.join(', ') : t('all'));

  return (
    <Rail
      side="left"
      open={open}
      onClose={() => onOpenChange(false)}
      label={t('filtersAndSort')}
      head={
        <>
          <button
            type="button"
            onClick={() => onOpenChange(!open)}
            aria-expanded={open}
            aria-label={t(open ? 'closeFilters' : 'openFilters')}
            disabled={!inDatabase}
            className="ds-rail__cell ui-hover"
          >
            <Icon name="sliders" />
            {isRestricted(filter) && <i className="ds-dot" aria-hidden="true" />}
            <span className="ds-rail__lab">{t('filters')}</span>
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
          title={t(INDEX_TITLES[filter.sortField])}
          items={segments}
          keyOf={(segment) => segment.key}
          labelOf={(segment) => segment.shortLabel}
          nameOf={(segment) => `${segment.label} (${segment.count})`}
          isActive={(segment) => segment.key === activeSegment}
          onPick={onSegment}
          disabled={!inDatabase}
        >
          {isRestricted(filter) && (
            <button
              type="button"
              onClick={() =>
                onFilterChange({ ...DEFAULT_FILTER, sortField: filter.sortField, sortOrder: filter.sortOrder })
              }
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
          <GroupHead n={1}>{t('view')}</GroupHead>
          <OptionRow
            label={t('columns')}
            value={columns}
            options={([5, 6, 7, 8] as const).map((n) => ({ value: n, label: String(n) }))}
            onPick={onColumnsChange}
          />
        </section>
      )}
      <section className="ds-g">
        <GroupHead n={choosesColumns ? 2 : 1}>{t('filtersAndSort')}</GroupHead>
        <FoldRow
          icon="sort"
          label={t('sortBy')}
          value={t(filter.sortField)}
          changed={filter.sortField !== 'score' || filter.sortOrder !== 'desc'}
          {...row('sort')}
        >
          <div role="radiogroup" aria-label={t('sortBy')} className="ds-checks">
            {SORT_FIELDS.map((field) => (
              <button
                key={field}
                type="button"
                role="radio"
                aria-checked={filter.sortField === field}
                onClick={() => change({ sortField: field })}
                className="ui-hover"
              >
                {t(field)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => change({ sortOrder: filter.sortOrder === 'asc' ? 'desc' : 'asc' })}
              className="ds-checks__order ui-hover"
            >
              <Icon name={filter.sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} size={16} />
              {t(filter.sortOrder === 'asc' ? 'ascending' : 'descending')}
            </button>
          </div>
        </FoldRow>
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
        {!isDefaultFilter(filter) && (
          <ActionRow icon="close" label={t('resetFilters')} onClick={() => onFilterChange(DEFAULT_FILTER)} />
        )}
      </section>
    </Rail>
  );
}
