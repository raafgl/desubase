import { useCallback, useState } from 'react';
import { checkForm, type FieldName, type FormErrors, type FormValues } from '../../lib/mangaForm';

/** In the order they appear, to take the person to the first one. */
const ORDER: FieldName[] = [
  'title',
  'authors',
  'publisher',
  'volumes',
  'score',
  'demography',
  'readingYear',
  'publicationYear',
];

export function useMangaForm(initial: () => FormValues) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FormErrors>({});

  const set = useCallback((name: FieldName, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors(({ [name]: _solved, ...rest }) => rest);
  }, []);

  /** The values ready to save, or null after pointing at the first thing to correct. */
  const submit = (): FormValues | null => {
    const found = checkForm(values);
    setErrors(found);
    const first = ORDER.find((name) => found[name]);
    if (first) {
      document.getElementById(fieldId(first))?.focus();
      return null;
    }
    return values;
  };

  return { values, errors, set, submit, reset: setValues };
}

export const fieldId = (name: FieldName) => `field-${name}`;
