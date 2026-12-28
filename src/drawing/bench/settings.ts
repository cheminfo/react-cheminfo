/**
 * The settings of a whole bench, as the site declares them: what its
 * simulation does everywhere rather than at one piece.
 */

import { keptValue } from './bench.ts';
import type { Bench, ParameterBounds } from './types.ts';

/**
 * Set one setting of the whole bench, kept within what it allows.
 * @param bench - The bench.
 * @param specs - The settings the site declares.
 * @param key - The setting.
 * @param value - What it is set to.
 * @returns The bench, the same one when nothing changed.
 */
export function setBenchSetting<K extends string>(
  bench: Bench<K>,
  specs: readonly ParameterBounds[],
  key: string,
  value: number,
): Bench<K> {
  const parameter = specOf(specs, key);
  if (!parameter || !Number.isFinite(value)) return bench;
  const kept = keptValue(parameter, value);
  if (bench.settings?.[key] === kept) return bench;
  return { ...bench, settings: { ...bench.settings, [key]: kept } };
}

/**
 * One setting of the whole bench, or the value it starts from.
 * @param bench - The bench.
 * @param specs - The settings the site declares.
 * @param key - The setting.
 * @returns Its value, 0 for a setting the site does not declare.
 */
export function benchSetting(
  bench: Bench,
  specs: readonly ParameterBounds[],
  key: string,
): number {
  const stored = bench.settings?.[key];
  if (stored !== undefined && Number.isFinite(stored)) return stored;
  return specOf(specs, key)?.initial ?? 0;
}

function specOf(
  specs: readonly ParameterBounds[],
  key: string,
): ParameterBounds | undefined {
  for (const spec of specs) {
    if (spec.key === key) return spec;
  }
  return undefined;
}
