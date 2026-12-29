import type { SyncState } from '../../data/sync';
import { type StringKey, type Translate, useTranslation } from '../../i18n';
import { applyUpdate } from '../../lib/update';
import { setTheme, useThemeChoice } from '../../lib/theme';
import { useView } from '../../lib/view';
import type { ItemsPerPage, MenuModal } from '../../types';
import { Icon } from '../ui/Icon';
import { ActionRow, GroupHead, OptionRow } from '../ui/Menu';
import { IndexList, Rail } from './Rail';

const STATUS: Record<SyncState['status'], StringKey> = {
  off: 'savedHere',
  syncing: 'syncing',
  synced: 'synced',
  unavailable: 'syncOffline',
  problem: 'syncProblem',
};

/** The time today, the date before. */
function formatMoment(time: number, language: string) {
  if (!time) return '';
  const date = new Date(time);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString(language, { day: '2-digit', month: 'short' });
}

const statusText = (t: Translate, sync: SyncState) =>
  sync.progress ? `${t('syncing')} ${sync.progress.done}/${sync.progress.total}` : t(STATUS[sync.status]);

interface RightRailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  itemsPerPage: ItemsPerPage;
  onItemsPerPage: (n: ItemsPerPage) => void;
  sync: SyncState;
  lastChange: number;
  /** There is a newer version, ready to be opened. */
  updateReady: boolean;
  onOpenModal: (modal: MenuModal) => void;
}

/** Preferences and data. The narrow column has the pages. */
export function RightRail({
  open,
  onOpenChange,
  page,
  pages,
  onPage,
  itemsPerPage,
  onItemsPerPage,
  sync,
  lastChange,
  updateReady,
  onOpenModal,
}: RightRailProps) {
  const { t, language, setLanguage } = useTranslation();
  const view = useView();
  const theme = useThemeChoice();
  const status = statusText(t, sync);

  return (
    <Rail
      side="right"
      open={open}
      onClose={() => onOpenChange(false)}
      label={t('menu')}
      head={
        <>
          <button
            type="button"
            onClick={() => onOpenChange(!open)}
            aria-expanded={open}
            aria-label={t(open ? 'closeMenu' : 'openMenu')}
            className="ds-rail__cell ui-hover"
          >
            <Icon name="close" />
            <span className="ds-rail__lab ml-auto">{t('menu')}</span>
            <Icon name="menu" />
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('sync')}
            title={`${t('sync')}: ${status}`}
            className={`ds-status is-${sync.status} ui-hover`}
          >
            <i className="ds-status__i" aria-hidden="true" />
            <span className="ds-status__t">
              <i aria-hidden="true" />
              <span>{status}</span>
              <time>{formatMoment(lastChange, language)}</time>
            </span>
          </button>
        </>
      }
      index={
        <IndexList
          title={t('pages')}
          items={Array.from({ length: pages }, (_, i) => i + 1)}
          keyOf={(n) => n}
          labelOf={(n) => String(n).padStart(2, '0')}
          nameOf={(n) => t('page', { n })}
          isActive={(n) => n === page}
          onPick={onPage}
          disabled={view !== 'database'}
        >
          {pages > 1 && (
            <div className="ds-index__steps">
              <button
                type="button"
                onClick={() => onPage(page - 1)}
                disabled={page === 1}
                className="ui-hover"
                aria-label={t('previous')}
                title={t('previous')}
              >
                <Icon name="chevron-up" size={16} />
              </button>
              <button
                type="button"
                onClick={() => onPage(page + 1)}
                disabled={page === pages}
                className="ui-hover"
                aria-label={t('next')}
                title={t('next')}
              >
                <Icon name="chevron-down" size={16} />
              </button>
            </div>
          )}
        </IndexList>
      }
    >
      <section className="ds-g">
        <GroupHead n={1} icon="sliders">
          {t('preferences')}
        </GroupHead>
        <OptionRow
          icon="contrast"
          label={t('theme')}
          value={theme}
          options={(['light', 'dark', 'auto'] as const).map((choice) => ({ value: choice, label: t(choice) }))}
          onPick={setTheme}
        />
        <OptionRow
          icon="languages"
          label={t('language')}
          value={language}
          options={[
            { value: 'es', label: 'ES' },
            { value: 'en', label: 'EN' },
          ]}
          onPick={setLanguage}
        />
        <OptionRow<ItemsPerPage>
          icon="list"
          label={t('perPage')}
          value={itemsPerPage}
          options={([24, 48, 96, 'all'] as const).map((n) => ({ value: n, label: n === 'all' ? t('all') : String(n) }))}
          onPick={onItemsPerPage}
        />
      </section>
      <section className="ds-g">
        <GroupHead n={2} icon="database">
          {t('data')}
        </GroupHead>
        {updateReady && <ActionRow icon="refresh" label={t('updateApp')} onClick={applyUpdate} />}
        <ActionRow icon="cloud" label={t('sync')} onClick={() => onOpenModal('sync')} />
        <ActionRow icon="download" label={t('exportData')} onClick={() => onOpenModal('export')} />
        <ActionRow icon="upload" label={t('importData')} onClick={() => onOpenModal('import')} />
        <ActionRow icon="database" label={t('backups')} onClick={() => onOpenModal('backups')} />
        <ActionRow icon="wand" label={t('maintenance')} onClick={() => onOpenModal('maintenance')} />
        <ActionRow icon="chart" label={t('statistics')} onClick={() => onOpenModal('statistics')} />
      </section>
      <section className="ds-g ds-g--end">
        <GroupHead n={3} icon="warning">
          {t('dangerZone')}
        </GroupHead>
        <ActionRow icon="trash" label={t('deleteRead')} onClick={() => onOpenModal('deleteAll')} />
      </section>
    </Rail>
  );
}
