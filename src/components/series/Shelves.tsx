import { useTranslation, withThousands } from '../../i18n';
import type { Shelf } from '../../types';
import { Icon, SHELF_ICONS } from '../ui/Icon';
import { moveWithArrows } from '../ui/Menu';

interface ShelvesProps {
  shelf: Shelf;
  /** What choosing one is for. */
  label?: string;
  /** Series in each one. The ones that are absent are not offered. */
  counts?: Partial<Record<Shelf, number>>;
  /** Series being read that have new chapters. */
  fresh?: number;
  onPick: (shelf: Shelf) => void;
}

const SHELVES = [
  { id: 'read', name: 'shelfRead' },
  { id: 'reading', name: 'shelfReading' },
  { id: 'pending', name: 'shelfPending' },
] as const;

/** The parts of the database, from edge to edge. The chosen one is filled. */
export function Shelves({ shelf, label, counts, fresh = 0, onPick }: ShelvesProps) {
  const { t } = useTranslation();
  return (
    <div
      role="radiogroup"
      aria-label={label ?? t('shelves')}
      className={`ds-shelves ${counts ? 'ds-shelves--stay' : ''}`}
      onKeyDown={moveWithArrows}
    >
      {SHELVES.filter(({ id }) => !counts || counts[id] !== undefined).map(({ id, name }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={id === shelf}
          tabIndex={id === shelf ? 0 : -1}
          onClick={() => id !== shelf && onPick(id)}
          className="ds-opt ui-hover"
        >
          <Icon name={SHELF_ICONS[name]} size={16} />
          {t(name)} {counts && <b>{withThousands(t, counts[id] ?? 0)}</b>}
          {id === 'reading' && fresh > 0 && (
            <span className="ds-badge" title={t('withNews', { n: fresh })}>
              <span aria-hidden="true">+{fresh}</span>
              <span className="sr-only">{t('withNews', { n: fresh })}</span>
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
