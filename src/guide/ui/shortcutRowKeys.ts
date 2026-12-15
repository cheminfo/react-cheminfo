import type { ReactNode } from 'react';

/**
 * A key for each line of a list of keys, unique in the list: the keys and
 * the words they act with, then the line's position when two lines still say
 * the same — two gestures may share a key, Double-click on one thing and on
 * another.
 * @param rows - The lines.
 * @returns One key per line, in order.
 */
export function shortcutRowKeys(
  rows: ReadonlyArray<{ keys: readonly string[]; label: ReactNode }>,
): string[] {
  const seen = new Set<string>();
  const keys = new Array<string>(rows.length);
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    if (!row) continue;
    const label = typeof row.label === 'string' ? row.label : '';
    let key = `${row.keys.join(' ')} ${label}`;
    if (seen.has(key)) key = `${key} ${index}`;
    seen.add(key);
    keys[index] = key;
  }
  return keys;
}
