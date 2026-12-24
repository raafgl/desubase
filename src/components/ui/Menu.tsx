import type { KeyboardEvent, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Numbered heading of a group: "01 .Preferences". */
export const GroupHead = ({ n, aside, children }: { n: number; aside?: ReactNode; children: ReactNode }) => (
  <div className="ds-gh">
    <b aria-hidden="true">{String(n).padStart(2, '0')}</b>
    <h3>
      <span aria-hidden="true">.</span>
      {children}
    </h3>
    {aside && <span className="ds-gh__a">{aside}</span>}
  </div>
);

interface OptionRowProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onPick: (value: T, button: HTMLElement) => void;
}

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Arrow keys go through the options of a group and pick them. */
export const moveWithArrows = (event: KeyboardEvent<HTMLDivElement>) => {
  const step = STEP[event.key];
  if (!step) return;
  event.preventDefault();
  const buttons = [...event.currentTarget.querySelectorAll('button')];
  const index = buttons.indexOf(event.target as HTMLButtonElement) + step + buttons.length;
  const next = buttons[index % buttons.length];
  next.focus();
  next.click();
};

/** A setting: its name and every option in the same row. The active one is filled. */
export function OptionRow<T extends string | number>({ label, value, options, onPick }: OptionRowProps<T>) {
  return (
    <div className="ds-set">
      <span aria-hidden="true">{label}</span>
      <div role="radiogroup" aria-label={label} className="ds-set__o" onKeyDown={moveWithArrows}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            tabIndex={option.value === value ? 0 : -1}
            onClick={(event) => onPick(option.value, event.currentTarget)}
            className="ds-opt ui-hover"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Something to do: icon, name and an arrow. */
export const ActionRow = ({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="ds-act ui-hover">
    <Icon name={icon} />
    <span className="ds-act__t">{label}</span>
    <span className="ds-act__r">
      <Icon name="arrow-right" size={16} />
    </span>
  </button>
);
