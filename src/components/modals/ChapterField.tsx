import { useState } from 'react';
import { useTranslation } from '../../i18n';
import { Icon } from '../ui/Icon';

interface ChapterFieldProps {
  /** The last chapter read, if it has been said. */
  seen: string | undefined;
  onChange: (chapter: string) => void;
}

/** The last chapter read: one more, one less, or any other one written. Mount it again when `seen` changes. */
export function ChapterField({ seen, onChange }: ChapterFieldProps) {
  const { t } = useTranslation();
  const [text, setText] = useState(seen ?? '');

  const save = (value: string) => {
    const chapter = value.trim().replace(',', '.');
    if (!/^\d{1,5}(\.\d{1,2})?$/.test(chapter)) return setText(seen ?? '');
    const tidy = String(Number(chapter));
    setText(tidy);
    if (tidy !== seen) onChange(tidy);
  };
  const number = Number(seen ?? 0);
  /** After an extra such as 37.5 comes 38. */
  const step = (by: 1 | -1) => save(String(Math.max(0, by > 0 ? Math.floor(number) + 1 : Math.ceil(number) - 1)));

  return (
    <div className="ds-chapter">
      <input
        type="text"
        inputMode="decimal"
        value={text}
        placeholder="—"
        aria-label={t('readUpTo')}
        autoComplete="off"
        onChange={(event) => setText(event.target.value.replace(/[^\d.,]/g, ''))}
        onBlur={() => save(text)}
        onKeyDown={(event) => {
          // The arrows would go to another series.
          if (event.key.startsWith('Arrow')) event.stopPropagation();
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={!number}
        className="ds-step ui-hover"
        aria-label={t('oneLess')}
      >
        <Icon name="minus" size={16} />
      </button>
      <button type="button" onClick={() => step(1)} className="ds-step ui-hover" aria-label={t('oneMore')}>
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}
