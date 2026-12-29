import type { KeyboardEvent, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Numbered heading of a group: "01 .Preferences". */
export const GroupHead = ({
  n,
  icon,
  aside,
  children,
}: {
  n: number;
  icon: IconName;
  aside?: ReactNode;
  children: ReactNode;
}) => (
  <div className="ds-gh">
    <b aria-hidden="true">{String(n).padStart(2, '0')}</b>
    <Icon name={icon} size={16} />
    <h3>
      <span aria-hidden="true">.</span>
      {children}
    </h3>
    {aside && <span className="ds-gh__a">{aside}</span>}
  </div>
);

interface OptionRowProps<T extends string | number> {
  icon: IconName;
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
export function OptionRow<T extends string | number>({ icon, label, value, options, onPick }: OptionRowProps<T>) {
  return (
    <div className="ds-set">
      <Icon name={icon} />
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

interface ActionRowProps {
  icon: IconName;
  label: string;
  onClick?: () => void;
  /** A page outside the app, in place of something to do in it. */
  href?: string;
}

/** Something to do: icon, name and an arrow. */
export function ActionRow({ icon, label, onClick, href }: ActionRowProps) {
  const content = (
    <>
      <Icon name={icon} />
      <span className="ds-act__t">{label}</span>
      <span className="ds-act__r">
        <Icon name={href ? 'external' : 'arrow-right'} size={16} />
      </span>
    </>
  );
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="ds-act ui-hover">
        {content}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className="ds-act ui-hover">
      {content}
    </button>
  );
}
