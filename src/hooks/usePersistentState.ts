import { useCallback, useState } from 'react';
import { readSetting, writeSetting } from '../lib/storage';

/** State remembered in this browser. `parse` turns the saved text, or null, into a valid value. */
export function usePersistentState<T extends string | number>(key: string, parse: (saved: string | null) => T) {
  const [value, setValue] = useState(() => parse(readSetting(key)));
  const save = useCallback(
    (next: T) => {
      setValue(next);
      writeSetting(key, String(next));
    },
    [key]
  );
  return [value, save] as const;
}
