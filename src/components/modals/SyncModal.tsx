import { type FormEvent, type ReactNode, useState } from 'react';
import { parseRepository } from '../../data/remote/github';
import { RemoteError, type SyncProblem } from '../../data/remote/types';
import { connectGithub, disconnectGithub, setKeyExpiry, syncNow, type SyncState } from '../../data/sync';
import { type StringKey, useTranslation } from '../../i18n';
import { daysUntil } from '../../lib/days';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { Row } from '../ui/Row';

const REPOSITORY_NAME = 'desubase-datos';
const NEW_REPOSITORY_URL = `https://github.com/new?name=${REPOSITORY_NAME}&visibility=private`;
/** A year is the longest a key with an expiry date can last. */
const NEW_KEY_URL =
  'https://github.com/settings/personal-access-tokens/new?name=Desubase&contents=write&expires_in=365';

const PROBLEMS: Record<SyncProblem, StringKey> = {
  auth: 'problemAuth',
  missing: 'problemMissing',
  public: 'problemPublic',
  full: 'problemFull',
};

const Step = ({ n, title, text, children }: { n: number; title: ReactNode; text?: string; children?: ReactNode }) => (
  <li className="ds-step-row">
    <b aria-hidden="true">{n}</b>
    <div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  </li>
);

const OutLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="ds-link ds-link--go">
    {children}
    <Icon name="external" size={16} />
  </a>
);

/** The steps to connect this device to a private repository. With a `connected` one, only those of a new key. */
function ConnectForm({ connected, onDone }: { connected?: string; onDone?: () => void }) {
  const { t } = useTranslation();
  const [repository, setRepository] = useState(connected ?? '');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<StringKey | null>(null);

  const connect = async (event: FormEvent) => {
    event.preventDefault();
    const target = parseRepository(repository);
    if (!target) return setError('problemRepositoryName');
    setBusy(true);
    setError(null);
    try {
      await connectGithub({ ...target, token: key.trim() });
      onDone?.();
    } catch (problem) {
      setError(problem instanceof RemoteError ? PROBLEMS[problem.problem] : 'problemNetwork');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={connect}>
      <ol className="ds-step-list">
        {!connected && (
          <Step
            n={1}
            title={<OutLink href={NEW_REPOSITORY_URL}>{t('stepRepository')}</OutLink>}
            text={t('stepRepositoryText')}
          />
        )}
        <Step
          n={connected ? 1 : 2}
          title={<OutLink href={NEW_KEY_URL}>{t('stepKey')}</OutLink>}
          text={t('stepKeyText')}
        />
        <Step n={connected ? 2 : 3} title={t('stepPaste')}>
          {!connected && (
            <label>
              {t('repository')}
              <input
                type="text"
                required
                value={repository}
                onChange={(event) => setRepository(event.target.value)}
                placeholder={t('repositoryExample')}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                className="ds-url"
              />
            </label>
          )}
          <label>
            {t('accessKey')}
            <input
              type="password"
              required
              value={key}
              onChange={(event) => setKey(event.target.value)}
              placeholder="github_pat_…"
              autoComplete="off"
              className="ds-url"
            />
          </label>
          {error && (
            <p role="alert" className="ds-hint">
              {t(error)}
            </p>
          )}
          <button type="submit" disabled={busy} className="ds-main ui-hover">
            <Icon name="link" size={16} />
            {t(busy ? 'connecting' : 'connect')}
          </button>
        </Step>
      </ol>
      <p className="ds-note">{t('syncNote')}</p>
    </form>
  );
}

export function SyncModal({ sync, onClose }: { sync: SyncState; onClose: () => void }) {
  const { t } = useTranslation();
  const { status, place, repository = '', problem, progress, keyExpires } = sync;
  const [renewing, setRenewing] = useState(false);
  const days = keyExpires ? daysUntil(keyExpires) : undefined;
  const intro = !place
    ? t(window.claude ? 'syncOffClaude' : 'syncOffText')
    : place === 'claude'
      ? t('syncClaudeText')
      : t('syncGithubText', { repository });

  return (
    <Modal title={t('sync')} icon="cloud" onClose={onClose}>
      <div className="ds-body" data-lenis-prevent>
        <p className="ds-p">{intro}</p>
        {status === 'unavailable' && <p className="ds-note ds-note--err">{t('syncUnavailableText')}</p>}
        {problem && (
          <p role="alert" className="ds-note ds-note--err">
            {t(PROBLEMS[problem])}
          </p>
        )}
        {progress && <p className="ds-note">{t('syncProgress', progress)}</p>}
        {place && (
          <Row
            icon="refresh"
            title={t(status === 'syncing' ? 'syncing' : 'syncNow')}
            busy={status === 'syncing'}
            disabled={status === 'syncing'}
            onClick={() => void syncNow()}
          />
        )}
        {place === 'github' && (
          <>
            <label className="ds-key">
              <span className="ds-row__i">
                <Icon name="calendar" size={28} />
              </span>
              <span>
                {t('keyExpires')}
                <small>
                  {days === undefined
                    ? t('keyExpiresUnknown')
                    : days < 0
                      ? t('keyExpired')
                      : t('keyExpiresIn', { n: days })}
                </small>
              </span>
              <input
                type="date"
                value={keyExpires ?? ''}
                onChange={(event) => setKeyExpiry(event.target.value || undefined)}
                className="ds-url"
              />
            </label>
            <Row
              icon="key"
              title={t('renewKey')}
              text={t('renewKeyText')}
              aria-expanded={renewing}
              end={<Icon name={renewing ? 'chevron-up' : 'chevron-down'} size={16} />}
              onClick={() => setRenewing(!renewing)}
            />
            {renewing && <ConnectForm connected={repository} onDone={() => setRenewing(false)} />}
          </>
        )}
        {place === 'github' && (
          <Row icon="unlink" title={t('disconnect')} text={t('disconnectText')} onClick={disconnectGithub} />
        )}
        {!place && !window.claude && <ConnectForm />}
        {status === 'synced' && (
          <p className="ds-p ds-p--line ds-ok">
            <Icon name="check" />
            {t('synced')}
          </p>
        )}
      </div>
    </Modal>
  );
}
