/**
 * The points kept of a curve, written as the few bytes a link carries: each
 * place and each height told from the one before, small numbers in one byte.
 */

import type { FittedCurve } from './curveFit.ts';

/**
 * What the JSON of a link says of a curve, its points being in the bytes: how
 * many it has, the value heights are counted from, what a unit of height is
 * worth, whether the values are whole numbers (1 or 0), and how many points
 * are kept.
 */
export type CurveHeader = [
  length: number,
  low: number,
  step: number,
  whole: 0 | 1,
  kept: number,
];

/** The most points the curves of one link may be read back with. */
export const MAX_LINK_POINTS = 4 * 1024 * 1024;

const CONTINUES = 128;

/**
 * Write the points of a curve.
 * @param curve - The curve.
 * @param bytes - What is written so far, which they are added to.
 * @returns What the JSON says of it.
 */
export function writeCurve(curve: FittedCurve, bytes: number[]): CurveHeader {
  const { length, low, step, whole, indexes, heights } = curve;
  for (let i = 1; i < indexes.length; i++) {
    writeNumber((indexes[i] ?? 0) - (indexes[i - 1] ?? 0) - 1, bytes);
  }
  let previous = 0;
  for (let i = 0; i < heights.length; i++) {
    const height = heights[i] ?? 0;
    const change = height - previous;
    writeNumber(change < 0 ? -2 * change - 1 : 2 * change, bytes);
    previous = height;
  }
  return [length, low, step, whole ? 1 : 0, indexes.length];
}

/**
 * Write a whole number from 0, seven bits to a byte.
 * @param value - The number.
 * @param bytes - What is written so far, which it is added to.
 */
export function writeNumber(value: number, bytes: number[]): void {
  let rest = value;
  while (rest >= CONTINUES) {
    bytes.push((rest % CONTINUES) + CONTINUES);
    rest = Math.floor(rest / CONTINUES);
  }
  bytes.push(rest);
}

/** Reads what {@link writeCurve} and {@link writeNumber} wrote, in order. */
export class CurveReader {
  readonly #bytes: Uint8Array;
  #offset: number;
  #points = 0;

  /**
   * Read bytes from their start.
   * @param bytes - The bytes.
   */
  public constructor(bytes: Uint8Array) {
    this.#bytes = bytes;
    this.#offset = 0;
  }

  /**
   * Read a whole number.
   * @returns The number.
   * @throws {Error} When the bytes end, or it is past what a number holds.
   */
  public readNumber(): number {
    let value = 0;
    let unit = 1;
    for (;;) {
      const byte = this.#bytes[this.#offset++];
      if (byte === undefined) throw new Error('The link ends too early.');
      value += (byte % CONTINUES) * unit;
      if (!Number.isSafeInteger(value)) {
        throw new Error('The link holds a number too large.');
      }
      if (byte < CONTINUES) return value;
      unit *= CONTINUES;
    }
  }

  /**
   * Read bytes as they stand.
   * @param length - How many.
   * @returns The bytes.
   * @throws {Error} When fewer are left.
   */
  public readBytes(length: number): Uint8Array {
    const end = this.#offset + length;
    if (end > this.#bytes.length) throw new Error('The link ends too early.');
    const bytes = this.#bytes.subarray(this.#offset, end);
    this.#offset = end;
    return bytes;
  }

  /**
   * Read the points of a curve.
   * @param header - What the JSON says of it, from anywhere.
   * @returns The curve.
   * @throws {Error} When the header or the points are no curve's.
   */
  public readCurve(header: unknown): FittedCurve {
    const { length, low, step, whole, kept } = checkHeader(header);
    this.#points += length;
    if (this.#points > MAX_LINK_POINTS) {
      throw new Error('The link holds more points than allowed.');
    }
    const indexes = new Array<number>(kept).fill(0);
    for (let i = 1; i < kept; i++) {
      indexes[i] = (indexes[i - 1] ?? 0) + this.readNumber() + 1;
    }
    if (indexes.at(-1) !== length - 1) {
      throw new Error('The link holds a curve with points out of place.');
    }
    const heights = new Array<number>(kept).fill(0);
    let height = 0;
    for (let i = 0; i < kept; i++) {
      const change = this.readNumber();
      height += change % 2 === 0 ? change / 2 : -(change + 1) / 2;
      heights[i] = height;
    }
    return { length, low, step, whole, indexes, heights };
  }
}

function checkHeader(header: unknown) {
  if (Array.isArray(header) && header.length === 5) {
    const [length, low, step, whole, kept] = header as unknown[];
    if (
      isCount(length) &&
      isCount(kept) &&
      kept <= length &&
      Number.isFinite(low) &&
      Number.isFinite(step)
    ) {
      const numbers = { low: low as number, step: step as number };
      return { length, ...numbers, whole: whole === 1, kept };
    }
  }
  throw new Error('The link holds a curve that does not read.');
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0;
}
