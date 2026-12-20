/**
 * The measured curves in the state of a figure: the lists of numbers a link
 * may round, told from every other list. Only a list standing along an axis —
 * another list of the same length that only rises, or only falls — is one, so
 * coordinates, indexes and anything else a site keeps are never touched.
 */

/** The fewest numbers a list is looked at for being a curve. */
export const MIN_CURVE_LENGTH = 64;

/** A list of numbers of a figure's state, measured along an axis or the axis itself. */
export interface FoundCurve {
  /** The list, the very one the state holds. */
  list: readonly unknown[];
  /** Its numbers, a gap carrying on from the number before it. */
  values: readonly number[];
  /**
   * Where it holds no number — an absorbance where no light came through, say
   * — as the place and the length of each gap, one after the other.
   */
  gaps: number[];
  /** Whether it is an axis: it only rises, or only falls. */
  axis: boolean;
  /** Its lowest value. */
  low: number;
  /** Its highest value. */
  high: number;
  /** Whether every value is a whole number. */
  whole: boolean;
}

/** What a figure's state holds, as far as a link is concerned. */
export interface FoundCurves {
  /** The axes and the curves along them, in the order the state holds them. */
  curves: FoundCurve[];
  /** How many pictures the state names without holding their image. */
  pictures: number;
}

/**
 * Look through the state of a figure.
 * @param state - The state, as JSON writes it.
 * @returns Its curves, and the pictures it names without holding them.
 */
export function findCurves(state: unknown): FoundCurves {
  const lists = new Map<readonly unknown[], FoundCurve>();
  let pictures = 0;
  look(state);
  const measured = new Set<number>();
  for (const { axis, values } of lists.values()) {
    if (axis) measured.add(values.length);
  }
  const curves: FoundCurve[] = [];
  for (const list of lists.values()) {
    if (measured.has(list.values.length)) curves.push(list);
  }
  return { curves, pictures };

  function look(value: unknown): void {
    if (typeof value !== 'object' || value === null) return;
    if (Array.isArray(value)) {
      const list = readList(value);
      if (list !== undefined) {
        lists.set(value, list);
        return;
      }
      for (const item of value) look(item);
      return;
    }
    const record = value as Record<string, unknown>;
    if (record.type === 'picture' && record.src === '') pictures++;
    for (const item of Object.values(record)) look(item);
  }
}

function readList(list: readonly unknown[]): FoundCurve | undefined {
  if (list.length < MIN_CURVE_LENGTH) return undefined;
  const gaps: number[] = [];
  let low = Infinity;
  let high = -Infinity;
  let whole = true;
  let rises = true;
  let falls = true;
  let previous: number | undefined;
  for (let i = 0; i < list.length; i++) {
    const value = list[i];
    if (isGap(value)) {
      if (i > 0 && isGap(list[i - 1])) gaps.push((gaps.pop() ?? 0) + 1);
      else gaps.push(i, 1);
      continue;
    }
    if (typeof value !== 'number') return undefined;
    if (value < low) low = value;
    if (value > high) high = value;
    whole &&= Number.isSafeInteger(value);
    if (previous !== undefined) {
      rises &&= value > previous;
      falls &&= value < previous;
    }
    previous = value;
  }
  if (previous === undefined) return undefined;
  const axis = gaps.length === 0 && (rises || falls);
  const values =
    gaps.length === 0 ? (list as readonly number[]) : withoutGaps(list, low);
  return { list, values, gaps, axis, low, high, whole };
}

// What JSON writes as `null`: no number was measured there.
function isGap(value: unknown): boolean {
  return (
    value === null || (typeof value === 'number' && !Number.isFinite(value))
  );
}

function withoutGaps(list: readonly unknown[], start: number): number[] {
  const values = new Array<number>(list.length).fill(start);
  for (let i = 0; i < list.length; i++) {
    const value = list[i];
    values[i] = isGap(value) ? (values[i - 1] ?? start) : (value as number);
  }
  return values;
}
