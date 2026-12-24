import { createContext, type ReactNode, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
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

function readLanguage(): Language {
  try {
    return localStorage.getItem(KEY) === 'es' ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState(readLanguage);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private browsing: the choice lasts for this visit */
    }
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
export const countSeries = (t: Translate, n: number) => `${n} ${t(n === 1 ? 'seriesOne' : 'series')}`;
export const countVolumes = (t: Translate, n: number) => `${n} ${t(n === 1 ? 'volumeOne' : 'volumeMany')}`;
