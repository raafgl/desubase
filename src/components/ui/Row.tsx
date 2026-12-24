import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

interface RowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  icon: IconName;
  title: ReactNode;
  text?: ReactNode;
  /** What pressing it does, at the right edge. An arrow by default when it can be pressed. */
  end?: ReactNode;
  selected?: boolean;
  busy?: boolean;
}

/** Row of a modal: a large icon in its own column, a title and a line of explanation. */
export function Row({ icon, title, text, end, selected, busy, onClick, className = '', ...props }: RowProps) {
  const content = (
    <>
      <span className="ds-row__i">
        <Icon name={busy ? 'loader' : icon} size={28} className={busy ? 'animate-spin' : ''} />
      </span>
      <span className="ds-row__t">
        <b>{title}</b>
        {text && <small>{text}</small>}
      </span>
    </>
  );
  if (!onClick) return <div className={`ds-row ${className}`}>{content}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`ds-row ui-hover ${selected ? 'is-on' : ''} ${className}`}
      {...props}
    >
      {content}
      <span className="ds-row__e">{end ?? <Icon name="arrow-right" size={16} />}</span>
    </button>
  );
}
