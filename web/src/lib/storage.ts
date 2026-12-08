export const browserStorage = () => localStorage;

/** Runs `op` against a storage, returning `fallback` if the storage is unavailable, full or holds unreadable data. */
export function withStorage<S, T>(open: () => S, fallback: T, op: (storage: S) => T): T {
  try {
    return op(open());
  } catch {
    return fallback;
  }
}
