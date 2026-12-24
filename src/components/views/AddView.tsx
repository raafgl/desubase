import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { MangaInput } from '../../data/collection';
import { clearDraft, keepDraft, readDraft } from '../../data/draft';
import { useTranslation } from '../../i18n';
import { emptyForm, sameForm } from '../../lib/mangaForm';
import { viewMotion } from '../../lib/motion';
import type { Manga } from '../../types';
import { MangaForm } from '../form/MangaForm';
import { useMangaForm } from '../form/useMangaForm';
import { ConfirmModal } from '../ui/Modal';
import { SectionBand } from '../ui/SectionBand';

export const ADD_FORM_ID = 'add-series-form';

interface AddViewProps {
  mangas: Manga[];
  /** Resolves to false when it could not be saved. `pendingId` is the pending series it comes from, if any. */
  onSave: (input: MangaInput, pendingId: string) => Promise<boolean>;
  onLeave: () => void;
  /** Lets the floating bar cancel from outside. */
  cancelRef: { current: () => void };
}

export function AddView({ mangas, onSave, onLeave, cancelRef }: AddViewProps) {
  const { t } = useTranslation();
  const form = useMangaForm(readDraft);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);

  useEffect(() => keepDraft(form.values), [form.values]);

  const save = async () => {
    if (saving) return;
    const input = form.submit();
    if (!input) return;
    setSaving(true);
    if (await onSave(input, form.values.pendingId)) {
      clearDraft();
      onLeave();
    } else {
      setSaving(false);
    }
  };
  const discard = () => {
    form.reset(emptyForm());
    clearDraft();
    onLeave();
  };
  const cancel = () => (sameForm(form.values, emptyForm()) ? onLeave() : setAsking(true));
  cancelRef.current = cancel;

  return (
    <motion.div {...viewMotion} className="ds-view ds-view--add">
      <SectionBand
        label="01"
        spokenLabel={t('addSeries')}
        caption={t('newSeries')}
        actions={
          <div className="ds-band__acts">
            <button type="button" onClick={cancel} className="ds-quiet ui-hover">
              {t('cancel')}
            </button>
            <button type="submit" form={ADD_FORM_ID} disabled={saving} className="ds-main ui-hover">
              {t(saving ? 'saving' : 'save')}
            </button>
          </div>
        }
      />
      <MangaForm id={ADD_FORM_ID} form={form} onSubmit={save} mangas={mangas} />
      <AnimatePresence>
        {asking && (
          <ConfirmModal
            key="discard"
            title={t('discardTitle')}
            cancelLabel={t('keepEditing')}
            confirmLabel={t('discard')}
            onCancel={() => setAsking(false)}
            onConfirm={discard}
          >
            <p className="ds-p">{t('discardDraft')}</p>
          </ConfirmModal>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
