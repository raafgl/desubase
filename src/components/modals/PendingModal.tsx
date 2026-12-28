import { useTranslation } from '../../i18n';
import { awardName, genreName, STATUS_NAMES } from '../../lib/pending';
import type { PendingSeries } from '../../types';
import { Icon } from '../ui/Icon';
import { Fact, SeriesSheet, type SeriesSheetProps, SheetNotes } from './SeriesSheet';

interface PendingModalProps extends SeriesSheetProps {
  series: PendingSeries;
  dropped: boolean;
  onBegin: () => void;
  onRead: () => void;
  onDrop: () => void;
  onRecover: () => void;
  onEdit: () => void;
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
          <Fact name={t('volumes')}>{series.volumes || t('noVolumes')}</Fact>
          <Fact name={t('statusInJapan')}>{t(STATUS_NAMES[series.status])}</Fact>
          <Fact name={t('publicationYear')}>{series.year || undefined}</Fact>
          <Fact name={t('demography')}>{series.demography}</Fact>
          <Fact name={t('licenseEs')}>{series.licenseEs ?? t('licenseNone')}</Fact>
          <Fact name={t('licenseEn')}>{series.licenseEn ?? t('licenseNone')}</Fact>
          <Fact name={t('publisher')}>{series.publisher}</Fact>
          <Fact name="MangaDex">{t(series.mangadex ? 'mangadexChapters' : 'mangadexNo')}</Fact>
        </>
      }
      footer={
        <>
          <button type="button" onClick={onBegin} className={dropped ? 'ui-hover' : 'is-main'}>
            <Icon name="book" />
            {t('beginReading')}
          </button>
          <button type="button" onClick={onRead} className="ui-hover">
            <Icon name="check" />
            {t('alreadyRead')}
          </button>
          <button type="button" onClick={dropped ? onRecover : onDrop} className={dropped ? 'is-main' : 'ui-hover'}>
            <Icon name={dropped ? 'restore' : 'close'} />
            {t(dropped ? 'recover' : 'drop')}
          </button>
        </>
      }
    >
      {genres && (
        <SheetNotes title={t('genres')}>{genres.map((genre) => genreName(genre, language)).join(', ')}</SheetNotes>
      )}
      {otherTitles.length > 0 && <SheetNotes title={t('otherTitles')}>{otherTitles.join('\n')}</SheetNotes>}
      {awards && (
        <SheetNotes title={t('awards')}>{awards.map((award) => awardName(award, language)).join('\n')}</SheetNotes>
      )}
      <div className="ds-detail__notes ds-detail__links">
        <button type="button" onClick={onEdit} className="ds-link">
          {t('editFacts')}
        </button>
        {onDelete && (
          <button type="button" onClick={onDelete} className="ds-link">
            {t('delete')}
          </button>
        )}
        {url && (
          <a href={url} target="_blank" rel="noopener noreferrer" className="ds-link">
            {t('seeOnMangaUpdates')}
          </a>
        )}
      </div>
    </SeriesSheet>
  );
}
