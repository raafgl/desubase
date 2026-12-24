import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { viewMotion } from '../../lib/motion';
import type { MainView } from '../../types';
import { SECTION_ICONS } from './Brand';

interface EmptyStateProps {
  /** Its section symbol, drawn large, says where you are. */
  symbol: MainView;
  title: string;
  text?: ReactNode;
  busy?: boolean;
  children?: ReactNode;
}

/** Shown in place of the series: empty collection, no results, loading or an error. */
export function EmptyState({ symbol, title, text, busy = false, children }: EmptyStateProps) {
  const Symbol = SECTION_ICONS[symbol];
  return (
    <motion.div {...viewMotion} className={`ds-empty ${busy ? 'is-busy' : ''}`} role={busy ? 'status' : undefined}>
      <Symbol size={112} aria-hidden="true" />
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {children && <div className="ds-empty__actions">{children}</div>}
    </motion.div>
  );
}
