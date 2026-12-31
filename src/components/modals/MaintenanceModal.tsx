import { useMemo, useState } from 'react';
import { findAuthorsToFix, fixAuthors, keepAuthors } from '../../data/collection';
import { useTranslation } from '../../i18n';
import { notify } from '../../lib/notices';
import { splitAuthors } from '../../lib/text';
import type { Manga } from '../../types';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Row } from '../ui/Row';

interface MaintenanceModalProps {
  mangas: Manga[];
  /** Authors written in several ways, and how they should be. */
  names: Map<string, string>;
  onClose: () => void;
}

export function MaintenanceModal({ mangas, names, onClose }: MaintenanceModalProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  /** The ones that stay as they are. */
  const [left, setLeft] = useState<string[]>([]);

  const changes = useMemo(() => {
    const titles = new Map<string, string[]>();
    for (const { authors, title } of mangas)
      for (const name of splitAuthors(authors))
        if (names.has(name)) titles.set(name, [...(titles.get(name) ?? []), title]);
    return [...titles].sort(([a], [b]) => names.get(a)!.localeCompare(names.get(b)!));
  }, [mangas, names]);
  const chosen = useMemo(
    () => new Map(changes.filter(([name]) => !left.includes(name)).map(([name]) => [name, names.get(name)!])),
    [changes, left, names]
  );
  const count = useMemo(() => findAuthorsToFix(mangas, chosen).length, [mangas, chosen]);

  const run = async () => {
    setBusy(true);
    try {
      keepAuthors(left);
      notify(t('noticeAuthors', { n: await fixAuthors(chosen) }));
      setLeft([]);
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
          title={busy ? t('formatting') : count ? t('formatAuthorsIn', { n: count }) : t('formatAuthors')}
          text={t('formatAuthorsText')}
          busy={busy}
          disabled={busy}
          onClick={count || left.length ? () => void run() : undefined}
        />
        {changes.length > 0 && (
          <ul className="ds-fix">
            {changes.map(([name, titles]) => (
              <li key={name}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={chosen.has(name)}
                  onClick={() =>
                    setLeft(left.includes(name) ? left.filter((other) => other !== name) : [...left, name])
                  }
                  className="ui-hover"
                >
                  <span className="ds-fix__box">{chosen.has(name) && <Icon name="check" size={16} />}</span>
                  <span className="ds-fix__t">
                    <span>
                      {name} <Icon name="arrow-right" size={16} /> <b>{names.get(name)}</b>
                    </span>
                    <small>{titles.join(', ')}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!count && !left.length && (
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
