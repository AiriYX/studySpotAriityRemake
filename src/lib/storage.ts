/** Browser storage that never throws: private windows can refuse reads and writes. */
export function readJson<T>(storage: Storage, key: string): T | null {
  try {
    return JSON.parse(storage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

export function writeJson(storage: Storage, key: string, value: unknown) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do: the app still works, it just won't remember.
  }
}

export function removeKey(storage: Storage, key: string) {
  try {
    storage.removeItem(key);
  } catch {
    // Same as above.
  }
}
