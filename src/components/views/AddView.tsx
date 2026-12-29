import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { clearDraft, hasDraft, keepDraft, readDraft } from '../../data/draft';
import { forgetLookup, useLookup } from '../../data/lookup';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useTranslation } from '../../i18n';
import { asWritten } from '../../lib/authors';
import { entry } from '../../lib/entry';
import { emptyForm, fillForm, type FormValues, isBlank } from '../../lib/mangaForm';
import { viewMotion } from '../../lib/motion';
import type { Manga, Shelf } from '../../types';
import { LinkField } from '../form/LinkField';
import { MangaForm } from '../form/MangaForm';
import { useMangaForm } from '../form/useMangaForm';
import { Shelves } from '../series/Shelves';
import { Icon } from '../ui/Icon';
import { ConfirmModal } from '../ui/Modal';
import { SectionBand } from '../ui/SectionBand';

/** Where a link shared from another app usually goes. */
const sharedShelf = () => (typeof entry.shared === 'object' ? entry.shared.shelf : undefined);

export const ADD_FORM_ID = 'add-series-form';

interface AddViewProps {
  mangas: Manga[];
  /** The shelf it goes to unless another one is chosen. */
  shelf: Shelf;
  /** Whether series that have not been read can be kept on this device. */
  canChoose: boolean;
  /** Whether links can be looked up on this device. */
  canLookUp: boolean;
  /** Resolves to false when it could not be saved. */
  onSave: (values: FormValues) => Promise<boolean>;
  onLeave: () => void;
  /** Lets the floating bar cancel from outside. */
  cancelRef: { current: () => void };
}

export function AddView({ mangas, shelf, canChoose, canLookUp, onSave, onLeave, cancelRef }: AddViewProps) {
  const { t } = useTranslation();
  const form = useMangaForm(() => (hasDraft() ? readDraft() : { ...emptyForm(), shelf: sharedShelf() ?? shelf }));
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const isWide = useMediaQuery('(min-width: 1280px)');

  const lookup = useLookup();
  const { reset } = form;

  useEffect(() => keepDraft(form.values), [form.values]);
  useEffect(() => {
    if (lookup.status !== 'found') return;
    const authors = asWritten(
      lookup.series.authors,
      mangas.map((manga) => manga.authors)
    );
    reset((values) => fillForm(values, { ...lookup.series, authors }, lookup.coverImage, lookup.reading));
    forgetLookup();
  }, [lookup, reset, mangas]);

  const save = async () => {
    if (saving) return;
    const values = form.submit();
    if (!values) return;
    setSaving(true);
    if (await onSave(values)) {
      clearDraft();
      forgetLookup();
      onLeave();
    } else {
      setSaving(false);
    }
  };
  const discard = () => {
    form.reset(emptyForm());
    clearDraft();
    forgetLookup();
    onLeave();
  };
  const cancel = () => (isBlank(form.values) ? onLeave() : setAsking(true));
  cancelRef.current = cancel;
  const link = canLookUp && !form.values.pendingId && <LinkField shelf={form.values.shelf} />;

  return (
    <motion.div {...viewMotion} className="ds-view ds-view--add">
      {/* One that is being moved to the collection already has where to go. */}
      {canChoose && !form.values.pendingId && (
        <Shelves shelf={form.values.shelf} onPick={(next) => form.set('shelf', next)} label={t('addTo')} />
      )}
      <SectionBand
        label="01"
        spokenLabel={t('addSeries')}
        caption={t('newSeries')}
        slot={isWide && link}
        actions={
          <div className="ds-band__acts">
            <button type="button" onClick={cancel} className="ds-quiet ui-hover">
              <Icon name="close" size={16} />
              {t('cancel')}
            </button>
            <button type="submit" form={ADD_FORM_ID} disabled={saving} className="ds-main ui-hover">
              <Icon name="check" size={16} />
              {t(saving ? 'saving' : 'save')}
            </button>
          </div>
        }
      />
      <MangaForm id={ADD_FORM_ID} form={form} onSubmit={save} mangas={mangas}>
        {!isWide && link}
      </MangaForm>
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
            onConfirm={discard}
          >
            <p className="ds-p">{t('discardDraft')}</p>
          </ConfirmModal>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
