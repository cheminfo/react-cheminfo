/**
 * The measured curves of a figure, taken out of the JSON a link carries and
 * written beside it as a few points each, rounded or thinned as far as an
 * attempt allows; and put back in their place when the link is read.
 */

import type { CurveReader } from './curveBytes.ts';
import { MAX_LINK_POINTS, writeCurve } from './curveBytes.ts';
import type { FittedCurve } from './curveFit.ts';
import { fitCurve, restoreCurve, thinCurve } from './curveFit.ts';
import type { FoundCurve } from './curveSearch.ts';

/** What a link gave up of the figure it carries. */
export interface FigureLinkLoss {
  /**
   * How far a value of a curve may be from the one measured, as a share of the
   * curve's full scale: 0.001 for a thousandth.
   * @default undefined — every value is the one measured
   */
  within?: number;
  /**
   * How many points were kept of the longest curve thinned, and how many it
   * has.
   * @default undefined — every point is there
   */
  points?: { kept: number; of: number };
  /**
   * How many pictures of the figure the link leaves out.
   * @default undefined — none
   */
  pictures?: number;
}

/** How much of the curves one attempt at a link keeps. */
export interface CurveDetail {
  /** How finely heights are told, in parts of the full scale. */
  parts: number;
  /**
   * How many points are kept of a longer curve, about.
   * @default undefined — as many as the curve needs to keep all its points
   */
  points?: number;
}

/** The curves of a figure, as one attempt writes them. */
export interface WrittenCurves {
  /** What stands in the JSON for each list taken out of it. */
  marks: Map<unknown, unknown>;
  /** What the JSON says of each curve, in the order of the bytes. */
  headers: unknown[];
  /** The points of the curves. */
  bytes: number[];
  /** What was given up. */
  loss: FigureLinkLoss;
}

// An axis is told to a millionth of its length, under what any instrument
// records, so it is not counted as a loss.
const AXIS_PARTS = 2 ** 20;
const LINE_TOLERANCE = 1e-7;

const CURVE_MARK = '~curve';
const LINE_MARK = '~line';
const GAPS_MARK = '~gaps';

/**
 * Write the curves of a figure.
 * @param curves - The curves, as `findCurves` finds them.
 * @param detail - How much of them to keep.
 * @returns What takes their place.
 */
export function writeCurves(
  curves: readonly FoundCurve[],
  detail: CurveDetail,
): WrittenCurves {
  const marks = new Map<unknown, unknown>();
  const headers: unknown[] = [];
  const bytes: number[] = [];
  const loss: FigureLinkLoss = {};
  for (const found of curves) {
    const { list, values, gaps, axis, low, high } = found;
    const missing = gaps.length === 0 ? {} : { [GAPS_MARK]: gaps };
    if (isLine(values, (high - low) * LINE_TOLERANCE)) {
      const ends = [values.length, values[0], values.at(-1)];
      marks.set(list, { [LINE_MARK]: ends, ...missing });
      continue;
    }
    const curve = fitted(found, detail);
    marks.set(list, { [CURVE_MARK]: headers.length, ...missing });
    headers.push(writeCurve(curve, bytes));
    if (axis) continue;
    if (!curve.whole || curve.step > 1) loss.within = 1 / detail.parts;
    if (isThinned(values, detail) && values.length > (loss.points?.of ?? 0)) {
      loss.points = { kept: curve.indexes.length, of: values.length };
    }
  }
  return { marks, headers, bytes, loss };
}

/**
 * Read the curves of a link back.
 * @param headers - What the JSON says of them.
 * @param reader - The bytes, at the first of them.
 * @returns Each curve, every point in its place.
 * @throws {Error} When they do not read.
 */
export function readCurves(headers: unknown, reader: CurveReader): number[][] {
  const curves: number[][] = [];
  if (!Array.isArray(headers)) return curves;
  for (const header of headers as unknown[]) {
    curves.push(restoreCurve(reader.readCurve(header)));
  }
  return curves;
}

/**
 * Put the curves back in the state they were taken out of.
 * @param value - The state, as the JSON of the link holds it.
 * @param curves - The curves, as {@link readCurves} reads them.
 * @returns The state, whole.
 * @throws {Error} When it names a curve the link does not hold.
 */
export function withCurves(
  value: unknown,
  curves: readonly number[][],
): unknown {
  if (typeof value !== 'object' || value === null) return value;
  if (Array.isArray(value)) {
    const list = value as unknown[];
    for (let i = 0; i < list.length; i++) list[i] = withCurves(list[i], curves);
    return list;
  }
  const record = value as Record<string, unknown>;
  if (CURVE_MARK in record) {
    const curve = curves[record[CURVE_MARK] as number];
    if (curve === undefined) throw new Error('The link misses a curve.');
    return withGaps(curve, record[GAPS_MARK]);
  }
  if (LINE_MARK in record) {
    return withGaps(readLine(record[LINE_MARK]), record[GAPS_MARK]);
  }
  for (const key of Object.keys(record)) {
    record[key] = withCurves(record[key], curves);
  }
  return record;
}

// The numbers a gap was bridged with are taken out again.
function withGaps(values: number[], gaps: unknown): Array<number | null> {
  if (!Array.isArray(gaps)) return values;
  const list: Array<number | null> = values;
  for (let i = 0; i + 1 < gaps.length; i += 2) {
    const start = Number(gaps[i]);
    const end = Math.min(list.length, start + Number(gaps[i + 1]));
    for (let j = Math.max(0, start); j < end; j++) list[j] = null;
  }
  return list;
}

function fitted(found: FoundCurve, detail: CurveDetail): FittedCurve {
  const { values, axis, low, high, whole } = found;
  const { parts, points = values.length } = detail;
  const tolerance = (high - low) / (axis ? AXIS_PARTS : parts);
  const options = { low, tolerance, whole };
  return !axis && isThinned(values, detail)
    ? thinCurve(values, points, options)
    : fitCurve(values, options);
}

function isThinned(values: readonly number[], detail: CurveDetail): boolean {
  return detail.points !== undefined && values.length > detail.points;
}

// An even axis, or a curve that never moves, is its two ends.
function isLine(values: readonly number[], tolerance: number): boolean {
  const first = values[0] ?? 0;
  const last = values.length - 1;
  const slope = ((values[last] ?? 0) - first) / last;
  for (let i = 0; i <= last; i++) {
    if (Math.abs((values[i] ?? 0) - (first + slope * i)) > tolerance) {
      return false;
    }
  }
  return true;
}

function readLine(ends: unknown): number[] {
  const [length, first, last] = Array.isArray(ends) ? (ends as unknown[]) : [];
  if (
    !Number.isSafeInteger(length) ||
    (length as number) < 2 ||
    (length as number) > MAX_LINK_POINTS ||
    !Number.isFinite(first) ||
    !Number.isFinite(last)
  ) {
    throw new Error('The link holds an axis that does not read.');
  }
  const count = length as number;
  const start = first as number;
  const slope = ((last as number) - start) / (count - 1);
  const values = new Array<number>(count).fill(0);
  for (let i = 0; i < count; i++) values[i] = start + slope * i;
  values[count - 1] = last as number;
  return values;
}
