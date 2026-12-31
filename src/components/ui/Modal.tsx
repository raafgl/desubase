import { motion, useIsPresent } from 'motion/react';
import { type ReactNode, type RefObject, useEffect, useId, useRef } from 'react';
import { useTranslation } from '../../i18n';
import { useLayer } from '../../lib/layers';
import { backdropMotion, panelMotion } from '../../lib/motion';
import { useView } from '../../lib/view';
import { MESH_PALETTES } from '../mesh/meshTheme';
import { ModalMesh } from '../mesh/MeshLayers';
import { Icon, type IconName } from './Icon';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]';

/** Keeps the keyboard inside the dialog and gives the focus back when it closes. */
function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const dialog = ref.current;
    if (!active || !dialog) return;
    const previous = document.activeElement as HTMLElement | null;
    if (!dialog.contains(previous)) dialog.focus({ preventScroll: true });

    const cycle = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (item) => item.tabIndex >= 0 && item.getClientRects().length
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && (current === first || current === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener('keydown', cycle);
    return () => {
      dialog.removeEventListener('keydown', cycle);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [ref, active]);
}

export interface ModalProps {
  title: string;
  /** What the header shows when the title is already in the body. */
  heading?: string;
  icon?: IconName;
  size?: string;
  className?: string;
  /** Information modals close with ×. Decisions are answered with the two cells of the footer. */
  closable?: boolean;
  /** Extra cells of the header, before ×. */
  headCells?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

/** Shell of every modal. Mount it inside an AnimatePresence. */
export function Modal({
  title,
  heading,
  icon,
  size = 'max-w-xl',
  className = '',
  closable = true,
  headCells,
  footer,
  onClose,
  children,
}: ModalProps) {
  const { t } = useTranslation();
  const view = useView();
  const isPresent = useIsPresent();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useLayer(isPresent, onClose);
  useFocusTrap(panel, isPresent);

  return (
    <motion.div
      {...backdropMotion}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-10 overflow-y-auto bg-[var(--deep)]/55 backdrop-blur-md"
      onClick={(event) => event.target === event.currentTarget && onClose()}
      data-lenis-prevent
    >
      <motion.div
        ref={panel}
        {...panelMotion}
        role="dialog"
        aria-modal="true"
        aria-labelledby={heading ? undefined : titleId}
        aria-label={heading && title}
        tabIndex={-1}
        className={`ds-modal ${className} w-full ${size} bg-transparent border border-[#fffcef] overflow-hidden flex flex-col my-auto relative text-[#fffcef]`}
      >
        <div
          className={`absolute inset-0 pointer-events-none overflow-hidden select-none z-0 ${MESH_PALETTES[view].modalBg}`}
          aria-hidden="true"
        >
          <ModalMesh view={view} />
        </div>
        <div className="ds-band ds-band--head ds-head">
          {icon && <Icon name={icon} />}
          <h2 id={titleId}>{heading ?? title}</h2>
          {headCells}
          {closable && (
            <button type="button" onClick={onClose} className="ds-x ui-hover" aria-label={t('close')}>
              <Icon name="close" />
            </button>
          )}
        </div>
        {children}
        {footer && <div className="ds-foot">{footer}</div>}
      </motion.div>
    </motion.div>
  );
}

interface ConfirmModalProps {
  title: string;
  confirmLabel: string;
  confirmIcon?: IconName;
  cancelLabel?: string;
  cancelIcon?: IconName;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  children: ReactNode;
}

/** A question with two answers. */
export function ConfirmModal({
  title,
  confirmLabel,
  confirmIcon = 'check',
  cancelLabel,
  cancelIcon = 'close',
  busy = false,
  onCancel,
  onConfirm,
  children,
}: ConfirmModalProps) {
  const { t } = useTranslation();
  return (
    <Modal
      title={title}
      icon="warning"
      size="max-w-md"
      closable={false}
      onClose={() => !busy && onCancel()}
      footer={
        <>
          <button type="button" disabled={busy} onClick={onCancel} className="ui-hover">
            <Icon name={cancelIcon} />
            {cancelLabel ?? t('cancel')}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className="is-main">
            <Icon name={busy ? 'loader' : confirmIcon} className={busy ? 'animate-spin' : ''} />
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="ds-body">{children}</div>
    </Modal>
  );
}
