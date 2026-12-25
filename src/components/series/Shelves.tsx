import { useTranslation } from '../../i18n';
import type { Shelf } from '../../types';
import { moveWithArrows } from '../ui/Menu';

interface ShelvesProps {
  shelf: Shelf;
  /** What choosing one is for. */
  label?: string;
  /** Series in each one. The ones that are absent are not offered. */
  counts?: Partial<Record<Shelf, number>>;
  onPick: (shelf: Shelf) => void;
}

const SHELVES = [
  { id: 'read', name: 'shelfRead' },
  { id: 'reading', name: 'shelfReading' },
  { id: 'pending', name: 'shelfPending' },
] as const;

/** The parts of the database, from edge to edge. The chosen one is filled. */
export function Shelves({ shelf, label, counts, onPick }: ShelvesProps) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={label ?? t('shelves')} className="ds-shelves" onKeyDown={moveWithArrows}>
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
          {t(name)} {counts && <b>{counts[id]}</b>}
        </button>
      ))}
    </div>
  );
}
