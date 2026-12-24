import { AnimatePresence, motion } from 'motion/react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from '../../i18n';
import { foldTransition } from '../../lib/motion';
import type { GroupField, SortOrder } from '../../types';
import { Icon, type IconName } from '../ui/Icon';

/** One row open at a time. */
export function useFoldRows() {
  const [openRow, setOpenRow] = useState<string | null>(null);
  return (id: string) => ({
    open: openRow === id,
    onToggle: () => setOpenRow((current) => (current === id ? null : id)),
  });
}

interface FoldRowProps {
  icon: IconName;
  label: string;
  value: string;
  /** Whether the value differs from the default. */
  changed: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** A filter: its name and current value, with the options underneath. */
export const FoldRow = ({ icon, label, value, changed, open, onToggle, children }: FoldRowProps) => (
  <>
    <button type="button" onClick={onToggle} aria-expanded={open} className="ds-act ds-act--v ui-hover">
      <Icon name={icon} />
      <span className="ds-act__t">{label}</span>
      <span className={`ds-act__value ${changed ? 'font-bold' : ''}`}>{value}</span>
      <Icon name="chevron-down" size={16} className={`ds-chev ${open ? 'rotate-180' : ''}`} />
    </button>
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={foldTransition}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  </>
);

interface ChecksProps {
  label: string;
  options: string[];
  selected: string[];
  /** The option that removes the filter. */
  every?: string;
  /** When what is shown differs from what is saved. */
  nameOf?: (option: string) => string;
  onChange: (selected: string[]) => void;
}

/** Any number of options at once. None selected means all of them. */
export function Checks({ label, options, selected, nameOf = (option) => option, every, onChange }: ChecksProps) {
  const { t } = useTranslation();
  const toggle = (option: string) =>
    onChange(selected.includes(option) ? selected.filter((other) => other !== option) : [...selected, option]);
  return (
    <div role="group" aria-label={label} className="ds-checks">
      <button type="button" aria-pressed={!selected.length} onClick={() => onChange([])} className="ui-hover">
        {every ?? t('all')}
      </button>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={selected.includes(option)}
          onClick={() => toggle(option)}
          className="ui-hover"
        >
          {nameOf(option)}
        </button>
      ))}
    </div>
  );
}

interface RangeProps {
  label: string;
  /** From the lowest to the highest. */
  options: number[];
  min?: number;
  max?: number;
  onChange: (min: number | undefined, max: number | undefined) => void;
}

export function Range({ label, options, min, max, onChange }: RangeProps) {
  const { t } = useTranslation();
  const limit = (name: string, value: number | undefined, set: (value: number | undefined) => void) => (
    <label>
      {name}
      <select
        value={value ?? ''}
        aria-label={`${label}: ${name}`}
        onChange={(event) => set(event.target.value === '' ? undefined : Number(event.target.value))}
      >
        <option value="">—</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="ds-range">
      {limit(t('from'), min, (value) =>
        onChange(value, value !== undefined && max !== undefined && value > max ? value : max)
      )}
      {limit(t('to'), max, (value) =>
        onChange(value !== undefined && min !== undefined && value < min ? value : min, value)
      )}
    </div>
  );
}

export const rangeText = (min: number | undefined, max: number | undefined, all: string) => {
  if (min === undefined && max === undefined) return all;
  if (min === max) return String(min);
  if (max === undefined) return `≥ ${min}`;
  if (min === undefined) return `≤ ${max}`;
  return `${min} – ${max}`;
};

interface ChoiceProps<T extends string> {
  label: string;
  /** The first one is usually "all", with no value. */
  options: { value: T | undefined; label: string }[];
  value: T | undefined;
  onPick: (value: T | undefined) => void;
  children?: ReactNode;
}

/** Only one of the options. */
export const Choice = <T extends string>({ label, options, value, onPick, children }: ChoiceProps<T>) => (
  <div role="radiogroup" aria-label={label} className="ds-checks">
    {options.map((option) => (
      <button
        key={option.value ?? ''}
        type="button"
        role="radio"
        aria-checked={option.value === value}
        onClick={() => onPick(option.value)}
        className="ui-hover"
      >
        {option.label}
      </button>
    ))}
    {children}
  </div>
);

interface SortRowProps<T extends GroupField> {
  fields: T[];
  field: T;
  order: SortOrder;
  changed: boolean;
  open: boolean;
  onToggle: () => void;
  onField: (field: T) => void;
  onOrder: (order: SortOrder) => void;
}

export function SortRow<T extends GroupField>({ fields, field, order, onField, onOrder, ...row }: SortRowProps<T>) {
  const { t } = useTranslation();
  return (
    <FoldRow icon="sort" label={t('sortBy')} value={t(field)} {...row}>
      <Choice
        label={t('sortBy')}
        options={fields.map((value) => ({ value, label: t(value) }))}
        value={field}
        onPick={(value) => value && onField(value)}
      >
        <button
          type="button"
          onClick={() => onOrder(order === 'asc' ? 'desc' : 'asc')}
          className="ds-checks__order ui-hover"
        >
          <Icon name={order === 'asc' ? 'arrow-up' : 'arrow-down'} size={16} />
          {t(order === 'asc' ? 'ascending' : 'descending')}
        </button>
      </Choice>
    </FoldRow>
  );
}
