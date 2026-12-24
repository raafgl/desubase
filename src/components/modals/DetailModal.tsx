import { useTranslation } from '../../i18n';
import { Icon } from '../ui/Icon';
import { Fact, SeriesSheet, type SeriesSheetProps, SheetNotes } from './SeriesSheet';

interface DetailModalProps extends SeriesSheetProps {
  onEdit: () => void;
  onDelete: () => void;
  onPublisher: (publisher: string) => void;
  onYear: (year: number) => void;
}

export function DetailModal({ onEdit, onDelete, onPublisher, onYear, ...sheet }: DetailModalProps) {
  const { t } = useTranslation();
  const { volumes, score, readingYear, demography, publisher, notes } = sheet.manga;
  return (
    <SeriesSheet
      {...sheet}
      badge={
        <span className="ds-score">
          <Icon name="star" size={16} />
          {Math.round(score)} / 10
        </span>
      }
      cells={
        <>
          <Fact name={t('volumes')}>{String(volumes)}</Fact>
          <Fact name={t('readingYear')}>
            <button
              type="button"
              onClick={() => onYear(readingYear)}
              className="ds-link"
              title={t('filterBy', { name: readingYear })}
            >
              {readingYear}
            </button>
          </Fact>
          <Fact name={t('demography')}>{demography}</Fact>
          <Fact name={t('publisher')}>
            {publisher && (
              <button
                type="button"
                onClick={() => onPublisher(publisher)}
                className="ds-link"
                title={t('filterBy', { name: publisher })}
              >
                {publisher}
              </button>
            )}
          </Fact>
        </>
      }
      footer={
        <>
          <button type="button" onClick={onEdit} className="ui-hover">
            <Icon name="pen" />
            {t('edit')}
          </button>
          <button type="button" onClick={onDelete} className="ui-hover">
            <Icon name="trash" />
            {t('delete')}
          </button>
        </>
      }
    >
      {notes && <SheetNotes title={t('notes')}>{notes}</SheetNotes>}
    </SeriesSheet>
  );
}
