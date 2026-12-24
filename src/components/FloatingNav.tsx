import { AnimatePresence, motion } from 'motion/react';
import { useIsPhone } from '../hooks/useMediaQuery';
import { countSeries, useTranslation } from '../i18n';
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
}

/** The three sections, always within reach. */
export function FloatingNav({ view, onView, count, addFormId, onCancelAdd }: FloatingNavProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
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
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </motion.nav>
      <AnimatePresence>
        {isPhone && view === 'add' && (
          <motion.div
            key="actions"
            initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DUR.scene, ease: EASE.page } }}
            exit={{ opacity: 0, transition: { duration: DUR.fast } }}
            className="ds-navact backdrop-blur-md"
          >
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
