/**
 * The spaces around the inline MathML of a title. APS deposited its titles
 * with none between a word and the MathML beside it,
 * `of the<mml:math>…</mml:math>state`, and a deposit laid out over several
 * lines (APS since 2023, IOP) puts a line break on each side of every
 * `<mml:math>`, even where the title has no space: `non-\n<mml:math>…`.
 */

import type { CslMark, CslMarkupNode } from './cslMarkup.ts';

/**
 * Sibling nodes outside MathML, spaced as the title reads around each
 * `mml:math`. A word and a math are set apart, and so are two maths unless
 * the second holds only scripts, as `₂` after `SiO`. No space goes after an
 * opening bracket or a hyphen ending a word, nor before a closing bracket, a
 * punctuation mark or a hyphen starting one: `(PT)-symmetric`, `non-PT`. A
 * formula written across text and math stays whole, element symbols beside
 * the script that ends or opens a math, `Bi₂Se₃`, `²⁰Ne`, `Th³⁹⁺`, but a mass
 * number is set apart from the word before it. Beside a digit or any other
 * character the text is left as deposited, and nothing inside another tag is
 * removed: a space goes beside it, when one is missing.
 * @param nodes - The nodes, their MathML already read; their text is changed
 * in place.
 * @returns The nodes, a space added as a `' '` where a tag meets a math.
 */
export function spacedAroundMath(nodes: CslMarkupNode[]): CslMarkupNode[] {
  const spaceBefore = new Set<number>();
  for (let index = 0; index < nodes.length; index++) {
    const math = nodes[index];
    if (!isMath(math)) continue;
    spaceLeft(nodes, index, math, spaceBefore);
    spaceRight(nodes, index, math, spaceBefore);
  }
  const spaced: CslMarkupNode[] = [];
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index];
    if (spaceBefore.has(index)) spaced.push(' ');
    if (node !== undefined && node !== '') spaced.push(node);
  }
  return spaced;
}

/** One run of text under a math, and the script it is set in. */
interface ScriptRun {
  /** `subscript`, `superscript`, or empty for none. */
  script: string;
  text: string;
}

/** What goes between a math and the text beside it. */
type Side = 'keep' | 'none' | 'space';

const MATH = 'mml:math';
const SCRIPTS = new Set(['subscript', 'superscript']);
const BLANK = /^ *$/u;
const LEADING_SPACES = /^ +/u;
const TRAILING_SPACES = / +$/u;
const LAST_LETTERS = /\p{L}+$/u;
const FIRST_LETTERS = /^\p{L}+/u;
// Element symbols run together, `DyCuAs`, `Se`, `Kr`: a formula a script
// carries on.
const ELEMENTS = /^(?:\p{Lu}\p{Ll}?)+$/u;
// An opening bracket or quote, or a hyphen or a dash ending a word.
const OPENS = /(?:[([{‘“]|(?:^|\S)[-‐‑–])$/u;
// A closing bracket or quote, a punctuation mark, or a hyphen or a dash
// starting a word.
const CLOSES = /^(?:[)\]}.,;:!?’”]|[-‐‑–](?! ))/u;
// The mass number of a nuclide, `²⁰`, `¹¹⁶⁻¹²⁴`.
const MASS = /^\d(?:[\d,–−-]*\d)?$/u;

// What goes between a math and the node before it: another math, a text, or
// a tag, whose own text is never changed.
function spaceLeft(
  nodes: CslMarkupNode[],
  index: number,
  math: CslMark,
  spaceBefore: Set<number>,
): void {
  const before = nodes[index - 1];
  if (before === undefined) return;
  if (isMath(before)) {
    if (!joins(math)) spaceBefore.add(index);
  } else if (typeof before !== 'string') {
    if (sideBefore(edgeText(before, true), math) === 'space') {
      spaceBefore.add(index);
    }
  } else if (BLANK.test(before)) {
    if (isMath(nodes[index - 2]) && joins(math)) nodes[index - 1] = '';
  } else {
    const text = before.replace(TRAILING_SPACES, '');
    const side = sideBefore(text, math);
    if (side === 'space') nodes[index - 1] = `${text} `;
    else if (side === 'none') nodes[index - 1] = text;
  }
}

// What goes between a math and the node after it, when that one is no math.
function spaceRight(
  nodes: CslMarkupNode[],
  index: number,
  math: CslMark,
  spaceBefore: Set<number>,
): void {
  const after = nodes[index + 1];
  if (after === undefined || isMath(after)) return;
  if (typeof after !== 'string') {
    if (sideAfter(math, edgeText(after, false)) === 'space') {
      spaceBefore.add(index + 1);
    }
  } else if (!BLANK.test(after)) {
    const text = after.replace(LEADING_SPACES, '');
    const side = sideAfter(math, text);
    if (side === 'space') nodes[index + 1] = ` ${text}`;
    else if (side === 'none') nodes[index + 1] = text;
  }
}

// A word before a math is set apart from it, unless it is element symbols and
// the math opens on a script carrying their formula on.
function sideBefore(text: string, math: CslMark): Side {
  const word = LAST_LETTERS.exec(text)?.[0];
  if (word === undefined) return OPENS.test(text) ? 'none' : 'keep';
  const runs = scriptRuns(math);
  const script = runs[0]?.script ?? '';
  const glued = ELEMENTS.test(word) && script !== '' && !isMassNumber(runs);
  return glued ? 'none' : 'space';
}

// A word after a math is set apart from it, unless it is element symbols and
// the math ends on a script they carry on: `²⁰Ne`, `Bi₂Se`.
function sideAfter(math: CslMark, text: string): Side {
  const word = FIRST_LETTERS.exec(text)?.[0];
  if (word === undefined) return CLOSES.test(text) ? 'none' : 'keep';
  const script = scriptRuns(math).at(-1)?.script ?? '';
  return ELEMENTS.test(word) && script !== '' ? 'none' : 'space';
}

// A math holding only scripts, `₂`, carries on the math before it, unless it
// is a mass number, which opens the nuclide after it.
function joins(math: CslMark): boolean {
  const runs = scriptRuns(math);
  for (const run of runs) {
    if (run.script === '') return false;
  }
  return !isMassNumber(runs);
}

function isMassNumber(runs: readonly ScriptRun[]): boolean {
  let text = '';
  for (const run of runs) {
    if (run.script !== 'superscript') return false;
    text += run.text;
  }
  return MASS.test(text);
}

function isMath(node: CslMarkupNode | undefined): node is CslMark {
  return typeof node === 'object' && node.tag === MATH;
}

// Each run of text under a mark, in order, with the script nearest it.
function scriptRuns(mark: CslMark): ScriptRun[] {
  const runs: ScriptRun[] = [];
  addRuns(mark.children, '', runs);
  return runs;
}

function addRuns(
  nodes: readonly CslMarkupNode[],
  script: string,
  runs: ScriptRun[],
): void {
  for (const node of nodes) {
    if (typeof node === 'string') {
      runs.push({ script, text: node });
    } else {
      const inner = SCRIPTS.has(node.style) ? node.style : script;
      addRuns(node.children, inner, runs);
    }
  }
}

// The first or the last text under a node, however deep.
function edgeText(node: CslMarkupNode, last: boolean): string {
  if (typeof node === 'string') return node;
  const { children } = node;
  for (let step = 0; step < children.length; step++) {
    const child = children[last ? children.length - 1 - step : step];
    const text = child === undefined ? '' : edgeText(child, last);
    if (text !== '') return text;
  }
  return '';
}
