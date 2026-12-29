import { useState } from 'react';
import type { SnapshotReason } from '../../data/db';
import { restoreSnapshot } from '../../data/restore';
import { takeSnapshot, useSnapshots } from '../../data/snapshots';
import { type StringKey, useTranslation } from '../../i18n';
import { notify } from '../../lib/notices';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Row } from '../ui/Row';

const REASONS: Record<SnapshotReason, StringKey> = {
  manual: 'reasonManual',
  daily: 'reasonDaily',
  import: 'reasonImport',
  restore: 'reasonRestore',
  delete: 'reasonDelete',
  maintenance: 'reasonMaintenance',
  sync: 'reasonSync',
};

export function BackupsModal({ onClose }: { onClose: () => void }) {
  const { t, language } = useTranslation();
  const snapshots = useSnapshots();
  const [busy, setBusy] = useState<'saving' | 'restoring' | null>(null);
  const [asking, setAsking] = useState<string | null>(null);

  const save = async () => {
    setBusy('saving');
    try {
      await takeSnapshot('manual');
      notify(t('noticeBackup'));
    } catch (error) {
      console.error('[desubase] Backup failed', error);
      notify(t('noticeBackupError'), 'error');
    }
    setBusy(null);
  };

  const restore = async (fileName: string) => {
    setBusy('restoring');
    try {
      await restoreSnapshot(fileName);
      notify(t('noticeRestored'));
      onClose();
    } catch (error) {
      console.error('[desubase] Restore failed', error);
      notify(t('noticeRestoreError'), 'error');
      setBusy(null);
    }
  };

  return (
    <Modal title={t('backups')} icon="database" onClose={() => busy !== 'restoring' && onClose()}>
      <div className="ds-body" data-lenis-prevent>
        <p className="ds-p">{t('backupsIntro')}</p>
        <Row
          icon="circle-plus"
          title={t(busy === 'saving' ? 'savingBackup' : 'newBackup')}
          busy={busy === 'saving'}
          disabled={busy !== null}
          onClick={() => void save()}
        />
        {!snapshots.length && <p className="ds-p ds-p--empty">{t('noBackups')}</p>}
        {snapshots.map((snapshot) =>
          asking === snapshot.fileName ? (
            <div key={snapshot.fileName} className="ds-ask" role="group" aria-label={t('restore')}>
              <p>{t(snapshot.complete ? 'restoreQuestion' : 'restoreOnlyRead')}</p>
              <div className="ds-foot">
                <button type="button" onClick={() => setAsking(null)} disabled={busy !== null} className="ui-hover">
                  <Icon name="close" />
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={() => void restore(snapshot.fileName)}
                  disabled={busy !== null}
                  className="is-main"
                >
                  <Icon name={busy ? 'loader' : 'restore'} className={busy ? 'animate-spin' : ''} />
                  {t('restore')}
                </button>
              </div>
            </div>
          ) : (
            <Row
              key={snapshot.fileName}
              icon="restore"
              title={new Date(snapshot.createdAt).toLocaleString(language, { dateStyle: 'long', timeStyle: 'short' })}
              text={`${t(REASONS[snapshot.reason ?? 'manual'])} · ${t(snapshot.complete ? 'backupComplete' : 'backupOnlyRead', { n: snapshot.itemCount })}`}
              end={t('restore')}
              disabled={busy !== null}
              onClick={() => setAsking(snapshot.fileName)}
            />
          )
        )}
      </div>
    </Modal>
  );
}
