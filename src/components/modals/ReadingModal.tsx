import { type Language, useTranslation } from '../../i18n';
import type { PendingSeries, Progress } from '../../types';
import { Icon } from '../ui/Icon';
import { STATUS } from './PendingModal';
import { Fact, SeriesSheet, type SeriesSheetProps, SheetNotes } from './SeriesSheet';

interface ReadingModalProps extends SeriesSheetProps {
  series: PendingSeries;
  progress: Progress;
  onUpToDate: () => void;
  onFinish: () => void;
  /** Only for a series that came from the ones still to read. */
  onReturn?: () => void;
}

const LOCALES: Record<Language, string> = { es: 'es-ES', en: 'en-GB' };
const formatDay = (day: string, language: Language) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(LOCALES[language], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export function ReadingModal({ series, progress, onUpToDate, onFinish, onReturn, ...sheet }: ReadingModalProps) {
  const { t, language } = useTranslation();
  const { chapter, chapterDate, chapterUrl, romaji, url } = series;
  const { seen, fresh } = progress;
  const upToDate = seen !== undefined && !fresh;
  return (
    <SeriesSheet
      {...sheet}
      badge={fresh > 0 && <div className="ds-badge">{t(fresh === 1 ? 'freshOne' : 'freshMany', { n: fresh })}</div>}
      cells={
        <>
          <Fact name={t('lastChapter')}>{chapter}</Fact>
          <Fact name={t('chapterDate')}>{chapterDate && formatDay(chapterDate, language)}</Fact>
          <Fact name={t('readUpTo')}>{seen}</Fact>
          <Fact name={t('volumes')}>{series.volumes ? String(series.volumes) : t('noVolumes')}</Fact>
          <Fact name={t('statusInJapan')}>{t(STATUS[series.status])}</Fact>
          <Fact name={t('publicationYear')}>{series.year}</Fact>
          <Fact name={t('demography')}>{series.demography}</Fact>
          <Fact name={t('publisher')}>{series.publisher}</Fact>
        </>
      }
      footer={
        <>
          <button type="button" onClick={onUpToDate} disabled={upToDate || !chapter} className="ui-hover">
            <Icon name="check" />
            {t(upToDate ? 'isUpToDate' : 'upToDate')}
          </button>
          <button type="button" onClick={onFinish} className="ui-hover">
            <Icon name="star" />
            {t('finishedReading')}
          </button>
        </>
      }
    >
      {romaji && <SheetNotes title={t('otherTitles')}>{romaji}</SheetNotes>}
      {chapterUrl && (
        <div className="ds-detail__notes">
          <a href={chapterUrl} target="_blank" rel="noopener noreferrer" className="ds-link">
            {t('readChapter', { n: chapter ?? '' })}
          </a>
        </div>
      )}
      {url && (
        <div className="ds-detail__notes">
          <a href={url} target="_blank" rel="noopener noreferrer" className="ds-link">
            {t('seeOnMangaUpdates')}
          </a>
        </div>
      )}
      {onReturn && (
        <div className="ds-detail__notes">
          <button type="button" onClick={onReturn} className="ds-link">
            {t('returnToPending')}
          </button>
        </div>
      )}
    </SeriesSheet>
  );
}
