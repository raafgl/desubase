import { type KeyboardEvent, type RefObject, useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from '../../i18n';
import { plain } from '../../lib/text';
import { Icon } from '../ui/Icon';

interface SuggestionsConfig {
  /** Names already saved in the collection. */
  options: string[];
  query: string;
  onPick: (name: string) => void;
  /** Whether a name that is not saved yet is offered as "Add …". */
  offerNew: boolean;
  container: RefObject<HTMLElement | null>;
  onLeave?: () => void;
}

/** Behaviour of a text field with a list of saved names under it (ARIA combobox). */
export function useSuggestions({ options, query, onPick, offerNew, container, onLeave }: SuggestionsConfig) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const items = useMemo(() => {
    const text = plain(query).trim();
    const matches = text ? options.filter((option) => plain(option).includes(text)) : options;
    const isNew = offerNew && text && !options.some((option) => plain(option) === text);
    return [
      ...(isNew ? [{ name: query.trim(), isNew: true }] : []),
      ...matches.map((name) => ({ name, isNew: false })),
    ];
  }, [options, query, offerNew]);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  useEffect(() => {
    const leave = (event: Event) => {
      if (container.current?.contains(event.target as Node)) return;
      close();
      onLeave?.();
    };
    document.addEventListener('pointerdown', leave);
    document.addEventListener('focusin', leave);
    return () => {
      document.removeEventListener('pointerdown', leave);
      document.removeEventListener('focusin', leave);
    };
  });

  const pick = (name: string) => {
    onPick(name);
    close();
  };

  /** Returns true when the key was for the list. */
  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      if (!open) setOpen(true);
      else if (items.length) setActive((current) => (current + step + items.length) % items.length);
      return true;
    }
    if (event.key === 'Enter' && open && items[active]) {
      event.preventDefault();
      pick(items[active].name);
      return true;
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
      return true;
    }
    return false;
  };

  return {
    open,
    items,
    active,
    pick,
    close,
    show: () => setOpen(true),
    toggle: () => setOpen((current) => !current),
    handleKey,
    listId: id,
    inputProps: {
      role: 'combobox',
      'aria-expanded': open,
      'aria-controls': open ? id : undefined,
      'aria-autocomplete': 'list' as const,
      'aria-activedescendant': open && items[active] ? `${id}-${active}` : undefined,
      autoComplete: 'off',
    },
  };
}

export function SuggestionList({ state, label }: { state: ReturnType<typeof useSuggestions>; label: string }) {
  const { t } = useTranslation();
  const { open, items, active, pick, listId } = state;

  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, listId]);

  if (!open) return null;
  return (
    <ul id={listId} role="listbox" aria-label={label} className="ds-suggest" data-lenis-prevent>
      {items.map(({ name, isNew }, i) => (
        <li
          key={name}
          id={`${listId}-${i}`}
          role="option"
          aria-selected={i === active}
          className="ui-hover"
          // Keeps the focus in the text field.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => pick(name)}
        >
          {isNew && <Icon name="plus" size={16} />}
          {isNew ? t('addNew', { name }) : name}
        </li>
      ))}
      {!items.length && (
        <li role="presentation" className="ds-suggest__none">
          {t('noSuggestions')}
        </li>
      )}
    </ul>
  );
}
