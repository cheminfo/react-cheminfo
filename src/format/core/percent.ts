/**
 * A share and the percentage it is: what a sentence writes before its `%`, a
 * CSS width or a field typed in percent, and the share read back from it.
 * The percentage is not rounded: whoever writes it rounds it its own way
 * (`formatPercent` to a fixed count of decimals).
 */

/** A whole, in percent. */
const PERCENT = 100;

/**
 * The percentage a share is: `0.742` is `74.2`.
 * @param share - The share, from 0 to 1.
 * @returns The percentage, from 0 to 100.
 */
export function toPercent(share: number): number {
  return share * PERCENT;
}

/**
 * The share a percentage is, the inverse of {@link toPercent}: `74.2` is
 * `0.742`.
 * @param percent - The percentage, from 0 to 100.
 * @returns The share, from 0 to 1.
 */
export function fromPercent(percent: number): number {
  return percent / PERCENT;
}
