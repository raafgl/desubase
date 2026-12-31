import type { ReactNode } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { type StringKey, useTranslation } from '../../i18n';
import { type FieldName, LAST_YEAR } from '../../lib/mangaForm';
import { GENRES, genreCalled, genreName, pendingOf, STATUS_NAMES } from '../../lib/pending';
import { sameTitle, splitAuthors, uniqueSorted } from '../../lib/text';
import { DEMOGRAPHIES, type Manga, type PendingSeries } from '../../types';
import { FACT_ICONS, type FactName, Icon } from '../ui/Icon';
import { CoverField } from './CoverField';
import { AuthorsInput, PublisherInput } from './NameInputs';
import { fieldId, type useMangaForm } from './useMangaForm';

interface FieldProps {
  name: FieldName & FactName;
  label: string;
  /** Its place in the columns. */
  className?: string;
  required?: boolean;
  error?: StringKey;
  children: ReactNode;
}

const STATUSES: PendingSeries['status'][] = ['ongoing', 'finished', 'hiatus', 'cancelled'];

const errorId = (name: FieldName) => `${fieldId(name)}-error`;

function Field({ name, label, className = '', required = true, error, children }: FieldProps) {
  const { t } = useTranslation();
  return (
    <div className={`ds-f ${className} ${error ? 'is-wrong' : ''}`}>
      <label htmlFor={fieldId(name)}>
        <Icon name={FACT_ICONS[name]} size={20} />
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && (
        <p id={errorId(name)} role="alert" className="ds-hint">
          {t(error, { max: LAST_YEAR })}
        </p>
      )}
    </div>
  );
}

interface MangaFormProps {
  id: string;
  form: ReturnType<typeof useMangaForm>;
  onSubmit: () => void;
  mangas: Manga[];
  /** The series being edited. */
  editingId?: string;
  /** The link that fills them in, when it goes with the fields. */
  children?: ReactNode;
}

