import { type ReactNode, useEffect, useRef } from 'react';
import { coverSrc } from '../../data/covers';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTranslation, withThousands } from '../../i18n';
import { splitAuthors } from '../../lib/text';
import type { Manga } from '../../types';
import { Cover } from '../series/Cover';
import { FACT_ICONS, type FactName, Icon, SHELF_ICONS } from '../ui/Icon';
import { Modal } from '../ui/Modal';

export interface SeriesSheetProps {
  manga: Manga;
  /** Where it is. */
  shelf: keyof typeof SHELF_ICONS;
  /** Its place in the list it was opened from. */
  position: number;
  total: number;
  onStep: (step: 1 | -1) => void;
  onAuthor: (author: string) => void;
  onClose: () => void;
}

interface SheetContent {
  /** Beside the authors. */
  badge?: ReactNode;
  /** Pairs of the grid of facts. */
  cells: ReactNode;
  /** Below the facts. */
  children?: ReactNode;
  /** The two things that can be done with it. */
  footer: ReactNode;
}

/** A series in full. Read and pending ones share the layout and differ in the facts. */
export function SeriesSheet({
  manga,
  shelf,
  position,
  total,
  onStep,
  onAuthor,
  onClose,
  badge,
  cells,
  children,
  footer,
}: SeriesSheetProps & SheetContent) {
  const { t } = useTranslation();
  const isWide = useMediaQuery('(min-width: 768px)');
  const body = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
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
    // Which of the two scrolls depends on the width.
    body.current?.scrollTo(0, 0);
    info.current?.scrollTo(0, 0);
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
      <span aria-live="polite">
        {t('positionInList', { n: withThousands(t, position + 1), total: withThousands(t, total) })}
      </span>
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
      heading={isWide ? t(shelf) : undefined}
      icon={SHELF_ICONS[shelf]}
      size="max-w-5xl"
      className="ds-modal--detail"
      onClose={onClose}
      headCells={isWide && steps}
    >
      <div ref={body} className="ds-detail" data-lenis-prevent>
        <div ref={info} className="ds-detail__info" data-lenis-prevent>
          <div className="ds-detail__top">
            <h3 className="ds-detail__title">{manga.title}</h3>
            <div>
              <p>
                <Icon name={FACT_ICONS.authors} />
                <span>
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
                </span>
              </p>
              {badge}
            </div>
          </div>
          <dl className="ds-cells ds-cells--2">{cells}</dl>
          {children}
        </div>
        <div className="ds-detail__cover">
          <Cover key={manga.id} manga={manga} src={coverSrc(manga.coverImage)} eager />
        </div>
        {!isWide && steps}
        <div className="ds-foot">{footer}</div>
      </div>
    </Modal>
  );
}

/** In the place of a fact nobody has given yet. */
function FillIn({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" onClick={onClick} className="ds-link ds-link--go">
      {t('complete')}
      <Icon name="arrow-right" size={16} />
    </button>
  );
}

interface FactProps {
  icon: FactName;
  name: string;
  /** Leads to where it can be given, when it is missing. */
  onFill?: () => void;
  children: ReactNode;
}

export const Fact = ({ icon, name, onFill, children }: FactProps) => (
  <div>
    <dt className="ds-lab">
      <Icon name={FACT_ICONS[icon]} size={16} />
      {name}
    </dt>
    <dd>{children || (onFill ? <FillIn onClick={onFill} /> : '—')}</dd>
  </div>
);

export const SheetNotes = ({ icon, title, children }: { icon: FactName; title: string; children: ReactNode }) => (
  <div className="ds-detail__notes">
    <h3 className="ds-lab">
      <Icon name={FACT_ICONS[icon]} size={16} />
      {title}
    </h3>
    <p>{children}</p>
  </div>
);
