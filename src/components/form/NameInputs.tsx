import { type ClipboardEvent, type KeyboardEvent, useMemo, useRef, useState } from 'react';
import { useTranslation } from '../../i18n';
import { plain, splitAuthors } from '../../lib/text';
import { Icon } from '../ui/Icon';
import { SuggestionList, useSuggestions } from './Suggestions';

interface NameInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  invalid: boolean;
  describedBy?: string;
  /** What the names are of, for the list. */
  label?: string;
}

/** One name, saved or new. */
export function PublisherInput({ id, value, onChange, options, placeholder, invalid, describedBy }: NameInputProps) {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const isSaved = options.some((option) => plain(option) === plain(value).trim());
  // With a saved name in the field, the list shows every option instead of only that one.
  const list = useSuggestions({ options, query: isSaved ? '' : value, onPick: onChange, offerNew: true, container });
  return (
    <div ref={container} className="ds-names">
      <input
        id={id}
        type="text"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          list.show();
        }}
        onClick={list.show}
        onKeyDown={list.handleKey}
        placeholder={placeholder}
        aria-required="true"
        aria-invalid={invalid}
        aria-describedby={describedBy}
        {...list.inputProps}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={list.toggle}
        className="ds-step ui-hover"
        aria-label={t('showSuggestions')}
      >
        <Icon name="chevron-down" className={`ds-chev ${list.open ? 'rotate-180' : ''}`} />
      </button>
      <SuggestionList state={list} label={t('publisher')} />
    </div>
  );
}

const hasSeveral = (text: string) => /[,;&]|\s(?:y|e|and)\s/i.test(text);

/** Any number of names. Each one is kept apart, so it can be found under its own name. */
export function AuthorsInput({
  id,
  value,
  onChange,
  options,
  placeholder,
  invalid,
  describedBy,
  label,
}: NameInputProps) {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const authors = useMemo(() => splitAuthors(value), [value]);
  const available = useMemo(() => {
    const taken = new Set(authors.map(plain));
    return options.filter((option) => !taken.has(plain(option)));
  }, [options, authors]);

  const add = (names: string) => {
    const added = splitAuthors(names).filter((name) => !authors.some((author) => plain(author) === plain(name)));
    onChange([...authors, ...added].join(', '));
    setText('');
  };
  const removeAt = (index: number) => {
    onChange(authors.filter((_, i) => i !== index).join(', '));
    input.current?.focus();
  };

  const list = useSuggestions({
    options: available,
    query: text,
    onPick: add,
    offerNew: true,
    container,
    // A name left in the field counts, even without pressing Enter.
    onLeave: () => text.trim() && add(text),
  });

  const handleKeyDown = (event: KeyboardEvent) => {
    if (list.handleKey(event)) return;
    if ((event.key === 'Enter' || event.key === ',' || event.key === ';') && text.trim()) {
      event.preventDefault();
      add(text);
    } else if (event.key === 'Backspace' && !text && authors.length) {
      removeAt(authors.length - 1);
    }
  };
  const handlePaste = (event: ClipboardEvent) => {
    const pasted = event.clipboardData.getData('text');
    if (!hasSeveral(pasted)) return;
    event.preventDefault();
    add(pasted);
  };

  return (
    <div ref={container} className="ds-names">
      <div className="ds-names__all" onClick={() => input.current?.focus()}>
        {authors.map((author, i) => (
          <span key={author} className="ds-name">
            {author}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                removeAt(i);
              }}
              className="ui-hover"
              aria-label={t('removeAuthor', { name: author })}
            >
              <Icon name="close" size={16} />
            </button>
          </span>
        ))}
        <input
          ref={input}
          id={id}
          type="text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            list.show();
          }}
          onClick={list.show}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={authors.length ? '' : placeholder}
          aria-required="true"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          {...list.inputProps}
        />
      </div>
      <button
        type="button"
        tabIndex={-1}
        onClick={list.toggle}
        className="ds-step ui-hover"
        aria-label={t('showSuggestions')}
      >
        <Icon name="chevron-down" className={`ds-chev ${list.open ? 'rotate-180' : ''}`} />
      </button>
      <SuggestionList state={list} label={label ?? t('authors')} />
    </div>
  );
}
