import { useMemo, useState } from 'react';
import { countSeries, countVolumes, useTranslation, withThousands } from '../../i18n';
import type { Manga, MangaFilter } from '../../types';
import { FACT_ICONS, Icon } from '../ui/Icon';
import { GroupHead } from '../ui/Menu';
import { Modal } from '../ui/Modal';

const TOP = 6;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

interface Tally {
  name: string;
  count: number;
  volumes: number;
  average: number;
}

function tally(mangas: Manga[], keyOf: (manga: Manga) => string): Tally[] {
  const groups = new Map<string, Manga[]>();
  for (const manga of mangas) {
    const key = keyOf(manga);
    groups.set(key, [...(groups.get(key) ?? []), manga]);
  }
  return [...groups]
    .map(([name, group]) => ({
      name,
      count: group.length,
      volumes: sum(group.map((manga) => manga.volumes)),
      average: sum(group.map((manga) => manga.score)) / group.length,
    }))
    .sort((a, b) => b.count - a.count || b.volumes - a.volumes);
}

const Bar = ({ share }: { share: number }) => (
  <div className="ds-bar" aria-hidden="true">
    <i style={{ width: `${share * 100}%` }} />
  </div>
);

interface StatisticsModalProps {
  /** The series read: the others have nothing to count yet. */
  mangas: Manga[];
  /** Goes to the series behind a figure. */
  onFilter: (limits: Partial<MangaFilter>) => void;
  onPublisher: (publisher: string) => void;
  onClose: () => void;
}

export function StatisticsModal({ mangas, onFilter, onPublisher, onClose }: StatisticsModalProps) {
  const { t, language } = useTranslation();
  const [showAll, setShowAll] = useState(false);

  const stats = useMemo(() => {
    const scores = Array<number>(11).fill(0);
    for (const manga of mangas) scores[Math.min(10, Math.max(0, Math.round(manga.score)))]++;
    /** The ones without that fact do not make a group. */
    const known = (factOf: (manga: Manga) => string | undefined) =>
      tally(
        mangas.filter((manga) => factOf(manga)?.trim()),
        (manga) => factOf(manga)!.trim()
      );
    return {
      scores,
      volumes: sum(mangas.map((manga) => manga.volumes)),
      average: mangas.length ? sum(mangas.map((manga) => manga.score)) / mangas.length : null,
      demographies: known((manga) => manga.demography),
      publishers: known((manga) => manga.publisher),
      years: tally(mangas, (manga) => String(manga.readingYear)).sort((a, b) => Number(b.name) - Number(a.name)),
    };
  }, [mangas]);

  const number = (value: number, digits = 0) =>
    digits
      ? value.toLocaleString(language, { minimumFractionDigits: digits, maximumFractionDigits: digits })
      : withThousands(t, value);
  const percent = (count: number) =>
    (count / mangas.length).toLocaleString(language, { style: 'percent', maximumFractionDigits: 1 });

  const share = (item: Tally, highest: number, withScore: boolean, open: () => void) => (
    <button
      key={item.name}
      type="button"
      onClick={open}
      title={t('filterBy', { name: item.name })}
      className="ds-stat ui-hover"
    >
      <div className="ds-cell2">
        <b title={item.name}>{item.name}</b>
        <span>
          {withScore && (
            <em>
              <Icon name="star" size={16} />
              {number(item.average, 1)}
            </em>
          )}
          {percent(item.count)}
        </span>
      </div>
      <Bar share={item.count / highest} />
      <div className="ds-cell2">
        <span>{countSeries(t, item.count)}</span>
        <span>{countVolumes(t, item.volumes)}</span>
      </div>
    </button>
  );

  const publishers = showAll ? stats.publishers : stats.publishers.slice(0, TOP);

  return (
    <Modal title={t('statisticsRead')} icon="chart" size="max-w-4xl" onClose={onClose}>
      <div className="ds-body" data-lenis-prevent>
        <dl className="ds-cells ds-cells--3 ds-kpi">
          <div>
            <dt className="ds-lab">
              <Icon name="library" size={16} />
              {t('totalSeries')}
            </dt>
            <dd>{number(mangas.length)}</dd>
          </div>
          <div>
            <dt className="ds-lab">
              <Icon name={FACT_ICONS.volumes} size={16} />
              {t('totalVolumes')}
            </dt>
            <dd>{number(stats.volumes)}</dd>
          </div>
          <div>
            <dt className="ds-lab">
              <Icon name={FACT_ICONS.score} size={16} />
              {t('averageScore')}
            </dt>
            <dd>
              {stats.average === null ? '—' : number(stats.average, 1)}
              <small> / 10</small>
            </dd>
          </div>
        </dl>
        {mangas.length > 0 && (
          <>
            <section className="ds-g">
              <GroupHead n={1} icon={FACT_ICONS.score}>
                {t('scoreDistribution')}
              </GroupHead>
              <div className="ds-dist">
                {stats.scores
                  .map((count, score) => (
                    <button
                      key={score}
                      type="button"
                      disabled={!count}
                      onClick={() => onFilter({ minScore: score, maxScore: score })}
                      aria-label={`${t('score')} ${score}: ${countSeries(t, count)}`}
                      className="ds-stat ui-hover"
                    >
                      <b>{score}</b>
                      <Bar share={count / Math.max(...stats.scores)} />
                      <span>{count}</span>
                    </button>
                  ))
                  .reverse()}
              </div>
            </section>
            <section className="ds-g">
              <GroupHead n={2} icon={FACT_ICONS.demography} aside={`${stats.demographies.length} ${t('demographies')}`}>
                {t('demography')}
              </GroupHead>
              <div className="ds-cells ds-cells--2">
                {stats.demographies.map((item) =>
                  share(item, stats.demographies[0].count, false, () => onFilter({ demographies: [item.name] }))
                )}
              </div>
            </section>
            <section className="ds-g">
              <GroupHead n={3} icon={FACT_ICONS.publisher} aside={`${stats.publishers.length} ${t('publishers')}`}>
                {t('publisher')}
              </GroupHead>
              <div className="ds-cells ds-cells--2">
                {publishers.map((item) => share(item, stats.publishers[0].count, true, () => onPublisher(item.name)))}
              </div>
              {stats.publishers.length > TOP && (
                <button
                  type="button"
                  onClick={() => setShowAll(!showAll)}
                  aria-expanded={showAll}
                  className="ds-act ds-act--more ui-hover"
                >
                  <Icon name={showAll ? 'chevron-up' : 'chevron-down'} />
                  <span className="ds-act__t">
                    {showAll ? t('showLess') : t('showAll', { n: stats.publishers.length })}
                  </span>
                </button>
              )}
            </section>
            <section className="ds-g">
              <GroupHead n={4} icon={FACT_ICONS.readingYear}>
                {t('seriesByYear')}
              </GroupHead>
              <div className="ds-cells ds-cells--4">
                {stats.years.map((year) => (
                  <button
                    key={year.name}
                    type="button"
                    onClick={() => onFilter({ minYear: Number(year.name), maxYear: Number(year.name) })}
                    title={t('filterBy', { name: year.name })}
                    className="ds-stat ds-cell2 ui-hover"
                  >
                    <b className="font-mono">{year.name}</b>
                    <span>{year.count}</span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </Modal>
  );
}
