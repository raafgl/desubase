import { useEffect, useRef } from 'react';
import { coverSrc } from '../../data/covers';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTranslation } from '../../i18n';
import { splitAuthors } from '../../lib/text';
import type { Manga } from '../../types';
import { Cover } from '../series/Cover';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';

interface DetailModalProps {
  manga: Manga;
  /** Its place in the list it was opened from. */
  position: number;
  total: number;
  onStep: (step: 1 | -1) => void;
  onEdit: () => void;
  onDelete: () => void;
  onAuthor: (author: string) => void;
  onPublisher: (publisher: string) => void;
  onYear: (year: number) => void;
  onClose: () => void;
}

export function DetailModal({
  manga,
  position,
  total,
  onStep,
  onEdit,
  onDelete,
  onAuthor,
  onPublisher,
  onYear,
  onClose,
}: DetailModalProps) {
  const { t } = useTranslation();
  const isWide = useMediaQuery('(min-width: 768px)');
  const body = useRef<HTMLDivElement>(null);
  const hasPrevious = position > 0;
  const hasNext = position < total - 1;

  useEffect(() => {
    const step = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' && hasPrevious) onStep(-1);
      if (event.key === 'ArrowRight' && hasNext) onStep(1);
    };
    window.addEventListener('keydown', step);
    return () => window.removeEventListener('keydown', step);
  }, [hasPrevious, hasNext, onStep]);

  useEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [manga.id]);

  const steps = total > 1 && position >= 0 && (
    <div className="ds-steps">
      <button
        type="button"
        onClick={() => onStep(-1)}
        disabled={!hasPrevious}
        className="ui-hover"
        aria-label={t('previous')}
        title={t('previous')}
      >
        <Icon name="chevron-left" />
      </button>
      <span aria-live="polite">{t('positionInList', { n: position + 1, total })}</span>
      <button
        type="button"
        onClick={() => onStep(1)}
        disabled={!hasNext}
        className="ui-hover"
        aria-label={t('next')}
        title={t('next')}
      >
        <Icon name="chevron-right" />
      </button>
    </div>
  );

  return (
    <Modal
      title={manga.title}
      size="max-w-5xl"
      className="ds-modal--detail"
      onClose={onClose}
      headCells={isWide && steps}
    >
      <div ref={body} className="ds-detail" data-lenis-prevent>
        <div className="ds-detail__info">
          <div className="ds-detail__top">
            <p className="ds-detail__title" aria-hidden="true">
              {manga.title}
            </p>
            <div>
              <p>
                {splitAuthors(manga.authors).map((author, i) => (
                  <span key={author}>
                    {i > 0 && ', '}
                    <button
                      type="button"
                      onClick={() => onAuthor(author)}
                      className="ds-link"
                      title={t('searchAuthor', { name: author })}
                    >
                      {author}
                    </button>
                  </span>
                ))}
              </p>
              <span className="ds-score">
                <Icon name="star" size={16} />
                {Math.round(manga.score)} / 10
              </span>
            </div>
          </div>
          <dl className="ds-cells ds-cells--2">
            <div>
              <dt className="ds-lab">{t('volumes')}</dt>
              <dd>{manga.volumes}</dd>
            </div>
            <div>
              <dt className="ds-lab">{t('readingYear')}</dt>
              <dd>
                <button
                  type="button"
                  onClick={() => onYear(manga.readingYear)}
                  className="ds-link"
                  title={t('filterBy', { name: manga.readingYear })}
                >
                  {manga.readingYear}
                </button>
              </dd>
            </div>
            <div>
              <dt className="ds-lab">{t('demography')}</dt>
              <dd>{manga.demography || '—'}</dd>
            </div>
            <div>
              <dt className="ds-lab">{t('publisher')}</dt>
              <dd>
                {manga.publisher ? (
                  <button
                    type="button"
                    onClick={() => onPublisher(manga.publisher!)}
                    className="ds-link"
                    title={t('filterBy', { name: manga.publisher })}
                  >
                    {manga.publisher}
                  </button>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </dl>
          {manga.notes && (
            <div className="ds-detail__notes">
              <h3 className="ds-lab">{t('notes')}</h3>
              <p>{manga.notes}</p>
            </div>
          )}
        </div>
        <div className="ds-detail__cover">
          <Cover key={manga.id} manga={manga} src={coverSrc(manga.coverImage)} eager />
        </div>
        {!isWide && steps}
        <div className="ds-foot">
          <button type="button" onClick={onEdit} className="ui-hover">
            <Icon name="pen" />
            {t('edit')}
          </button>
          <button type="button" onClick={onDelete} className="ui-hover">
            <Icon name="trash" />
            {t('delete')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
