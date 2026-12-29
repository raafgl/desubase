import { useState } from 'react';
import { countSeries, countVolumes, useTranslation } from '../../i18n';
import type { Manga } from '../../types';
import { ConfirmModal } from '../ui/Modal';

interface DeleteModalProps {
  manga: Manga;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function DeleteModal({ manga, onConfirm, onCancel }: DeleteModalProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [before, after] = t('deleteQuestion').split('{title}');
  return (
    <ConfirmModal
      title={t('deleteSeries')}
      confirmLabel={t(busy ? 'deleting' : 'delete')}
      confirmIcon="trash"
      busy={busy}
      onCancel={onCancel}
      onConfirm={() => {
        setBusy(true);
        void onConfirm().finally(() => setBusy(false));
      }}
    >
      <p className="ds-p">
        {before}
        <strong>{manga.title}</strong>
        {after}
      </p>
      <div className="ds-kv">
        <span>{manga.authors}</span>
        <b>{countVolumes(t, manga.volumes)}</b>
      </div>
    </ConfirmModal>
  );
}

interface DeleteAllModalProps {
  count: number;
  /** Whether the deletion will reach other devices. */
  synced: boolean;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function DeleteAllModal({ count, synced, onConfirm, onCancel }: DeleteAllModalProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  return (
    <ConfirmModal
      title={t('deleteRead')}
      confirmLabel={t(busy ? 'deleting' : 'deleteRead')}
      confirmIcon="trash"
      busy={busy}
      onCancel={onCancel}
      onConfirm={() => {
        setBusy(true);
        void onConfirm().finally(() => setBusy(false));
      }}
    >
      <p className="ds-p">
        {t('deleteAllQuestion')} {synced && t('deleteAllSynced')}
      </p>
      <div className="ds-kv">
        <span>{t('shelfRead')}</span>
        <b>{countSeries(t, count)}</b>
      </div>
    </ConfirmModal>
  );
}
