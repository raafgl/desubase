import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import type { MangaInput } from '../../data/collection';
import { useTranslation } from '../../i18n';
import { formOf, sameForm } from '../../lib/mangaForm';
import type { Manga } from '../../types';
import { MangaForm } from '../form/MangaForm';
import { useMangaForm } from '../form/useMangaForm';
import { ConfirmModal, Modal } from '../ui/Modal';

const FORM_ID = 'edit-series-form';

interface EditModalProps {
  manga: Manga;
  mangas: Manga[];
  /** Resolves to false when it could not be saved. */
  onSave: (input: MangaInput) => Promise<boolean>;
  onClose: () => void;
}

export function EditModal({ manga, mangas, onSave, onClose }: EditModalProps) {
  const { t } = useTranslation();
  const [initial] = useState(() => formOf(manga));
  const form = useMangaForm(() => initial);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);

  const save = async () => {
    if (saving) return;
    const input = form.submit();
    if (!input) return;
    setSaving(true);
    if (await onSave({ ...input, id: manga.id })) onClose();
    else setSaving(false);
  };
  const cancel = () => (sameForm(form.values, initial) ? onClose() : setAsking(true));

  return (
    <>
      <Modal
        title={t('editSeries')}
        size="max-w-5xl"
        closable={false}
        onClose={cancel}
        footer={
          <>
            <button type="button" onClick={cancel} className="ui-hover">
              {t('cancel')}
            </button>
            <button type="submit" form={FORM_ID} disabled={saving} className="is-main">
              {t(saving ? 'saving' : 'save')}
            </button>
          </>
        }
      >
        <div className="ds-body" data-lenis-prevent>
          <MangaForm id={FORM_ID} form={form} onSubmit={save} mangas={mangas} editingId={manga.id} />
        </div>
      </Modal>
      <AnimatePresence>
        {asking && (
          <ConfirmModal
            key="discard"
            title={t('discardTitle')}
            cancelLabel={t('keepEditing')}
            confirmLabel={t('discard')}
            onCancel={() => setAsking(false)}
            onConfirm={onClose}
          >
            <p className="ds-p">{t('discardEdit')}</p>
          </ConfirmModal>
        )}
      </AnimatePresence>
    </>
  );
}
