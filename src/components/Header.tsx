import { useEffect } from 'react';
import { useTranslation } from '../i18n';
import { useView } from '../lib/view';
import type { ViewMode } from '../types';
import { Wordmark } from './ui/Brand';
import { Icon } from './ui/Icon';

interface HeaderProps {
  /** Whether filters or order differ from the usual ones. */
  filtered: boolean;
  /** Whether the shelf has nothing to filter, only an order. */
  onlySorts: boolean;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  /** What needs looking at in the menu, if anything. */
  alert?: string;
  onHome: () => void;
  onOpenFilters: () => void;
  onOpenMenu: () => void;
}

/** The logo, and on phones and tablets the buttons that open the side panels. */
export function Header({
  filtered,
  onlySorts,
  viewMode,
  onViewModeChange,
  alert,
  onHome,
  onOpenFilters,
  onOpenMenu,
}: HeaderProps) {
  const { t } = useTranslation();
  const view = useView();
  const switchLabel = t(viewMode === 'grid' ? 'switchToList' : 'switchToGrid');
  useEffect(() => {
    // Over the series, what stays at the top needs a surface.
    const update = () => document.documentElement.classList.toggle('is-scrolled', window.scrollY > 4);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return (
    <header className="ds-top">
      <div>
        <button
          type="button"
          onClick={onOpenFilters}
          disabled={view !== 'database'}
          aria-label={t(onlySorts ? 'openSort' : 'openFilters')}
          className={`ds-top__btn ui-hover ${filtered ? 'is-on' : ''}`}
        >
          <Icon name={onlySorts ? 'sort' : 'sliders'} />
          <span>{t(onlySorts ? 'sort' : 'filters')}</span>
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange(viewMode === 'grid' ? 'list' : 'grid')}
          disabled={view === 'add'}
          aria-label={switchLabel}
          title={switchLabel}
          className="ds-top__btn ui-hover"
        >
          <Icon name={viewMode} />
        </button>
      </div>
      <h1 className="sr-only">Desubase · {t(view)}</h1>
      <button type="button" onClick={onHome} aria-label={t('goToStart')} className="ds-top__logo">
        <Wordmark height={22} role={undefined} aria-label={undefined} aria-hidden="true" />
      </button>
      <div>
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={alert ? `${t('openMenu')} · ${alert}` : t('openMenu')}
          className="ds-top__btn ui-hover"
        >
          {alert && <i className="ds-top__alert" aria-hidden="true" />}
          <span>{t('menu')}</span>
          <Icon name="menu" />
        </button>
      </div>
    </header>
  );
}
