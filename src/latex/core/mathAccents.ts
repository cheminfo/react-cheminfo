/**
 * The accents LaTeX sets only in math, on a character written as text: a
 * Greek letter, a digit, or a mark no text accent draws, as the arrow of a
 * vector.
 */

import { codePointLength, isRunCodePoint } from './codePoints.ts';
import { latexEntry } from './unicodeLatex.ts';

/**
 * A character and the combining marks after it, written as math accents on
 * the character set as text, for a cluster no text accent writes:
 * `\ensuremath{\bar{\mbox{\textLambda{}}}}` for a capital lambda under a
 * macron, `\ensuremath{\vec{\mbox{e}}}` for an e under an arrow.
 * @param cluster - The character and its marks.
 * @param text - Writes the character as LaTeX text.
 * @returns The LaTeX; undefined when the character is a space, a control or
 * one the table does not cover, or when a mark has no math accent.
 */
export function mathAccented(
  cluster: string,
  text: (character: string) => string,
): string | undefined {
  const decomposed = cluster.normalize('NFD');
  const base = decomposed.codePointAt(0);
  if (base === undefined || base <= 0x20) return undefined;
  if (!isRunCodePoint(base) && latexEntry(base) === undefined) return undefined;
  const start = codePointLength(base);
  if (start >= decomposed.length) return undefined;
  let latex = String.raw`\mbox{${text(String.fromCodePoint(base))}}`;
  for (let index = start; index < decomposed.length; index++) {
    const command = MATH_ACCENTS.get(decomposed.codePointAt(index) ?? 0);
    if (command === undefined) return undefined;
    latex = `${command}{${latex}}`;
  }
  return String.raw`\ensuremath{${latex}}`;
}

// The math accent of each combining mark LaTeX's kernel draws.
const MATH_ACCENTS = new Map<number, string>([
  [0x300, String.raw`\grave`],
  [0x301, String.raw`\acute`],
  [0x302, String.raw`\hat`],
  [0x303, String.raw`\tilde`],
  [0x304, String.raw`\bar`],
  [0x305, String.raw`\overline`],
  [0x306, String.raw`\breve`],
  [0x307, String.raw`\dot`],
  [0x308, String.raw`\ddot`],
  [0x30a, String.raw`\mathring`],
  [0x30c, String.raw`\check`],
  [0x331, String.raw`\underline`],
  [0x332, String.raw`\underline`],
  [0x20d7, String.raw`\vec`],
]);
