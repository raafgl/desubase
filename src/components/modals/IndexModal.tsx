import { useTranslation } from '../../i18n';
import type { Segment } from '../../types';
import { GroupHead } from '../ui/Menu';
import { Modal } from '../ui/Modal';

interface IndexModalProps {
  /** What the series are grouped by. */
  title: string;
  segments: Segment[];
  onSegment: (segment: Segment) => void;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  onClose: () => void;
}

/** On phones and tablets, what the narrow columns of the rails are for: jumping to a group or a page. */
export function IndexModal({ title, segments, onSegment, page, pages, onPage, onClose }: IndexModalProps) {
  const { t } = useTranslation();
  const hasGroups = segments.length > 1;
  const isShort = segments.every(({ label }) => label.length < 6);
  return (
    <Modal title={t('goTo')} icon="index" onClose={onClose}>
      <div className="ds-body" data-lenis-prevent>
        {hasGroups && (
          <section className="ds-jump">
            <GroupHead n={1}>{title}</GroupHead>
            <div className={isShort ? '' : 'is-wide'}>
              {segments.map((segment) => (
                <button key={segment.key} type="button" onClick={() => onSegment(segment)} className="ui-hover">
                  <b>{isShort ? segment.shortLabel : segment.label}</b>
                  <small aria-hidden="true">{segment.count}</small>
                </button>
              ))}
            </div>
          </section>
        )}
        {pages > 1 && (
          <section className="ds-jump">
            <GroupHead n={hasGroups ? 2 : 1}>{t('pagesInFull')}</GroupHead>
            <div>
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onPage(n)}
                  aria-label={t('page', { n })}
                  aria-current={n === page ? 'page' : undefined}
                  className={n === page ? 'is-on' : 'ui-hover'}
                >
                  <b>{String(n).padStart(2, '0')}</b>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}
