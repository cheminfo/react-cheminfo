/**
 * A measured curve written with as few points as a tolerance allows: the
 * straight lines joining the points kept pass within the tolerance of every
 * point left out, so a spectrum of 32,000 points takes a few hundred and is
 * read back with all 32,000, each in its place.
 */

/** A curve, as the points kept of it. */
export interface FittedCurve {
  /** How many points the curve has. */
  length: number;
  /** The value the heights are counted from. */
  low: number;
  /** What one unit of height is worth. */
  step: number;
  /** Whether every value is a whole number, and is read back as one. */
  whole: boolean;
  /** Where each point kept stands along the curve, in increasing order. */
  indexes: number[];
  /** The height of each point kept, in whole steps above `low`. */
  heights: number[];
}

/** What a curve is fitted with. */
export interface FitOptions {
  /** The lowest of the values. */
  low: number;
  /** The most a value may be off by. */
  tolerance: number;
  /** Whether every value is a whole number. */
  whole: boolean;
}

// Under a whole unit of tolerance, whole numbers are kept exactly: a point
// left out must fall on the line, rounding aside.
const ON_THE_LINE = 1e-9;

/**
 * Keep the points a curve needs to stay within a tolerance of itself.
 * @param values - The curve, every value finite.
 * @param options - See {@link FitOptions}.
 * @returns The points kept, the first and the last among them.
 */
export function fitCurve(
  values: readonly number[],
  options: FitOptions,
): FittedCurve {
  const curve = emptyCurve(values.length, options);
  const { low, step, whole, indexes, heights } = curve;
  const slack = whole && step === 1 ? ON_THE_LINE : step / 2;
  const last = values.length - 1;
  let anchor = 0;
  let level = keep(0, values[0] ?? 0);
  let lowest = -Infinity;
  let highest = Infinity;
  for (let i = 1; i <= last; i++) {
    const value = values[i] ?? 0;
    const run = i - anchor;
    const under = Math.max(lowest, (value - slack - level) / run);
    const over = Math.min(highest, (value + slack - level) / run);
    if (under <= over) {
      lowest = under;
      highest = over;
      continue;
    }
    level = keep(i - 1, level + ((lowest + highest) / 2) * (run - 1));
    anchor = i - 1;
    lowest = value - slack - level;
    highest = value + slack - level;
  }
  if (last > anchor) {
    keep(last, level + ((lowest + highest) / 2) * (last - anchor));
  }
  return curve;

  function keep(index: number, value: number): number {
    const height = Math.round((value - low) / step);
    indexes.push(index);
    heights.push(height);
    return low + height * step;
  }
}

/**
 * Keep a set number of points of a curve too rough to follow: the lowest and
 * the highest of each stretch, so no peak is lost, at the place each stands.
 * @param values - The curve, every value finite.
 * @param points - How many points to keep, about.
 * @param options - See {@link FitOptions}.
 * @returns The points kept, the first and the last among them.
 */
export function thinCurve(
  values: readonly number[],
  points: number,
  options: FitOptions,
): FittedCurve {
  const curve = emptyCurve(values.length, options);
  const { low, step, indexes, heights } = curve;
  const last = values.length - 1;
  const stretches = Math.max(1, Math.floor(points / 2));
  const size = values.length / stretches;
  keep(0);
  for (let stretch = 0; stretch < stretches; stretch++) {
    const start = Math.floor(stretch * size);
    const end = Math.min(last, Math.floor((stretch + 1) * size) - 1);
    let lowest = start;
    let highest = start;
    for (let i = start; i <= end; i++) {
      const value = values[i] ?? 0;
      if (value < (values[lowest] ?? 0)) lowest = i;
      if (value > (values[highest] ?? 0)) highest = i;
    }
    keep(Math.min(lowest, highest));
    keep(Math.max(lowest, highest));
  }
  keep(last);
  return curve;

  function keep(index: number): void {
    if (index <= (indexes.at(-1) ?? -1)) return;
    indexes.push(index);
    heights.push(Math.round(((values[index] ?? 0) - low) / step));
  }
}

/**
 * Read a curve back, every point in its place.
 * @param curve - The points kept.
 * @returns The values, as many as the curve had.
 */
export function restoreCurve(curve: FittedCurve): number[] {
  const { length, low, step, whole, indexes, heights } = curve;
  const values = new Array<number>(length).fill(0);
  let from = 0;
  let start = low + (heights[0] ?? 0) * step;
  values[0] = start;
  for (let knot = 1; knot < indexes.length; knot++) {
    const to = indexes[knot] ?? 0;
    const end = low + (heights[knot] ?? 0) * step;
    const slope = (end - start) / (to - from);
    for (let i = from + 1; i < to; i++) {
      const value = start + slope * (i - from);
      values[i] = whole ? Math.round(value) : value;
    }
    values[to] = end;
    from = to;
    start = end;
  }
  return values;
}

function emptyCurve(length: number, options: FitOptions): FittedCurve {
  const { tolerance, whole } = options;
  const step = whole
    ? Math.max(1, Math.floor(tolerance))
    : Number(tolerance.toPrecision(4));
  const low = whole ? options.low : Number(options.low.toPrecision(10));
  return { length, low, step, whole, indexes: [], heights: [] };
}
