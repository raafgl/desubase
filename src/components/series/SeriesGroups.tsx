import { motion } from 'motion/react';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { coverSrc } from '../../data/covers';
import { useIsDesktop, useMediaQuery } from '../../hooks/useMediaQuery';
import { useWindowWidth } from '../../hooks/useWindowWidth';
import { countSeries, useTranslation } from '../../i18n';
import { foldTransition } from '../../lib/motion';
import type { Group } from '../../lib/query';
import type { GridColumns, GroupField, Manga, ViewMode } from '../../types';
import { Icon } from '../ui/Icon';
import { SectionBand } from '../ui/SectionBand';
import { SeriesCard, SeriesRow } from './SeriesItem';

interface GroupSectionProps {
  group: Group;
  field: GroupField;
  topLine: boolean;
  style?: CSSProperties;
  children: ReactNode;
}

function GroupSection({ group, field, topLine, style, children }: GroupSectionProps) {
  const { t } = useTranslation();
  const [folded, setFolded] = useState(false);
  return (
    <section id={group.key} style={style}>
      <SectionBand
        label={group.label}
        caption={t(field)}
        count={countSeries(t, group.total)}
        topLine={topLine}
        actions={
          // Groups that share a row are small and have no room for it.
          !style && (
            <button
              type="button"
              onClick={() => setFolded(!folded)}
              aria-expanded={!folded}
              aria-label={`${t(folded ? 'unfold' : 'fold')}: ${group.label}`}
              className="ds-quiet ds-quiet--fold ui-hover"
            >
              <Icon name={folded ? 'chevron-down' : 'chevron-up'} size={16} />
              <span>{t(folded ? 'unfold' : 'fold')}</span>
            </button>
          )
        }
      />
      <motion.div
        initial={false}
        animate={{ height: folded ? 0 : 'auto', opacity: folded ? 0 : 1 }}
        transition={foldTransition}
        className="overflow-hidden"
        inert={folded}
      >
        {children}
      </motion.div>
    </section>
  );
}

interface PackedGroup {
  group: Group;
  span: number;
}

/** Puts small neighbouring groups in the same row while they fit, so a page is not mostly empty. */
function packRows(groups: Group[], columns: number, columnWidth: number) {
  const rows: PackedGroup[][] = [];
  let used = columns;
  for (const group of groups) {
    const labelWidth = group.label.length > 3 ? 560 : 370;
    const span = Math.max(group.mangas.length, Math.ceil(labelWidth / columnWidth));
    if (used + span <= columns) {
      rows[rows.length - 1].push({ group, span });
      used += span;
    } else {
      rows.push([{ group, span }]);
      used = span;
    }
  }
  // The last group of a shared row takes the space that is left.
  for (const row of rows) {
    if (row.length > 1) row[row.length - 1].span = columns - row.slice(0, -1).reduce((sum, { span }) => sum + span, 0);
  }
  return rows;
}

const RAILS_AND_GUTTERS = 208;

interface SeriesGroupsProps {
  groups: Group[];
  field: GroupField;
  viewMode: ViewMode;
  columns: GridColumns;
  onOpen: (manga: Manga) => void;
  showGaps?: boolean;
}

export function SeriesGroups({ groups, field, viewMode, columns, onOpen, showGaps }: SeriesGroupsProps) {
  const isDesktop = useIsDesktop();
  const isWide = useMediaQuery('(min-width: 1280px)');
  const width = useWindowWidth();
  let index = 0;

  if (viewMode === 'list') {
    return (
      <div className="series-view-root series-view-root--list">
        {groups.map((group) => (
          <GroupSection key={group.key} group={group} field={field} topLine={false}>
            <div className="series-list-container">
              {group.mangas.map((manga) => (
                <SeriesRow
                  key={manga.id}
                  manga={manga}
                  cover={coverSrc(manga.coverImage)}
                  index={index++}
                  onOpen={onOpen}
                  showGaps={showGaps}
                />
              ))}
            </div>
          </GroupSection>
        ))}
      </div>
    );
  }

  const columnCount = isWide ? columns : columns > 6 ? 6 : 5;
  const rows = isDesktop
    ? packRows(groups, columnCount, (width - RAILS_AND_GUTTERS) / columnCount)
    : groups.map((group) => [{ group, span: 0 }]);

  const cards = (group: Group, span?: number) => (
    <div
      className={`series-grid-container manga-grid-cols-${columns}`}
      style={span ? { gridTemplateColumns: `repeat(${span}, minmax(0, 1fr))` } : undefined}
    >
      {group.mangas.map((manga) => (
        <SeriesCard
          key={manga.id}
          manga={manga}
          cover={coverSrc(manga.coverImage)}
          index={index++}
          onOpen={onOpen}
          showGaps={showGaps}
        />
      ))}
    </div>
  );

  return (
    <div className="series-view-root space-y-16 md:space-y-24">
      {rows.map((row, i) =>
        row.length === 1 ? (
          <GroupSection key={row[0].group.key} group={row[0].group} field={field} topLine={i > 0}>
            {cards(row[0].group)}
          </GroupSection>
        ) : (
          <div
            key={row[0].group.key}
            className="ds-pack"
            style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
          >
            {row.map(({ group, span }) => (
              <GroupSection
                key={group.key}
                group={group}
                field={field}
                topLine={i > 0}
                style={{ gridColumn: `span ${span}` }}
              >
                {cards(group, span)}
              </GroupSection>
            ))}
          </div>
        )
      )}
    </div>
  );
}
