import { type DragEvent, useEffect, useRef, useState } from 'react';
import { coverFromUrl, coverSrc, storeUploadedCover } from '../../data/covers';
import { type StringKey, useTranslation } from '../../i18n';
import { FACT_ICONS, Icon } from '../ui/Icon';

interface CoverFieldProps {
  value: string;
  onChange: (coverImage: string) => void;
}

const isLink = (value: string) => /^https?:/.test(value);

/** Cover from a file, chosen or dropped, or from a link. */
export function CoverField({ value, onChange }: CoverFieldProps) {
  const { t } = useTranslation();
  const file = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState(isLink(value) ? value : '');
  const [showLink, setShowLink] = useState(isLink(value));
  const [message, setMessage] = useState<StringKey | null>(null);
  const [dropping, setDropping] = useState(false);
  const change = useRef(onChange);
  change.current = onChange;
  const src = coverSrc(value);

  const upload = async (image: File | undefined) => {
    if (!image) return;
    try {
      onChange(await storeUploadedCover(image));
      setMessage(null);
    } catch {
      setMessage('coverFailed');
    }
  };

  const checked = useRef(link);
  useEffect(() => {
    const url = link.trim();
    if (url === checked.current) return;
    if (!url) {
      setMessage(null);
      return;
    }
    let current = true;
    const timer = setTimeout(async () => {
      setMessage('linkChecking');
      const result = await coverFromUrl(url);
      if (!current) return;
      checked.current = url;
      if (result.status === 'failed') return setMessage('linkFailed');
      setMessage(result.status === 'copied' ? 'linkCopied' : 'linkOnly');
      change.current(result.coverImage);
    }, 450);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [link]);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDropping(false);
    void upload(event.dataTransfer.files[0]);
  };

  return (
    <div className="ds-form__cover">
      <span className="ds-label">
        <Icon name={FACT_ICONS.cover} size={16} />
        {t('cover')}
      </span>
      <div
        className={`ds-form__img ${dropping ? 'is-dropping' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={drop}
      >
        {src ? (
          <img src={src} alt="" className="w-full h-full object-cover" />
        ) : (
          <button type="button" onClick={() => file.current?.click()} className="ds-upload ui-hover">
            <Icon name="image" size={28} />
            <b>{t('uploadCover')}</b>
            <span>{t('dropCover')}</span>
          </button>
        )}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        aria-label={t('uploadCover')}
        tabIndex={-1}
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = '';
        }}
        className="hidden"
      />
      <div className="ds-form__url">
        <div className="ds-form__acts">
          {src && (
            <>
              <button type="button" onClick={() => file.current?.click()} className="ds-link ds-link--go">
                <Icon name="refresh" size={16} />
                {t('changeCover')}
              </button>
              <button type="button" onClick={() => onChange('')} className="ds-link ds-link--go">
                <Icon name="trash" size={16} />
                {t('removeCover')}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowLink(!showLink)}
            aria-expanded={showLink}
            className="ds-link ds-link--go"
          >
            <Icon name={showLink ? 'close' : 'link'} size={16} />
            {t(showLink ? 'hideLink' : 'pasteLink')}
          </button>
        </div>
        {showLink && (
          <input
            type="url"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            aria-label={t('pasteLink')}
            className="ds-url"
            placeholder="https://"
          />
        )}
        {message && (
          <p role="status" className="ds-hint">
            {t(message)}
          </p>
        )}
      </div>
    </div>
  );
}
