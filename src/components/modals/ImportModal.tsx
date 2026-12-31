import { type DragEvent, useRef, useState } from 'react';
import { applyImport, ImportError, type ImportErrorCode, type ImportPlan, planImport } from '../../data/files';
import { countSeries, type StringKey, useTranslation } from '../../i18n';
import { notify } from '../../lib/notices';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Row } from '../ui/Row';

const ERRORS: Record<ImportErrorCode, StringKey> = {
  empty: 'errorEmptyFile',
  notSeries: 'errorNotSeries',
  unreadable: 'errorUnreadable',
};

/** First shows what a file has; nothing changes until it is confirmed. */
export function ImportModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'reading' | 'importing' | null>(null);
  const [error, setError] = useState<StringKey | null>(null);
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [mode, setMode] = useState<'add' | 'replace'>('add');

  const read = async (file: File | undefined) => {
    if (!file || busy) return;
    setBusy('reading');
    setError(null);
    setPlan(null);
    setMode('add');
    try {
      setPlan(await planImport(file));
    } catch (problem) {
      setError(ERRORS[problem instanceof ImportError ? problem.code : 'unreadable']);
    } finally {
      setBusy(null);
    }
  };

  const run = async () => {
    if (!plan || busy) return;
    setBusy('importing');
    try {
      const n = await applyImport(plan, mode);
      notify(t(plan.shelves ? 'noticeCopyImported' : 'noticeImported', { n }));
      onClose();
    } catch (problem) {
      console.error('[desubase] Import failed', problem);
      setBusy(null);
      notify(t('noticeImportError'), 'error');
    }
  };

  const nothingNew = mode === 'add' && !plan?.added.length && !plan?.undecided;

  return (
    <Modal
      title={t('importTitle')}
      icon="upload"
      onClose={() => busy !== 'importing' && onClose()}
      footer={
        plan && (
          <>
            <button type="button" onClick={() => input.current?.click()} disabled={busy !== null} className="ui-hover">
              <Icon name="files" />
              {t('otherFile')}
            </button>
            <button type="button" onClick={run} disabled={busy !== null || nothingNew} className="is-main">
              <Icon
                name={busy === 'importing' ? 'loader' : 'upload'}
                className={busy === 'importing' ? 'animate-spin' : ''}
              />
              {t(busy === 'importing' ? 'importing' : mode === 'replace' ? 'importActionReplace' : 'importAction')}
            </button>
          </>
        )
      }
    >
      <div
        className="ds-body"
        data-lenis-prevent
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event: DragEvent) => {
          event.preventDefault();
          void read(event.dataTransfer.files[0]);
        }}
      >
        <input
          ref={input}
          type="file"
          accept=".json,.csv,.xlsx"
          aria-label={t('chooseFile')}
          tabIndex={-1}
          onChange={(event) => {
            void read(event.target.files?.[0]);
            event.target.value = '';
          }}
          className="hidden"
        />
        {plan ? (
          <>
            <div className="ds-p">
              <b className="ds-file">{plan.fileName}</b>
              <p>
                {t('importSummary', {
                  total: countSeries(t, plan.series.length),
                  added: plan.added.length,
                  known: plan.known,
                })}
              </p>
            </div>
            <div role="radiogroup" aria-label={t('importTitle')}>
              <Row
                icon="circle-plus"
                title={t('importAdd')}
                text={
                  plan.added.length
                    ? t('importAddText', { added: countSeries(t, plan.added.length) })
                    : t('importAddNothing')
                }
                end=""
                selected={mode === 'add'}
                role="radio"
                aria-checked={mode === 'add'}
                disabled={busy !== null}
                onClick={() => setMode('add')}
              />
              <Row
                icon="refresh"
                title={t('importReplace')}
                text={t('importReplaceText', { absent: countSeries(t, plan.absent) })}
                end=""
                selected={mode === 'replace'}
                role="radio"
                aria-checked={mode === 'replace'}
                disabled={busy !== null}
                onClick={() => setMode('replace')}
              />
            </div>
            {plan.shelves && (
              <p className="ds-note">
                {mode === 'replace'
                  ? t('importShelvesReplace')
                  : t(plan.undecided ? 'importShelvesAdd' : 'importShelvesNothing', { n: plan.undecided })}
              </p>
            )}
            {mode === 'replace' && <p className="ds-note">{t('importReplaceSafe')}</p>}
          </>
        ) : (
          <>
            <p className="ds-p">{t('importIntro')}</p>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => input.current?.click()}
              className="ds-drop ui-hover"
            >
              <Icon name={busy ? 'loader' : 'upload'} size={28} className={busy ? 'animate-spin' : ''} />
              <b>{t(busy ? 'readingFile' : 'chooseFile')}</b>
              <small>{t('fileTypes')}</small>
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="ds-note ds-note--err">
            {t(error)}
          </p>
        )}
      </div>
    </Modal>
  );
}
