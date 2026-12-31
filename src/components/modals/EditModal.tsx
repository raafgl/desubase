import { AnimatePresence } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from '../../i18n';
import { type FieldName, type FormValues, sameForm } from '../../lib/mangaForm';
import type { Manga } from '../../types';
import { MangaForm } from '../form/MangaForm';
import { fieldId, useMangaForm } from '../form/useMangaForm';
import { Icon } from '../ui/Icon';
import { ConfirmModal, Modal } from '../ui/Modal';

const FORM_ID = 'edit-series-form';

interface EditModalProps {
  id: string;
  initial: FormValues;
  /** The one to begin with. */
  field?: FieldName;
  /** Series it could be a repetition of. */
  mangas: Manga[];
  /** Resolves to false when it could not be saved. */
  onSave: (values: FormValues) => Promise<boolean>;
  onSaved: (values: FormValues) => void;
  onClose: () => void;
}

export function EditModal({ id, initial, field, mangas, onSave, onSaved, onClose }: EditModalProps) {
  const { t } = useTranslation();
  const form = useMangaForm(() => initial);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (field) document.getElementById(fieldId(field))?.focus();
  }, [field]);

  const save = async () => {
    if (saving) return;
    const values = form.submit();
    if (!values) return;
    setSaving(true);
    if (await onSave(values)) onSaved(values);
    else setSaving(false);
  };
  const cancel = () => (sameForm(form.values, initial) ? onClose() : setAsking(true));

  return (
    <>
      <Modal
        title={t('editSeries')}
        icon="pen"
        size="max-w-5xl"
        closable={false}
        onClose={cancel}
        footer={
          <>
            <button type="button" onClick={cancel} className="ui-hover">
              <Icon name="close" />
              {t('cancel')}
            </button>
            <button type="submit" form={FORM_ID} disabled={saving} className="is-main">
              <Icon name="check" />
              {t(saving ? 'saving' : 'save')}
            </button>
          </>
        }
      >
        <div className="ds-body" data-lenis-prevent>
          <MangaForm id={FORM_ID} form={form} onSubmit={save} mangas={mangas} editingId={id} />
        </div>
      </Modal>
      <AnimatePresence>
        {asking && (
          <ConfirmModal
            key="discard"
            title={t('discardTitle')}
            cancelLabel={t('keepEditing')}
            cancelIcon="pen"
            confirmIcon="trash"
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
