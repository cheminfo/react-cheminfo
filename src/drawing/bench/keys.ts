/**
 * The keys that act on what is selected: one table that the key handler and
 * the Hints panel both read, so a key is never shown apart from what it does.
 * What a site's table holds is its own; the shape of an entry and the
 * questions asked of it are the same on every bench.
 */

/** A key of the bench. */
export interface BenchKey {
  /** The values of `KeyboardEvent.key` it answers to, in lower case. */
  keys: readonly string[];
  /** Its caps, as the Hints panel shows them. */
  caps: readonly string[];
}

/** Of the keys that turn, the one that turns clockwise. */
export const CLOCKWISE_KEY = 'arrowright';

/** The cap of Shift, before the key or the click it changes. */
export const SHIFT_CAP = '⇧';

/**
 * Whether a key is one of the bench's.
 * @param entry - The bench's key.
 * @param key - `KeyboardEvent.key`, in any case.
 * @returns Whether the key answers to it.
 */
export function isBenchKey(entry: BenchKey, key: string): boolean {
  return entry.keys.includes(key.toLowerCase());
}
