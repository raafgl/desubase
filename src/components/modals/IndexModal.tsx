import type { ReactNode } from 'react';
import { useTranslation } from '../../i18n';
import type { Segment } from '../../types';
import { Icon, type IconName } from '../ui/Icon';
import { Modal } from '../ui/Modal';

interface IndexModalProps {
  /** What the series are grouped by. */
  title: string;
  icon: IconName;
  segments: Segment[];
  onSegment: (segment: Segment) => void;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  onClose: () => void;
}

interface PickProps {
  icon: IconName;
  label: string;
  value: string | number;
  onPick: (value: string) => void;
  children: ReactNode;
}

const Pick = ({ icon, label, value, onPick, children }: PickProps) => (
  <label className="ds-pick">
    <span className="ds-lab">
      <Icon name={icon} size={16} />
      {label}
    </span>
    <select value={value} onChange={(event) => onPick(event.target.value)}>
      {children}
    </select>
    <Icon name="chevron-down" />
  </label>
);

/** On phones and tablets, what the narrow columns of the rails are for: jumping to a group or a page. */
export function IndexModal({ title, icon, segments, onSegment, page, pages, onPage, onClose }: IndexModalProps) {
  const { t } = useTranslation();
  const pick = (key: string) => {
    const segment = segments.find((one) => one.key === key);
    if (segment) onSegment(segment);
  };
  return (
    <Modal title={t('goTo')} icon="index" size="max-w-md" onClose={onClose}>
      <div className="ds-body ds-picks">
        {segments.length > 1 && (
          // Nothing is chosen at first, so that any of them can be, the one on screen too.
          <Pick icon={icon} label={title} value="" onPick={pick}>
            <option value="" disabled>
              {t('chooseScore')}
            </option>
            {segments.map(({ key, label, count }) => (
              <option key={key} value={key}>
                {label} ({count})
              </option>
            ))}
          </Pick>
        )}
        {pages > 1 && (
          <Pick icon="file" label={t('pageLabel')} value={page} onPick={(n) => onPage(Number(n))}>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {t('positionInList', { n, total: pages })}
              </option>
            ))}
          </Pick>
        )}
      </div>
    </Modal>
  );
}
