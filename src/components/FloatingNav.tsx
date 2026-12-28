import { AnimatePresence, motion } from 'motion/react';
import { useIsDesktop, useIsPhone } from '../hooks/useMediaQuery';
import { countSeries, useTranslation, withThousands } from '../i18n';
import { DUR, EASE, reducedMotion } from '../lib/motion';
import type { MainView } from '../types';
import { SECTION_ICONS } from './ui/Brand';
import { Icon } from './ui/Icon';

const SECTIONS: MainView[] = ['add', 'database', 'search'];

const entrance = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: DUR.scene, ease: EASE.reveal, delay: 0.3 } },
};

interface FloatingNavProps {
  view: MainView;
  onView: (view: MainView) => void;
  count: number;
  /** Form of "Add", which on a phone is saved from here. */
  addFormId: string;
  onCancelAdd: () => void;
  /** Opens the index of the shelf, which on a desktop is in the rails. Absent when there is nowhere to jump. */
  onIndex?: () => void;
}

/** The three sections, always within reach. */
export function FloatingNav({ view, onView, count, addFormId, onCancelAdd, onIndex }: FloatingNavProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const isDesktop = useIsDesktop();
  const actionsMotion = {
    initial: { opacity: 0, y: reducedMotion ? 0 : 12 },
    animate: { opacity: 1, y: 0, transition: { duration: DUR.scene, ease: EASE.page } },
    exit: { opacity: 0, transition: { duration: DUR.fast } },
  };
  return (
    <div className="ds-dock">
      <motion.nav aria-label={t('sections')} {...entrance} className="ds-nav backdrop-blur-md">
        {SECTIONS.map((section) => {
          const isActive = section === view;
          const SectionIcon = SECTION_ICONS[section];
          return (
            <button
              key={section}
              type="button"
              onClick={() => onView(section)}
              aria-current={isActive ? 'page' : undefined}
              className={isActive ? '' : 'ui-hover'}
            >
              {isActive && (
                <motion.span
                  layoutId="nav-active"
                  aria-hidden="true"
                  className="ds-nav__on"
                  transition={{ duration: DUR.scene, ease: EASE.page }}
                />
              )}
              <SectionIcon size={isPhone ? 22 : 14} aria-hidden="true" />
              <span className="ds-nav__l">{t(section)}</span>
              {section === 'database' && (
                <span className="ds-nav__n" title={countSeries(t, count)}>
                  {withThousands(t, count)}
                </span>
              )}
            </button>
          );
        })}
      </motion.nav>
      <AnimatePresence mode="popLayout">
        {!isDesktop && view === 'database' && onIndex && (
          <motion.div key="index" {...actionsMotion} className="ds-navact ds-navact--index backdrop-blur-md">
            <button type="button" onClick={onIndex} aria-label={t('goTo')} title={t('goTo')} className="ui-hover">
              <Icon name="index" />
            </button>
          </motion.div>
        )}
        {isPhone && view === 'add' && (
          <motion.div key="actions" {...actionsMotion} className="ds-navact backdrop-blur-md">
            <button type="button" onClick={onCancelAdd} aria-label={t('cancel')} className="ui-hover">
              <Icon name="close" />
            </button>
            <button type="submit" form={addFormId} aria-label={t('save')} className="is-main">
              <Icon name="check" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
