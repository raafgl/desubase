import { emptyForm, type FormValues, sameForm } from '../lib/mangaForm';
import { prepareCovers } from './covers';
import { clearMeta, getMeta, setMeta } from './db';

/** The series being written in "Add". It survives changing section and reloading the page. */
let draft: FormValues | null = null;
let timer = 0;

export const readDraft = () => draft ?? emptyForm();

export async function loadDraft() {
  draft = (await getMeta<FormValues>('draft')) ?? null;
  if (draft) await prepareCovers([draft]);
}

export function keepDraft(values: FormValues) {
  clearTimeout(timer);
  if (sameForm(values, emptyForm())) {
    if (draft) clearDraft();
    return;
  }
  draft = values;
  timer = window.setTimeout(() => void setMeta('draft', values).catch(() => {}), 400);
}

export function clearDraft() {
  clearTimeout(timer);
  draft = null;
  void clearMeta('draft').catch(() => {});
}
