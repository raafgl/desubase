import { type Language, useTranslation } from '../../i18n';
import { STATUS_NAMES } from '../../lib/pending';
import type { PendingSeries, Progress } from '../../types';
import { Icon } from '../ui/Icon';
import { ChapterField } from './ChapterField';
import { Fact, SeriesSheet, type SeriesSheetProps, SheetNotes } from './SeriesSheet';

interface ReadingModalProps extends SeriesSheetProps {
  series: PendingSeries;
  progress: Progress;
  onUpToDate: () => void;
  onChapter: (chapter: string) => void;
  onFinish: () => void;
  onReturn: () => void;
  onEdit: () => void;
  /** Only for the ones added in the app. */
  onDelete?: () => void;
}

const LOCALES: Record<Language, string> = { es: 'es-ES', en: 'en-GB' };
const formatDay = (day: string, language: Language) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(LOCALES[language], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export function ReadingModal({
  series,
  progress,
  onUpToDate,
  onChapter,
  onFinish,
  onReturn,
  onEdit,
  onDelete,
  ...sheet
}: ReadingModalProps) {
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
          <Fact name={t('readUpTo')}>
            <ChapterField key={`${series.id}-${seen}`} seen={seen} onChange={onChapter} />
          </Fact>
          <Fact name={t('volumes')}>{series.volumes ? String(series.volumes) : t('noVolumes')}</Fact>
          <Fact name={t('statusInJapan')}>{t(STATUS_NAMES[series.status])}</Fact>
          <Fact name={t('publicationYear')}>{series.year || undefined}</Fact>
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
      <div className="ds-detail__notes ds-detail__links">
        <button type="button" onClick={onEdit} className="ds-link">
          {t('editFacts')}
        </button>
        <button type="button" onClick={onReturn} className="ds-link">
          {t('returnToPending')}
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
