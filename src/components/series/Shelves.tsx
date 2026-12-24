import { useTranslation } from '../../i18n';
import type { Shelf } from '../../types';
import { moveWithArrows } from '../ui/Menu';

interface ShelvesProps {
  shelf: Shelf;
  counts: Record<Shelf, number>;
  onPick: (shelf: Shelf) => void;
}

const SHELVES = [
  { id: 'read', name: 'shelfRead' },
  { id: 'pending', name: 'shelfPending' },
] as const;

/** The two halves of the database, from edge to edge. The one on screen is filled. */
export function Shelves({ shelf, counts, onPick }: ShelvesProps) {
  const { t } = useTranslation();
  return (
    <div role="radiogroup" aria-label={t('shelves')} className="ds-shelves" onKeyDown={moveWithArrows}>
      {SHELVES.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={id === shelf}
          tabIndex={id === shelf ? 0 : -1}
          onClick={() => id !== shelf && onPick(id)}
          className="ds-opt ui-hover"
        >
          {t(name)} <b>{counts[id]}</b>
        </button>
      ))}
    </div>
  );
}
