import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import { DUR, EASE } from '../../lib/motion';

const lineMotion = {
  initial: { scaleX: 0, originX: 0 },
  animate: { scaleX: 1, originX: 0, transition: { duration: DUR.scene, ease: EASE.page } },
};

const riseMotion = (delay: number) => ({
  initial: { y: '105%' },
  animate: { y: '0%', transition: { duration: DUR.scene, ease: EASE.reveal, delay } },
});

const actionsMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: DUR.scene, ease: EASE.reveal, delay: 0.25 } },
};

/** Figures, ranges and single letters are drawn as giant figures; anything else as a word. */
const FIGURE = /^([0-9#+\-]{1,5}|[A-Z])$/;

interface SectionBandProps {
  label: string;
  caption?: string;
  count?: string;
  /** Read instead of the figure when it is only a number, such as "01". */
  spokenLabel?: string;
  actions?: ReactNode;
  /** A cell between the caption and the actions. */
  slot?: ReactNode;
  topLine?: boolean;
}

export function SectionBand({ label, caption, count, spokenLabel, slot, actions, topLine = false }: SectionBandProps) {
  const text = /^\d$/.test(label) ? label.padStart(2, '0') : label;
  const isFigure = FIGURE.test(text);
  return (
    <div
      className={`section-band ${isFigure && text.length > 3 ? 'section-band--long' : ''}`}
      style={{ '--chars': text.length } as CSSProperties}
    >
      {topLine && (
        <motion.span aria-hidden="true" className="section-band__line section-band__line--top" {...lineMotion} />
      )}
      <motion.span aria-hidden="true" className="section-band__line section-band__line--bottom" {...lineMotion} />
      <div className={isFigure ? 'section-band__clip' : 'section-band__text'}>
        <h2 className={isFigure ? 'section-band__giant' : 'section-band__word'} title={isFigure ? undefined : text}>
          {spokenLabel && <span className="sr-only">{spokenLabel}</span>}
          <motion.span
            className="inline-block will-change-transform"
            aria-hidden={spokenLabel ? true : undefined}
            {...riseMotion(0.05)}
          >
            {text}
          </motion.span>
        </h2>
      </div>
      {(caption || count) && (
        <div className="section-band__meta">
          {[caption && `.${caption}`, count].filter(Boolean).map((line, i) => (
            <span key={i} className="block overflow-hidden">
              <motion.span className="block" {...riseMotion(0.16 + i * 0.06)}>
                {line}
              </motion.span>
            </span>
          ))}
        </div>
      )}
      {slot && <div className="section-band__slot">{slot}</div>}
      {actions && (
        <motion.div className="section-band__actions" {...actionsMotion}>
          {actions}
        </motion.div>
      )}
    </div>
  );
}
