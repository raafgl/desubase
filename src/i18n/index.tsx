import { createContext, type ReactNode, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { readSetting, writeSetting } from '../lib/storage';
import { type Language, STRINGS, type StringKey } from './strings';

export type { Language, StringKey };

const KEY = 'manga_db_lang';

export type Translate = (key: StringKey, values?: Record<string, string | number>) => string;

interface LanguageValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
}

const LanguageContext = createContext<LanguageValue | null>(null);

const isLanguage = (code: string | null | undefined): code is Language => !!code && code in STRINGS;

/** The one chosen here or, until then, the first the browser asks for that the app speaks. */
function readLanguage(): Language {
  const saved = readSetting(KEY);
  if (isLanguage(saved)) return saved;
  return navigator.languages.map((code) => code.slice(0, 2).toLowerCase()).find(isLanguage) ?? 'es';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState(readLanguage);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setState(next);
    writeSetting(KEY, next);
  }, []);

  const t = useCallback<Translate>(
    (key, values) => STRINGS[language][key].replace(/\{(\w+)\}/g, (match, name) => String(values?.[name] ?? match)),
    [language]
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useTranslation() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useTranslation needs a LanguageProvider');
  return value;
}

/** "1 serie", "12 series". */
/** 1392 -> 1.392. Not for years. */
export const withThousands = (t: Translate, n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, t('thousands'));
export const countSeries = (t: Translate, n: number) => `${withThousands(t, n)} ${t(n === 1 ? 'seriesOne' : 'series')}`;
export const countVolumes = (t: Translate, n: number) =>
  `${withThousands(t, n)} ${t(n === 1 ? 'volumeOne' : 'volumeMany')}`;
