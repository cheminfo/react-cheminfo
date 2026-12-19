/**
 * Whether pdflatex with `[T1]{fontenc}` reads a letter as it is: those of
 * Latin-1 Supplement and Latin Extended-A, except the few T1 has no glyph for.
 * @param codePoint - The character's code point.
 * @returns `true` for a letter written as UTF-8.
 */
export function isKeptLetter(codePoint: number): boolean {
  return codePoint >= 0xc0 && codePoint <= 0x17f && !NOT_KEPT.has(codePoint);
}

/**
 * Whether a code point is written as plain text, through `escape-latex`:
 * printable ASCII, a tab, a line feed or a letter kept as UTF-8.
 * @param codePoint - The code point.
 * @returns `true` for a code point of a run of plain text.
 */
export function isRunCodePoint(codePoint: number): boolean {
  return (
    (codePoint >= 0x20 && codePoint <= 0x7e) ||
    codePoint === 0x09 ||
    codePoint === 0x0a ||
    isKeptLetter(codePoint)
  );
}

/**
 * Whether a code point is a combining mark, written with the letter before it.
 * @param codePoint - The code point.
 * @returns `true` for a combining mark.
 */
export function isCombiningMark(codePoint: number): boolean {
  if (codePoint >= 0x300 && codePoint <= 0x36f) return codePoint !== 0x34f;
  return (
    (codePoint >= 0x1ab0 && codePoint <= 0x1aff) ||
    (codePoint >= 0x1dc0 && codePoint <= 0x1dff) ||
    (codePoint >= 0x20d0 && codePoint <= 0x20ff) ||
    (codePoint >= 0xfe20 && codePoint <= 0xfe2f)
  );
}

/**
 * Whether a character is left out of the LaTeX: a control character, a
 * zero-width or direction mark, a variation selector, a tag or a lone
 * surrogate.
 * @param codePoint - The code point.
 * @returns `true` for a character dropped.
 */
export function isDroppedCodePoint(codePoint: number): boolean {
  for (const [first, last] of DROPPED) {
    if (codePoint >= first && codePoint <= last) return true;
  }
  return false;
}

/**
 * How many UTF-16 code units a code point takes in a string.
 * @param codePoint - The code point.
 * @returns 2 beyond the Basic Multilingual Plane, 1 within it.
 */
export function codePointLength(codePoint: number): number {
  return codePoint > 0xffff ? 2 : 1;
}

/**
 * Where a cluster ends: after its first code point and the combining marks
 * that follow it.
 * @param text - The text.
 * @param index - Where the cluster starts, in UTF-16 code units.
 * @returns The index just after the cluster.
 */
export function clusterEnd(text: string, index: number): number {
  let end = index + codePointLength(text.codePointAt(index) ?? 0);
  while (isCombiningMark(text.codePointAt(end) ?? 0)) end++;
  return end;
}

// Not letters (× ÷), or letters T1 has no glyph for (Ħ ħ ĸ Ŀ ŀ ŉ Ŧ ŧ ſ).
const NOT_KEPT = new Set([
  0xd7, 0xf7, 0x126, 0x127, 0x138, 0x13f, 0x140, 0x149, 0x166, 0x167, 0x17f,
]);

const DROPPED: ReadonlyArray<readonly [number, number]> = [
  // Tab and line feed are text, and VT, FF and NEL line ends: none of them is
  // ever looked up here.
  [0x0, 0x1f], // controls
  [0x7f, 0x9f], // delete and the C1 controls
  [0x34f, 0x34f], // combining grapheme joiner
  [0x200b, 0x200b], // zero width space
  [0x200d, 0x200f], // zero width joiner, direction marks
  [0x202a, 0x202e], // direction embeddings and overrides
  [0x2060, 0x2064], // word joiner, invisible operators
  [0x2066, 0x2069], // direction isolates
  [0xd800, 0xdfff], // lone surrogates
  [0xfe00, 0xfe0f], // variation selectors
  [0xfeff, 0xfeff], // zero width no-break space
  [0xe0000, 0xe007f], // tags
  [0xe0100, 0xe01ef], // variation selectors supplement
];
