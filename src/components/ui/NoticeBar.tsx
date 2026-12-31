import { AnimatePresence, motion } from 'motion/react';
import { useLayoutEffect, useState } from 'react';
import { useTranslation } from '../../i18n';
import { useAnyLayerOpen } from '../../lib/layers';
import { DUR, EASE, reducedMotion } from '../../lib/motion';
import { dismissNotice, useNotice } from '../../lib/notices';
import type { NoticeType } from '../../types';
import { Icon, type IconName } from './Icon';

const ICONS: Record<NoticeType, IconName> = { success: 'success', error: 'alert', info: 'info' };

/**
 * On phones and tablets notices go near the top. Over a modal, right below its
 * header, so that they never cover × nor the buttons of the footer.
 */
function useTop(noticeId: number | undefined) {
  const layerOpen = useAnyLayerOpen();
  const [top, setTop] = useState<number>();
  useLayoutEffect(() => {
    if (noticeId === undefined) return;
    const heads = document.querySelectorAll('[role="dialog"] .ds-head');
    const head = heads[heads.length - 1];
    const isWide = window.matchMedia('(min-width: 1024px)').matches;
    setTop(layerOpen && head && !isWide ? Math.max(0, head.getBoundingClientRect().bottom) + 8 : undefined);
  }, [noticeId, layerOpen]);
  return top;
}

export function NoticeBar() {
  const { t } = useTranslation();
  const notice = useNotice();
  const top = useTop(notice?.id);
  return (
    <div
      className="ds-toast fixed z-[100] pointer-events-none"
      style={{ top }}
      role={notice?.type === 'error' ? 'alert' : 'status'}
    >
      <AnimatePresence mode="wait">
        {notice && (
          <motion.div
            key={notice.id}
            initial={{ opacity: 0, y: reducedMotion ? 0 : 16 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DUR.scene, ease: EASE.reveal } }}
            exit={{ opacity: 0, transition: { duration: DUR.fast, ease: EASE.page } }}
            className="ds-notice pointer-events-auto"
          >
            <Icon name={ICONS[notice.type]} />
            <p>{notice.message}</p>
            {notice.action && (
              <button
                type="button"
                onClick={() => {
                  dismissNotice();
                  notice.action?.run();
                }}
                className="ds-notice__do ui-hover"
              >
                <Icon name={notice.action.icon ?? 'arrow-right'} size={16} />
                {notice.action.label}
              </button>
            )}
            <button type="button" onClick={dismissNotice} className="ui-hover" aria-label={t('dismiss')}>
              <Icon name="close" size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
