type Storage = 'local' | 'session';
const storageOf = (name: Storage) => (name === 'local' ? localStorage : sessionStorage);

/** Browser storage that never throws: in private browsing the value simply lasts for this visit. */
export function readSetting(key: string, storage: Storage = 'local') {
  try {
    return storageOf(storage).getItem(key);
  } catch {
    return null;
  }
}

export function writeSetting(key: string, value: string, storage: Storage = 'local') {
  try {
    storageOf(storage).setItem(key, value);
  } catch {
    /* nothing to do */
  }
}
