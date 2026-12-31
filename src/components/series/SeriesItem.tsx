import { type ComponentType, type CSSProperties, type KeyboardEvent, memo } from 'react';
import { countVolumes, useTranslation } from '../../i18n';
import { editionsOf, gapsOf, pendingOf, progressOf } from '../../lib/pending';
import type { Manga } from '../../types';
import { FACT_ICONS, Icon } from '../ui/Icon';
import { Cover } from './Cover';

export interface SeriesItemProps {
  manga: Manga;
  /** Address of its cover, empty while it is on the way. */
  cover: string;
  /** Position on the page, for the staggered entrance. */
  index: number;
  onOpen: (manga: Manga) => void;
  /** Whether to say what it lacks, instead of its score or editions. */
  showGaps?: boolean;
}

/** Everything both presentations share: opening, spoken name and entrance. */
function useItem({ manga, index, onOpen, showGaps }: SeriesItemProps) {
  const { t } = useTranslation();
  const gaps = showGaps ? gapsOf(manga) : [];
  const score = Math.round(manga.score);
  const pending = pendingOf(manga);
  const year = pending ? pending.year : manga.readingYear;
  const editions = pending && editionsOf(pending);
  const progress = progressOf(manga);
  const chapter = pending?.chapter && t('chapterShort', { n: pending.chapter });
  /** What a series being read says: chapters to catch up on, or the last one. */
  const news = progress?.fresh ? t(progress.fresh === 1 ? 'freshOne' : 'freshMany', { n: progress.fresh }) : chapter;
  const spoken = () => {
    if (progress)
      return [news, progress.seen !== undefined && !progress.fresh && t('newsDone')].filter(Boolean).join(', ');
    return pending ? editions || t('licenseNone') : `${t('score')} ${score}`;
  };
  return {
    t,
    gaps,
    year,
    /** The company worth knowing: who sells it, for a series still to be bought. */
    publisher: pending ? (pending.licenseEs ?? pending.licenseEn ?? manga.publisher) : manga.publisher,
    /** Set only for a series being read. */
    progress,
    /** The score, the languages it can be bought in or the chapters out. */
    badge: gaps.length ? (
      <>
        <Icon name={gaps.length > 1 ? 'incomplete' : FACT_ICONS[gaps[0]]} size={16} />
        {gaps.length > 1 ? t('gapMany', { n: gaps.length }) : t('gapSome', { name: t(gaps[0]).toLowerCase() })}
      </>
    ) : progress ? (
      news && (
        <>
          {progress.seen !== undefined && !progress.fresh && <Icon name="check" size={16} />}
          {news}
        </>
      )
    ) : pending ? (
      editions
    ) : (
      <>
        <Icon name="star" size={16} />
        {score}
      </>
    ),
    props: {
      role: 'button',
      tabIndex: 0,
      'data-id': manga.id,
      'aria-label': `${manga.title}, ${manga.authors}. ${spoken()}, ${year}`,
      style: { animationDelay: `${Math.min(index, 12) * 40}ms` } as CSSProperties,
      onClick: () => onOpen(manga),
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onOpen(manga);
      },
    },
  };
}

const same = (a: SeriesItemProps, b: SeriesItemProps) =>
  a.manga.id === b.manga.id &&
  a.manga.updatedAt === b.manga.updatedAt &&
  a.manga.rev === b.manga.rev &&
  pendingOf(a.manga) === pendingOf(b.manga) &&
  progressOf(a.manga)?.seen === progressOf(b.manga)?.seen &&
  a.cover === b.cover &&
  a.index === b.index &&
  a.showGaps === b.showGaps &&
  a.onOpen === b.onOpen;

export const SeriesCard: ComponentType<SeriesItemProps> = memo((item: SeriesItemProps) => {
  const { manga, cover } = item;
  const { t, year, publisher, progress, badge, props } = useItem(item);
  return (
    <div {...props} className="stagger-item series-card group relative flex flex-col cursor-pointer">
      <div className="relative w-full overflow-hidden bg-transparent mb-3.5 aspect-[2/3] border border-[#fffcef] rounded-none">
        <Cover manga={manga} src={cover} />
        <div className="series-card__strip">
          <span>
            <span className="font-mono">{year}</span>
            <span className="truncate">{[publisher, manga.demography].filter(Boolean).join(' · ')}</span>
          </span>
          <Icon name="arrow-right" size={16} />
        </div>
        {badge && <div className="series-card__score ds-badge">{badge}</div>}
      </div>
      <div className="relative flex flex-col flex-1 px-1 pb-3">
        <span className="series-card__rule" />
        <h3 className="series-card__title" title={manga.title}>
          {manga.title}
        </h3>
        <div className="series-card__foot">
          <p title={manga.authors}>{manga.authors}</p>
          <p>
            {progress && !manga.volumes ? (
              t('noVolumes')
            ) : (
              <>
                <span className="font-mono">{String(manga.volumes).padStart(2, '0')}</span>{' '}
                {t(manga.volumes === 1 ? 'volumeOne' : 'volumeMany')}
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}, same);

export const SeriesRow: ComponentType<SeriesItemProps> = memo((item: SeriesItemProps) => {
  const { manga, cover } = item;
  const { t, gaps, year, publisher, progress, badge, props } = useItem(item);
  return (
    <div
      {...props}
      className={`stagger-item series-list-item series-row ${gaps.length ? 'series-row--gaps' : progress ? 'series-row--reading' : ''} ui-hover`}
    >
      <div className="series-row__cover">
        <Cover manga={manga} src={cover} />
      </div>
      <h3 className="series-row__title">{manga.title}</h3>
      <div className="series-row__who">
        <span title={manga.authors}>{manga.authors}</span>
        <small className="series-row__more" title={publisher}>
          {publisher}
        </small>
      </div>
      <small className="series-row__demography">{manga.demography}</small>
      <div className="series-row__when">
        <span className="font-mono series-row__more">{year}</span>
        <small>{progress && !manga.volumes ? t('noVolumes') : countVolumes(t, manga.volumes)}</small>
      </div>
      {badge && <div className="ds-badge">{badge}</div>}
    </div>
  );
}, same);