/** The form of "Add" and of "Edit". */
export function MangaForm({ id, form, onSubmit, mangas, editingId, children }: MangaFormProps) {
  const { t, language } = useTranslation();
  const { values, errors, set } = form;
  const isNarrow = useMediaQuery('(max-width: 767px)');
  const isRead = values.shelf === 'read';
  const publishers = uniqueSorted(mangas.map((manga) => manga.publisher));
  const authors = uniqueSorted(mangas.flatMap((manga) => splitAuthors(manga.authors)));
  // Neither the one being edited nor the one that is moving to the collection is a duplicate of itself.
  const itself = [editingId, values.pendingId];
  const duplicate =
    values.title.trim() && mangas.find((manga) => !itself.includes(manga.id) && sameTitle(manga.title, values.title));

  const props = (name: FieldName) => ({
    id: fieldId(name),
    value: values[name],
    'aria-required': true,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? errorId(name) : undefined,
  });
  const nameProps = (name: FieldName) => ({
    id: fieldId(name),
    value: values[name],
    onChange: (value: string) => set(name, value),
    invalid: !!errors[name],
    describedBy: errors[name] ? errorId(name) : undefined,
  });
  const digits = (text: string, length: number) => text.replace(/\D/g, '').slice(0, length);
  const stepYear = (step: number) =>
    set('readingYear', String(Math.min(LAST_YEAR, Math.max(1900, (Number(values.readingYear) || LAST_YEAR) + step))));

  return (
    <form
      id={id}
      className="ds-formbox"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="ds-form">
        {/* On a phone, what fills in the rest is the first thing. */}
        {isNarrow && children}
        <CoverField value={values.coverImage} onChange={(coverImage) => set('coverImage', coverImage)} />
        <div className="ds-form__grid">
          {!isNarrow && children}
          <Field name="title" label={t('title')} className="ds-f--title ds-f--full ds-f--end" error={errors.title}>
            <input
              type="text"
              {...props('title')}
              onChange={(event) => set('title', event.target.value)}
              placeholder={t('exampleTitle')}
              autoComplete="off"
            />
            {duplicate && (
              <p role="status" className="ds-hint">
                {t(pendingOf(duplicate) ? 'duplicatePending' : 'duplicate', {
                  name: [duplicate.title, duplicate.authors, duplicate.readingYear || duplicate.publicationYear]
                    .filter(Boolean)
                    .join(' · '),
                })}
              </p>
            )}
          </Field>
          <Field name="authors" label={t('authors')} className="ds-f--half" error={errors.authors}>
            <AuthorsInput {...nameProps('authors')} options={authors} placeholder={t('exampleAuthor')} />
          </Field>
          <Field
            name="publisher"
            label={t('publisher')}
            className="ds-f--half ds-f--end"
            required={isRead}
            error={errors.publisher}
          >
            <PublisherInput {...nameProps('publisher')} options={publishers} placeholder={t('examplePublisher')} />
          </Field>
          <Field name="volumes" label={t('volumes')} required={isRead} error={errors.volumes}>
            <input
              type="text"
              inputMode="numeric"
              {...props('volumes')}
              onChange={(event) => set('volumes', digits(event.target.value, 4))}
              placeholder="18"
              autoComplete="off"
            />
          </Field>
          {!isRead && (
            <Field name="status" label={t('statusInJapan')} className="ds-f--second" required={false}>
              <div className="ds-pickone">
                <select
                  id={fieldId('status')}
                  value={values.status}
                  onChange={(event) => set('status', event.target.value)}
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {t(STATUS_NAMES[status])}
                    </option>
                  ))}
                </select>
                <Icon name="chevron-down" />
              </div>
            </Field>
          )}
          {isRead && (
            <Field name="score" label={t('score')} className="ds-f--second" error={errors.score}>
              <div className="ds-pickone">
                <select {...props('score')} onChange={(event) => set('score', event.target.value)}>
                  <option value="" disabled>
                    {t('chooseScore')}
                  </option>
                  {Array.from({ length: 11 }, (_, i) => (
                    <option key={i}>{10 - i}</option>
                  ))}
                </select>
                <Icon name="chevron-down" />
              </div>
            </Field>
          )}
          <Field name="demography" label={t('demography')} required={isRead} error={errors.demography}>
            <div className="ds-pickone">
              <select {...props('demography')} onChange={(event) => set('demography', event.target.value)}>
                <option value="" disabled={isRead}>
                  {isRead ? t('chooseDemography') : '—'}
                </option>
                {/* An imported series may have one that is not in the usual list. */}
                {[...new Set([...DEMOGRAPHIES, values.demography].filter(Boolean))].map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
              <Icon name="chevron-down" />
            </div>
          </Field>
          {isRead ? (
            <>
              <Field name="readingYear" label={t('readIn')} className="ds-f--end" error={errors.readingYear}>
                <div className="ds-year">
                  <input
                    type="text"
                    inputMode="numeric"
                    {...props('readingYear')}
                    onChange={(event) => set('readingYear', digits(event.target.value, 4))}
                    placeholder={String(new Date().getFullYear())}
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => stepYear(-1)}
                    className="ds-step ui-hover"
                    aria-label={t('previousYear')}
                  >
                    <Icon name="minus" size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepYear(1)}
                    className="ds-step ui-hover"
                    aria-label={t('nextYear')}
                  >
                    <Icon name="plus" size={16} />
                  </button>
                </div>
              </Field>
              <Field
                name="notes"
                label={t('notes')}
                className="ds-f--notes ds-f--full ds-f--end ds-f--last"
                required={false}
              >
                <textarea
                  id={fieldId('notes')}
                  rows={4}
                  value={values.notes}
                  onChange={(event) => set('notes', event.target.value)}
                  placeholder={t('exampleNotes')}
                />
              </Field>
            </>
          ) : (
            <>
              <Field
                name="publicationYear"
                label={t('published')}
                className="ds-f--end"
                required={false}
                error={errors.publicationYear}
              >
                <input
                  type="text"
                  inputMode="numeric"
                  {...props('publicationYear')}
                  aria-required={false}
                  onChange={(event) => set('publicationYear', digits(event.target.value, 4))}
                  placeholder="1994"
                  autoComplete="off"
                />
              </Field>
              {(['licenseEs', 'licenseEn'] as const).map((name) => (
                <Field
                  key={name}
                  name={name}
                  label={t(name)}
                  className={`ds-f--license ds-f--last ${name === 'licenseEn' ? 'ds-f--second' : ''}`}
                  required={false}
                >
                  <input
                    type="text"
                    {...props(name)}
                    aria-required={false}
                    onChange={(event) => set(name, event.target.value)}
                    placeholder={t('licenseNone')}
                    autoComplete="off"
                  />
                </Field>
              ))}
              <Field
                name="genres"
                label={t('genres')}
                className="ds-f--genres ds-f--half ds-f--end ds-f--last"
                required={false}
              >
                <AuthorsInput
                  {...nameProps('genres')}
                  value={splitAuthors(values.genres)
                    .map((genre) => genreName(genre, language))
                    .join(', ')}
                  onChange={(names) =>
                    set(
                      'genres',
                      splitAuthors(names)
                        .map((name) => genreCalled(name, language))
                        .join(', ')
                    )
                  }
                  options={GENRES.map((genre) => genreName(genre, language))}
                  placeholder={t('exampleGenre')}
                  label={t('genres')}
                />
              </Field>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
