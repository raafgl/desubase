import { useState } from 'react';
import { exportFile, type FileFormat } from '../../data/files';
import { countSeries, type StringKey, useTranslation } from '../../i18n';
import { notify } from '../../lib/notices';
import type { Manga } from '../../types';
import type { IconName } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Row } from '../ui/Row';

interface ExportOption {
  id: string;
  formats: FileFormat[];
  icon: IconName;
  title: StringKey;
  text: StringKey;
}

const OPTIONS: ExportOption[] = [
  { id: 'json', formats: ['json'], icon: 'json', title: 'json', text: 'jsonText' },
  { id: 'xlsx', formats: ['xlsx'], icon: 'sheet', title: 'excel', text: 'excelText' },
  { id: 'csv', formats: ['csv'], icon: 'file', title: 'csv', text: 'csvText' },
  { id: 'all', formats: ['json', 'xlsx', 'csv'], icon: 'files', title: 'allFormats', text: 'allFormatsText' },
];

interface ExportModalProps {
  all: Manga[];
  /** What the filters leave on screen. */
  visible: Manga[];
  onClose: () => void;
}

export function ExportModal({ all, visible, onClose }: ExportModalProps) {
  const { t, language } = useTranslation();
  const [busy, setBusy] = useState<string | null>(null);
  const [onlyVisible, setOnlyVisible] = useState(false);
  const isFiltered = visible.length < all.length;

  const run = async ({ id, formats }: ExportOption) => {
    setBusy(id);
    const failed: string[] = [];
    const saved: string[] = [];
    let missingCovers = 0;
    for (const format of formats) {
      try {
        const file = await exportFile(format, onlyVisible ? visible : all, language, !onlyVisible);
        missingCovers += file.missingCovers;
        (file.saved ? saved : failed).push(file.name);
      } catch (error) {
        console.error('[desubase] Export failed', error);
        failed.push(`.${format}`);
      }
    }
    setBusy(null);
    if (failed.length) notify(t('noticeNotExported', { name: failed.join(', ') }), 'error');
    else {
      if (missingCovers) notify(t('noticeMissingCovers', { n: missingCovers }), 'error');
      else notify(t('noticeExported', { name: saved.join(', ') }));
      onClose();
    }
  };

  return (
    <Modal title={t('exportTitle')} icon="download" onClose={onClose}>
      <div className="ds-body" data-lenis-prevent>
        {isFiltered ? (
          <div role="radiogroup" aria-label={t('exportWhich')} className="ds-choice">
            {[false, true].map((filtered) => (
              <button
                key={String(filtered)}
                type="button"
                role="radio"
                aria-checked={onlyVisible === filtered}
                onClick={() => setOnlyVisible(filtered)}
                className="ui-hover"
              >
                <b>{t(filtered ? 'exportVisible' : 'exportAll')}</b>
                <span>{countSeries(t, (filtered ? visible : all).length)}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="ds-kv">
            <span>{t('shelfRead')}</span>
            <b>{countSeries(t, all.length)}</b>
          </div>
        )}
        {OPTIONS.map((option) => (
          <Row
            key={option.id}
            icon={option.icon}
            title={t(busy === option.id ? 'generating' : option.title)}
            text={t(onlyVisible && option.id === 'json' ? 'jsonVisibleText' : option.text)}
            busy={busy === option.id}
            // The copy of everything also has the other two shelves.
            disabled={busy !== null || (!all.length && option.id !== 'json')}
            onClick={() => void run(option)}
          />
        ))}
        <p className="ds-note">{t('exportNote')}</p>
      </div>
    </Modal>
  );
}
