import { type Language, useTranslation } from '../../i18n';
import { STATUS_NAMES } from '../../lib/pending';
import type { PendingSeries, Progress } from '../../types';
import { Icon, SHELF_ICONS } from '../ui/Icon';
import { ActionRow } from '../ui/Menu';
import { ChapterField } from './ChapterField';
import { Fact, SeriesSheet, type SeriesSheetProps, SheetNotes } from './SeriesSheet';

interface ReadingModalProps extends SeriesSheetProps {
  series: PendingSeries;
  progress: Progress;
  onUpToDate: () => void;
  onChapter: (chapter: string) => void;
  onFinish: () => void;
  onReturn: () => void;
  onEdit: (field?: 'demography' | 'publisher') => void;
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
          <Fact icon="lastChapter" name={t('lastChapter')}>
            {chapter}
          </Fact>
          <Fact icon="chapterDate" name={t('chapterDate')}>
            {chapterDate && formatDay(chapterDate, language)}
          </Fact>
          <Fact icon="readUpTo" name={t('readUpTo')}>
            <ChapterField key={`${series.id}-${seen}`} seen={seen} onChange={onChapter} />
          </Fact>
          <Fact icon="volumes" name={t('volumes')}>
            {series.volumes ? String(series.volumes) : t('noVolumes')}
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
          <Fact icon="publisher" name={t('publisher')} onFill={() => onEdit('publisher')}>
            {series.publisher}
          </Fact>
        </>
      }
      footer={
        <>
          <button
            type="button"
            onClick={onUpToDate}
            disabled={upToDate || !chapter}
            className={upToDate || !chapter ? 'ui-hover' : 'is-main'}
          >
            <Icon name="check" />
            {t(upToDate ? 'isUpToDate' : 'upToDate')}
          </button>
          <button type="button" onClick={onFinish} className="ui-hover">
            <Icon name={SHELF_ICONS.shelfRead} />
            {t('finishedReading')}
          </button>
        </>
      }
    >
      <div className="ds-acts">
        {chapterUrl && <ActionRow icon="book" label={t('readChapter', { n: chapter ?? '' })} href={chapterUrl} />}
        <ActionRow icon="pen" label={t('editFacts')} onClick={() => onEdit()} />
        <ActionRow icon="undo" label={t('returnToPending')} onClick={onReturn} />
        {onDelete && <ActionRow icon="trash" label={t('delete')} onClick={onDelete} />}
        {url && <ActionRow icon="globe" label={t('seeOnMangaUpdates')} href={url} />}
      </div>
      {romaji && (
        <SheetNotes icon="otherTitles" title={t('otherTitles')}>
          {romaji}
        </SheetNotes>
      )}
    </SeriesSheet>
  );
}
