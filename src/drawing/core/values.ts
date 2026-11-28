/**
 * The checks every value read from a file goes through before it is trusted,
 * and what a control hands back goes through before it is read as one of its
 * choices.
 */

/**
 * The items of an array that parse, the others dropped.
 * @param value - What should be an array.
 * @param parse - The parser of one item.
 * @returns The parsed items.
 */
export function arrayOf<T>(
  value: unknown,
  parse: (item: unknown) => T | undefined,
): T[] {
  const items: T[] = [];
  if (!Array.isArray(value)) return items;
  for (const item of value) {
    const parsed = parse(item);
    if (parsed !== undefined) items.push(parsed);
  }
  return items;
}

/**
 * Whether a value is a plain object.
 * @param value - Anything.
 * @returns True for an object that is not an array.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Whether a value is a finite number.
 * @param value - Anything.
 * @returns True for a number that is neither infinite nor NaN.
 */
export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Whether a value is one of a list of choices: a picker's value, a mode read
 * from a file, narrowed to the choices' type without a cast.
 * @param choices - The values allowed.
 * @param value - Anything.
 * @returns True for a value equal to one of the choices.
 */
export function isOneOf<TChoice extends string | number>(
  choices: readonly TChoice[],
  value: unknown,
): value is TChoice {
  for (const choice of choices) {
    if (choice === value) return true;
  }
  return false;
}

/**
 * Whether a value names one of a record's own keys: a picker built from a
 * record of its choices hands back the key it shows.
 * @param record - The choices, by key.
 * @param value - Anything.
 * @returns True for a string that is one of the record's own keys — never one
 *   it inherits, such as `toString`.
 */
export function isKeyOf<TKey extends string>(
  record: Readonly<Record<TKey, unknown>>,
  value: unknown,
): value is TKey {
  return typeof value === 'string' && Object.hasOwn(record, value);
}
