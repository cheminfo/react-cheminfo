/**
 * What a MathML layout draws that a title's text must still say: an accent
 * over or under a letter, the fences and separators of `mfenced`, and the
 * slash `menclose` draws through what it holds.
 */

import { codePointLength } from '../../latex/core/codePoints.ts';

import type { CslMark, CslMarkupNode } from './cslMarkup.ts';

/**
 * The name of a MathML tag without its prefix: `mrow` for `mml:mrow`.
 * @param mark - The tag.
 * @returns The name; empty for any other tag.
 */
export function mathName(mark: CslMark): string {
  return mark.tag.startsWith(PREFIX) ? mark.tag.slice(PREFIX.length) : '';
}

/**
 * The tags a tag holds, its text left out: the elements of a MathML layout.
 * @param mark - The tag.
 * @returns Its tags, in order.
 */
export function elementsOf(mark: CslMark): CslMark[] {
  const elements: CslMark[] = [];
  for (const child of mark.children) {
    if (typeof child !== 'string') elements.push(child);
  }
  return elements;
}

/**
 * An `mover` or an `munder` setting an accent on one character, written as
 * that character and the combining mark the accent stands for: `Λ` under `¯`
 * is `Λ̄`, `e` under `→` is `e⃗`, which `latexText` writes as accents. Any
 * other is left as it is, its base then its script.
 * @param mark - The `mover` or the `munder`; its children are replaced.
 * @param under - Whether the accent is set under its base.
 */
export function accented(mark: CslMark, under: boolean): void {
  const [base, script] = elementsOf(mark);
  if (base === undefined || script === undefined) return;
  const letter = singleCodePoint(onlyText(base));
  const accent = singleCodePoint(onlyText(script));
  if (letter === undefined || accent === undefined) return;
  const combining = (under ? UNDER_ACCENTS : OVER_ACCENTS).get(accent);
  if (combining === undefined) return;
  mark.children = [String.fromCodePoint(letter, combining)];
}

/**
 * What `mfenced` draws: its elements between their fences, `(` and `)` unless
 * the tag names others, with a separator between each two, `,` unless it
 * names others. A list of separators too short repeats its last; an empty
 * one, or an empty fence, writes nothing.
 * @param attributes - The attributes of the `mfenced`.
 * @param elements - What it holds.
 * @returns The fences, the elements and the separators, in order.
 */
export function fenced(
  attributes: ReadonlyMap<string, string> | undefined,
  elements: readonly CslMark[],
): CslMarkupNode[] {
  const separators = (attributes?.get('separators') ?? ',').replaceAll(
    WHITE_SPACES,
    '',
  );
  const children: CslMarkupNode[] = [];
  const open = fenceOf(attributes?.get('open'), '(');
  if (open !== '') children.push(open);
  for (let index = 0; index < elements.length; index++) {
    const element = elements[index];
    if (element === undefined) continue;
    const separator = separators.charAt(Math.min(index, separators.length) - 1);
    if (index > 0 && separator !== '') children.push(separator);
    children.push(element);
  }
  const close = fenceOf(attributes?.get('close'), ')');
  if (close !== '') children.push(close);
  return children;
}

/**
 * What `menclose` draws through what it holds: a slash up from the bottom
 * left, `p̸`, as `updiagonalstrike` asks, is kept as a struck group inside it;
 * any other notation only groups it.
 * @param mark - The `menclose`; its children are replaced.
 */
export function struck(mark: CslMark): void {
  const notation = (mark.attributes?.get('notation') ?? '').trim();
  if (!notation.split(WHITE_SPACES).includes('updiagonalstrike')) return;
  mark.children = [{ tag: '', style: 'struck', children: mark.children }];
}

const PREFIX = 'mml:';
// MathML's white space; a no-break space is text.
const WHITE_SPACES = /[\t\n\r ]+/gu;
const EDGE_SPACES = /^ | $/gu;

// The combining mark each accent stands for, set over its base: a macron, a
// dot, a diaeresis, a circumflex, a tilde, a caron, a breve, a ring, and an
// arrow, each as a spacing character or as the combining mark itself.
const OVER_ACCENTS = new Map<number, number>([
  [0xaf, 0x304],
  [0x2c9, 0x304],
  [0x203e, 0x304],
  [0x304, 0x304],
  [0x305, 0x304],
  [0x2d9, 0x307],
  [0x307, 0x307],
  [0xa8, 0x308],
  [0x308, 0x308],
  [0x5e, 0x302],
  [0x2c6, 0x302],
  [0x302, 0x302],
  [0x7e, 0x303],
  [0x2dc, 0x303],
  [0x303, 0x303],
  [0x2c7, 0x30c],
  [0x30c, 0x30c],
  [0x2d8, 0x306],
  [0x306, 0x306],
  [0x2da, 0x30a],
  [0x30a, 0x30a],
  [0x2192, 0x20d7],
  [0x20d7, 0x20d7],
]);

// A line set under its base: a low line, a macron or an overline.
const UNDER_ACCENTS = new Map<number, number>([
  [0x5f, 0x331],
  [0xaf, 0x331],
  [0x2c9, 0x331],
  [0x2cd, 0x331],
  [0x203e, 0x331],
  [0x331, 0x331],
  [0x332, 0x331],
]);

// The text a tag holds when it holds nothing else, through rows and tokens.
function onlyText(mark: CslMark): string | undefined {
  const [child] = mark.children;
  if (mark.style !== 'none' || mark.children.length !== 1) return undefined;
  if (typeof child === 'string') return child;
  return child === undefined ? undefined : onlyText(child);
}

// The one code point a text is; undefined for any other text.
function singleCodePoint(text: string | undefined): number | undefined {
  const codePoint = text?.codePointAt(0);
  if (text === undefined || codePoint === undefined) return undefined;
  return text.length === codePointLength(codePoint) ? codePoint : undefined;
}

// A fence is the text of an `mo`: its white space collapsed and trimmed.
function fenceOf(value: string | undefined, fallback: string): string {
  if (value === undefined) return fallback;
  return value.replaceAll(WHITE_SPACES, ' ').replaceAll(EDGE_SPACES, '');
}
