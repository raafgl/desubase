import { useTranslation } from '../i18n';
import { isDefaultFilter } from '../lib/query';
import { useView } from '../lib/view';
import type { MangaFilter, ViewMode } from '../types';
import { Wordmark } from './ui/Brand';
import { Icon } from './ui/Icon';

interface HeaderProps {
  filter: MangaFilter;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onHome: () => void;
  onOpenFilters: () => void;
  onOpenMenu: () => void;
}

/** The logo, and on phones and tablets the buttons that open the side panels. */
export function Header({ filter, viewMode, onViewModeChange, onHome, onOpenFilters, onOpenMenu }: HeaderProps) {
  const { t } = useTranslation();
  const view = useView();
  const switchLabel = t(viewMode === 'grid' ? 'switchToList' : 'switchToGrid');
  return (
    <header className="ds-top">
      <div>
        <button
          type="button"
          onClick={onOpenFilters}
          disabled={view !== 'database'}
          aria-label={t('openFilters')}
          className={`ds-top__btn ui-hover ${isDefaultFilter(filter) ? '' : 'is-on'}`}
        >
          <Icon name="sliders" />
          <span>{t('filters')}</span>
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
        <button type="button" onClick={onOpenMenu} aria-label={t('openMenu')} className="ds-top__btn ui-hover">
          <span>{t('menu')}</span>
          <Icon name="menu" />
        </button>
      </div>
    </header>
  );
}
