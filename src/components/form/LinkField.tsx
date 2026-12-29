import { type KeyboardEvent, useState } from 'react';
import { startLookup, useLookup } from '../../data/lookup';
import { type StringKey, useTranslation } from '../../i18n';
import { isSeriesLink } from '../../lib/links';
import type { Shelf } from '../../types';
import { FACT_ICONS, Icon } from '../ui/Icon';

const PROBLEMS = { missing: 'lookupMissing', failed: 'lookupFailed', slow: 'lookupSlow' } as const;

/** Where the links of each shelf usually come from. Any of them works in all three. */
const PLACES = { read: 'lookupRead', reading: 'lookupReading', pending: 'lookupPending' } as const;

/** A link to the series on another site, to fill in the whole form with it. */
export function LinkField({ shelf }: { shelf: Shelf }) {
  const { t } = useTranslation();
  const lookup = useLookup();
  const [link, setLink] = useState(lookup.status === 'idle' ? '' : lookup.url);
  const [isWrong, setWrong] = useState(false);
  const busy = lookup.status === 'busy';

  const start = (text: string) => {
    if (busy) return;
    if (isSeriesLink(text)) void startLookup(text);
    else setWrong(true);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    // Enter would save the series.
    event.preventDefault();
    start(link);
  };

  let message: StringKey | null = null;
  if (isWrong) message = 'lookupWrong';
  else if (busy) message = 'lookupBusy';
  else if (lookup.status === 'failed') message = PROBLEMS[lookup.problem];

  return (
    <div className="ds-f ds-f--link ds-f--full ds-f--end">
      <div className="ds-f__head">
        <label htmlFor="field-link">
          <Icon name={FACT_ICONS.link} size={20} />
          {t('lookupLabel')}
        </label>
        <div role="status">{message && <p className="ds-hint">{t(message)}</p>}</div>
      </div>
      <div className="ds-link-row">
        <input
          id="field-link"
          type="url"
          value={link}
          readOnly={busy}
          onChange={(event) => {
            setLink(event.target.value);
            setWrong(false);
          }}
          // A pasted link is a request already.
          onPaste={(event) => {
            const text = event.clipboardData.getData('text').trim();
            if (busy || !isSeriesLink(text)) return;
            event.preventDefault();
            setLink(text);
            setWrong(false);
            void startLookup(text);
          }}
          onKeyDown={onKeyDown}
          placeholder={t(PLACES[shelf])}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => start(link)}
          disabled={busy || !link.trim()}
          className="ds-step ui-hover"
          aria-label={t(busy ? 'lookingUp' : 'lookUp')}
        >
          <Icon name={busy ? 'loader' : 'search'} className={busy ? 'animate-spin' : ''} />
        </button>
      </div>
    </div>
  );
}
