import { useTranslation } from '../../i18n';
import { awardName, genreName, STATUS_NAMES } from '../../lib/pending';
import type { PendingSeries } from '../../types';
import { Icon, SHELF_ICONS } from '../ui/Icon';
import { ActionRow } from '../ui/Menu';
import { Fact, SeriesSheet, type SeriesSheetProps, SheetNotes } from './SeriesSheet';

interface PendingModalProps extends SeriesSheetProps {
  series: PendingSeries;
  dropped: boolean;
  onBegin: () => void;
  onRead: () => void;
  onDrop: () => void;
  onRecover: () => void;
  onEdit: (field?: 'demography' | 'publisher') => void;
  /** Only for the ones added in the app. */
  onDelete?: () => void;
}

export function PendingModal({
  series,
  dropped,
  onBegin,
  onRead,
  onDrop,
  onRecover,
  onEdit,
  onDelete,
  ...sheet
}: PendingModalProps) {
  const { t, language } = useTranslation();
  const { title, titleEs, titleEn, romaji, genres, awards, url } = series;
  const otherTitles = [...new Set([titleEs, titleEn, romaji])].filter((name) => name && name !== title);
  return (
    <SeriesSheet
      {...sheet}
      cells={
        <>
          <Fact icon="volumes" name={t('volumes')}>
            {series.volumes || t('noVolumes')}
          </Fact>
          <Fact icon="status" name={t('statusInJapan')}>
            {t(STATUS_NAMES[series.status])}
          </Fact>
          <Fact icon="publicationYear" name={t('publicationYear')}>
            {series.year || undefined}
          </Fact>
          <Fact icon="demography" name={t('demography')} onFill={() => onEdit('demography')}>
            {series.demography}
          </Fact>
          <Fact icon="licenseEs" name={t('licenseEs')}>
            {series.licenseEs ?? t('licenseNone')}
          </Fact>
          <Fact icon="licenseEn" name={t('licenseEn')}>
            {series.licenseEn ?? t('licenseNone')}
          </Fact>
          <Fact icon="publisher" name={t('publisher')} onFill={() => onEdit('publisher')}>
            {series.publisher}
          </Fact>
          <Fact icon="mangadex" name="MangaDex">
            {t(series.mangadex ? 'mangadexChapters' : 'mangadexNo')}
          </Fact>
        </>
      }
      footer={
        <>
          <button type="button" onClick={onBegin} className={dropped ? 'ui-hover' : 'is-main'}>
            <Icon name={SHELF_ICONS.shelfReading} />
            {t('beginReading')}
          </button>
          <button type="button" onClick={onRead} className="ui-hover">
            <Icon name={SHELF_ICONS.shelfRead} />
            {t('alreadyRead')}
          </button>
          <button type="button" onClick={dropped ? onRecover : onDrop} className={dropped ? 'is-main' : 'ui-hover'}>
            <Icon name={dropped ? 'restore' : SHELF_ICONS.shelfDropped} />
            {t(dropped ? 'recover' : 'drop')}
          </button>
        </>
      }
    >
      <div className="ds-acts">
        <ActionRow icon="pen" label={t('editFacts')} onClick={() => onEdit()} />
        {onDelete && <ActionRow icon="trash" label={t('delete')} onClick={onDelete} />}
        {url && <ActionRow icon="globe" label={t('seeOnMangaUpdates')} href={url} />}
      </div>
      {genres && (
        <SheetNotes icon="genres" title={t('genres')}>
          {genres.map((genre) => genreName(genre, language)).join(', ')}
        </SheetNotes>
      )}
      {otherTitles.length > 0 && (
        <SheetNotes icon="otherTitles" title={t('otherTitles')}>
          {otherTitles.join('\n')}
        </SheetNotes>
      )}
      {awards && (
        <SheetNotes icon="awards" title={t('awards')}>
          {awards.map((award) => awardName(award, language)).join('\n')}
        </SheetNotes>
      )}
    </SeriesSheet>
  );
}
