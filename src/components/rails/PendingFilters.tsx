import { useMemo } from 'react';
import { type StringKey, useTranslation, withThousands } from '../../i18n';
import { genreName } from '../../lib/pending';
import { DEFAULT_PENDING_FILTER, isDefaultPendingFilter, isPendingRestricted } from '../../lib/query';
import type { PendingFilter, PendingManga, PendingSortField, VolumeRange } from '../../types';
import { ActionRow } from '../ui/Menu';
import { GapFilter } from './GapFilter';
import { Checks, Choice, FoldRow, SortRow, useFoldRows } from './FilterRows';
import { FACT_ICONS, type IconName, SHELF_ICONS } from '../ui/Icon';

const SORT_FIELDS: PendingSortField[] = ['title', 'authors', 'publicationYear', 'volumes'];
const VOLUMES: VolumeRange[] = ['1', '2-5', '6-10', '11-20', '21-', '0'];

interface PendingFiltersProps {
  /** All of them, whatever the filter. */
  series: PendingManga[];
  dropped: number;
  filter: PendingFilter;
  onChange: (filter: PendingFilter) => void;
}

/** Filters of the series still to read. Genres only exist here. */
export function PendingFilters({ series, dropped, filter, onChange }: PendingFiltersProps) {
  const { t, language } = useTranslation();
  const row = useFoldRows();
  const change = (part: Partial<PendingFilter>) => onChange({ ...filter, ...part });
  const nameOf = (genre: string) => genreName(genre, language);
  const genres = useMemo(
    () =>
      [...new Set(series.flatMap(({ pending }) => pending.genres ?? []))].sort((a, b) =>
        genreName(a, language).localeCompare(genreName(b, language))
      ),
    [series, language]
  );

  const volumesText = (range: VolumeRange) => {
    if (range === '0') return t('noVolumes');
    return range.endsWith('-') ? t('orMore', { n: range.slice(0, -1) }) : range.replace('-', ' – ');
  };

  /** A filter with a single value. The first option removes it. */
  const single = <K extends 'license' | 'status' | 'volumes' | 'award' | 'mangadex'>(
    key: K,
    icon: IconName,
    label: string,
    every: StringKey,
    options: [NonNullable<PendingFilter[K]>, string][]
  ) => {
    const value = filter[key] as NonNullable<PendingFilter[K]> | undefined;
    return (
      <FoldRow
        icon={icon}
        label={label}
        value={options.find(([option]) => option === value)?.[1] ?? t(every)}
        changed={value !== undefined}
        {...row(key)}
      >
        <Choice
          label={label}
          options={[
            { value: undefined, label: t(every) },
            ...options.map(([option, name]) => ({ value: option, label: name })),
          ]}
          value={value}
          onPick={(picked) => change({ [key]: picked })}
        />
      </FoldRow>
    );
  };

  return (
    <>
      <SortRow
        fields={SORT_FIELDS}
        field={filter.sortField}
        order={filter.sortOrder}
        changed={filter.sortField !== 'title' || filter.sortOrder !== 'asc'}
        onField={(sortField) => change({ sortField })}
        onOrder={(sortOrder) => change({ sortOrder })}
        {...row('sort')}
      />
      {single('license', FACT_ICONS.licenseEs, t('license'), 'all', [
        ['es', t('licenseEs')],
        ['en', t('licenseEn')],
        ['both', t('licenseBoth')],
        ['none', t('licenseNone')],
      ])}
      {single('status', FACT_ICONS.status, t('statusInJapan'), 'all', [
        ['finished', t('statusFinished')],
        ['ongoing', t('statusOngoing')],
      ])}
      {single(
        'volumes',
        'layers',
        t('volumes'),
        'any',
        VOLUMES.map((range) => [range, volumesText(range)])
      )}
      <FoldRow
        icon={FACT_ICONS.genres}
        label={t('genres')}
        value={filter.genres.length ? filter.genres.map(nameOf).join(', ') : t('any')}
        changed={filter.genres.length > 0}
        {...row('genres')}
      >
        <Checks
          label={t('genres')}
          options={genres}
          every={t('any')}
          nameOf={nameOf}
          selected={filter.genres}
          onChange={(selected) => change({ genres: selected })}
        />
      </FoldRow>
      {single('award', FACT_ICONS.awards, t('award'), 'any', [
        ['any', t('awardAny')],
        ['Tsugi Manga', 'Tsugi Manga'],
        ['Kono Manga', 'Kono Manga'],
        ['Manga Taishō', 'Manga Taishō'],
      ])}
      {single('mangadex', FACT_ICONS.mangadex, 'MangaDex', 'all', [
        ['yes', t('mangadexYes')],
        ['no', t('mangadexNo')],
      ])}
      <GapFilter series={series} value={filter.gap} onPick={(gap) => change({ gap })} {...row('gap')} />
      <ActionRow
        icon={filter.dropped ? SHELF_ICONS.shelfPending : SHELF_ICONS.shelfDropped}
        label={filter.dropped ? t('seePending') : `${t('seeDropped')} (${withThousands(t, dropped)})`}
        onClick={() => change({ dropped: !filter.dropped })}
      />
      {!isDefaultPendingFilter(filter) && (
        <ActionRow
          icon="close"
          label={t(isPendingRestricted(filter) ? 'resetFilters' : 'resetSort')}
          onClick={() => onChange(DEFAULT_PENDING_FILTER)}
        />
      )}
    </>
  );
}
