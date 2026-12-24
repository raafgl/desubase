import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import { useLayer } from '../../lib/layers';
import { DUR, EASE } from '../../lib/motion';
import { useView } from '../../lib/view';
import { RailMesh } from '../mesh/MeshLayers';

interface RailProps {
  side: 'left' | 'right';
  open: boolean;
  onClose: () => void;
  label: string;
  /** Full-width cells above the two columns. */
  head: ReactNode;
  /** The 72 px column that is always on screen on a desktop. */
  index: ReactNode;
  /** The 320 px column that opening the rail brings in. */
  children: ReactNode;
}

/**
 * A strip of two columns. Opening it grows the rail from the one already on
 * screen and pushes the narrow column out of the viewport. On phones and
 * tablets there is no narrow column and the panel comes from the edge.
 */
export function Rail({ side, open, onClose, label, head, index, children }: RailProps) {
  const view = useView();
  const isDesktop = useIsDesktop();
  useLayer(open, onClose);
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DUR.scene, ease: EASE.page }}
            onClick={onClose}
            className="ds-rail-scrim fixed inset-0 z-40 bg-[var(--deep)]/55 backdrop-blur-md"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
      <aside
        className={`ds-rail ds-rail--${side} ${open ? 'is-open' : ''}`}
        aria-label={label}
        inert={!open && !isDesktop}
      >
        <div className="ds-rail__move">
          <RailMesh view={view} side={side} />
          <div className="ds-rail__in">
            {head}
            <div className="relative flex-1 w-full overflow-hidden">
              {isDesktop && (
                <div inert={open} className="ds-rail__idx w-[72px] flex flex-col items-center py-4">
                  {index}
                </div>
              )}
              <div inert={!open} className="ds-rail__body no-scrollbar" data-lenis-prevent>
                {children}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

interface IndexListProps<T> {
  title: string;
  items: T[];
  keyOf: (item: T) => string | number;
  labelOf: (item: T) => string;
  nameOf: (item: T) => string;
  isActive: (item: T) => boolean;
  onPick: (item: T) => void;
  disabled?: boolean;
  children?: ReactNode;
}

/** The narrow column: a short title and a list of places to jump to. */
export function IndexList<T>({
  title,
  items,
  keyOf,
  labelOf,
  nameOf,
  isActive,
  onPick,
  disabled = false,
  children,
}: IndexListProps<T>) {
  return (
    <nav className="ds-index" aria-label={title} inert={disabled}>
      <h2>{title}</h2>
      <div className="ds-index__list no-scrollbar" data-lenis-prevent>
        {items.map((item) => (
          <button
            key={keyOf(item)}
            type="button"
            onClick={() => onPick(item)}
            aria-label={nameOf(item)}
            aria-current={isActive(item) || undefined}
            title={nameOf(item)}
            className={isActive(item) ? 'is-on' : 'ui-hover'}
          >
            {labelOf(item)}
          </button>
        ))}
      </div>
      {children}
    </nav>
  );
}
