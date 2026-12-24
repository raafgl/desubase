import { useMemo, useState } from 'react';
import { findUnformattedAuthors, formatAllAuthors } from '../../data/collection';
import { useTranslation } from '../../i18n';
import { notify } from '../../lib/notices';
import type { Manga } from '../../types';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Row } from '../ui/Row';

const EXAMPLES = 4;

export function MaintenanceModal({ mangas, onClose }: { mangas: Manga[]; onClose: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const pending = useMemo(() => findUnformattedAuthors(mangas), [mangas]);

  const run = async () => {
    setBusy(true);
    try {
      notify(t('noticeAuthors', { n: await formatAllAuthors() }));
    } catch (error) {
      console.error('[desubase] Maintenance failed', error);
      notify(t('noticeSaveError'), 'error');
    }
    setBusy(false);
  };

  return (
    <Modal title={t('maintenance')} icon="wand" onClose={onClose}>
      <div className="ds-body" data-lenis-prevent>
        <Row
          icon="users"
          title={t(busy ? 'formatting' : 'formatAuthors')}
          text={t('formatAuthorsText')}
          busy={busy}
          disabled={busy}
          onClick={pending.length ? () => void run() : undefined}
        />
        {pending.length ? (
          <div className="ds-p ds-p--line">
            <b>{t('authorsToFix', { n: pending.length })}</b>
            <ul className="ds-ex">
              {pending.slice(0, EXAMPLES).map(({ manga, proposed }) => (
                <li key={manga.id}>
                  <b>{manga.title}</b>
                  <span>
                    {manga.authors}
                    <Icon name="arrow-right" size={16} />
                    {proposed}
                  </span>
                </li>
              ))}
              {pending.length > EXAMPLES && <li>{t('andMore', { n: pending.length - EXAMPLES })}</li>}
            </ul>
          </div>
        ) : (
          <p className="ds-p ds-p--line ds-ok">
            <Icon name="check" />
            {t('authorsOk')}
          </p>
        )}
        <p className="ds-note">{t('maintenanceNote')}</p>
      </div>
    </Modal>
  );
}
