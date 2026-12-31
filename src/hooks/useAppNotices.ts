import { useEffect, useState } from 'react';
import type { BootState } from '../data/boot';
import type { SyncState } from '../data/sync';
import { useTranslation } from '../i18n';
import { daysUntil } from '../lib/days';
import { entry } from '../lib/entry';
import { notify } from '../lib/notices';
import { applyUpdate } from '../lib/update';

/** How long before the key expires there is a notice about it. */
const KEY_WARNING_DAYS = 14;

/** Says what happens on its own: a sync that fails, a key about to expire, a new version, a link shared from another app. */
export function useAppNotices(boot: BootState, sync: SyncState, updateReady: boolean, openSync: () => void) {
  const { t } = useTranslation();

  useEffect(() => {
    if (boot.failed) notify(t('libraryFailed'), 'error');
  }, [boot.failed]);
  useEffect(() => {
    if (updateReady) notify(t('updateReady'), 'info', { label: t('update'), run: applyUpdate, stays: true });
  }, [updateReady]);

  /** What is wrong with the sync. It holds while another round tries again. */
  const [syncProblem, setSyncProblem] = useState<SyncState['problem']>();
  useEffect(() => {
    if (sync.problem) setSyncProblem(sync.problem);
    else if (sync.status !== 'syncing') setSyncProblem(undefined);
  }, [sync.problem, sync.status]);
  useEffect(() => {
    if (!syncProblem) return;
    notify(t(syncProblem === 'full' ? 'problemFull' : 'noticeSyncProblem'), 'error', {
      label: t('check'),
      run: openSync,
    });
  }, [syncProblem]);

  const keyDays = sync.keyExpires ? daysUntil(sync.keyExpires) : Infinity;
  const isKeyEnding = keyDays <= KEY_WARNING_DAYS;
  useEffect(() => {
    // Once it has expired, the failed sync says so too.
    if (!isKeyEnding || syncProblem) return;
    notify(keyDays < 0 ? t('noticeKeyExpired') : t('noticeKeyExpires', { n: keyDays }), 'info', {
      label: t('check'),
      run: openSync,
    });
  }, [isKeyEnding]);
  useEffect(() => {
    if (!boot.done || !entry.shared) return;
    if (entry.shared === 'nothing') notify(t('noticeSharedNothing'), 'error');
    else if (sync.place !== 'github') notify(t('noticeSharedOffline'), 'info', { label: t('check'), run: openSync });
  }, [boot.done]);

  return { needsAttention: !!syncProblem || isKeyEnding };
}
