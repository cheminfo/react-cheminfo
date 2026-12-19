/**
 * The MathML Crossref deposits in titles, APS's above all, given back the
 * structure its text alone loses: `Sr<sub>2</sub>`, `1/2` and `√s`, never
 * `Sr2`, `12` and `s`.
 */

import type { CslMark, CslMarkStyle, CslMarkupNode } from './cslMarkup.ts';
import {
  accented,
  elementsOf,
  fenced,
  mathName,
  struck,
} from './cslMathmlShapes.ts';
import { spacedAroundMath } from './cslMathmlSpacing.ts';

/**
 * The nodes of a CSL value with their MathML read. Inside an `mml:` tag, text
 * holding only white space is dropped and a token's text is trimmed, as
 * MathML reads them. `msub`, `msup` and `msubsup` mark their scripts as
 * subscripts and superscripts, `mmultiscripts` writes its prescripts before
 * its base, `mfrac` is its numerator, `/` and its denominator, either
 * bracketed when it holds more than one token, `msqrt` and `mroot` open with
 * `√`, an `mspace` is a thin space, an accent `mover` or `munder` sets on one
 * character is that character's combining mark, `mfenced` writes its fences
 * and separators, an `menclose` striking what it holds keeps the stroke, and
 * an `annotation` is dropped with what it holds. Any other node is kept as it
 * is, but for the spaces around a math, as `spacedAroundMath` sets them.
 * @param nodes - The nodes, as `parseCslMarkup` reads them; their tags are
 * changed in place.
 * @returns The nodes kept, in order.
 */
export function readMathml(nodes: readonly CslMarkupNode[]): CslMarkupNode[] {
  return readNodes(nodes, false);
}

const ROOT = '√';
// What an `mspace` holds, whatever its width (APS's 0.16em before a term
// symbol, Elsevier's 0.25em before a unit): `latexText` writes it `\,`.
const THIN_SPACE = String.fromCodePoint(0x2009);
const BLANK = /^ *$/u;
const LEADING_SPACE = /^ +/u;
const TRAILING_SPACE = / +$/u;
const TOKENS = new Set(['mi', 'mn', 'mo', 'ms', 'mtext']);

function readNodes(
  nodes: readonly CslMarkupNode[],
  inMath: boolean,
): CslMarkupNode[] {
  const kept: CslMarkupNode[] = [];
  for (const node of nodes) {
    if (typeof node === 'string') {
      if (!inMath || !BLANK.test(node)) kept.push(node);
      continue;
    }
    const name = mathName(node);
    if (name === 'annotation' || name === 'annotation-xml') continue;
    node.children = readNodes(node.children, inMath || name !== '');
    if (TOKENS.has(name)) trimToken(node);
    else shape(node, name);
    kept.push(node);
  }
  return inMath ? kept : spacedAroundMath(kept);
}

function shape(mark: CslMark, name: string): void {
  const elements = elementsOf(mark);
  const [first, second, third] = elements;
  switch (name) {
    case 'msub':
      restyle(second, 'subscript');
      break;
    case 'msup':
      restyle(second, 'superscript');
      break;
    case 'msubsup':
      restyle(second, 'subscript');
      restyle(third, 'superscript');
      break;
    case 'mmultiscripts':
      mark.children = multiscripts(elements);
      break;
    case 'mfrac':
      if (first === undefined || second === undefined) break;
      mark.children = [bracketed(first), '/', bracketed(second)];
      break;
    case 'msqrt':
      mark.children = rooted(mark.children, elements);
      break;
    case 'mroot':
      if (first === undefined || second === undefined) break;
      restyle(second, 'superscript');
      mark.children = [second, ...rooted([first], [first])];
      break;
    case 'mover':
      accented(mark, false);
      break;
    case 'munder':
      accented(mark, true);
      break;
    case 'mspace':
      mark.children = [THIN_SPACE];
      break;
    case 'mfenced':
      mark.children = fenced(mark.attributes, elements);
      break;
    case 'menclose':
      struck(mark);
      break;
    default:
      break;
  }
}

// MathML trims the white space around a token's text, which parsing has
// already made single spaces; a no-break space is text.
function trimToken(mark: CslMark): void {
  const kept: CslMarkupNode[] = [];
  const last = mark.children.length - 1;
  for (let index = 0; index <= last; index++) {
    let child = mark.children[index];
    if (typeof child === 'string') {
      if (index === 0) child = child.replace(LEADING_SPACE, '');
      if (index === last) child = child.replace(TRAILING_SPACE, '');
      if (child === '') continue;
    }
    if (child !== undefined) kept.push(child);
  }
  mark.children = kept;
}

function restyle(mark: CslMark | undefined, style: CslMarkStyle): void {
  if (mark !== undefined) mark.style = style;
}

// The base, its scripts after it, and its prescripts, after `mprescripts`,
// before it: `¹⁷O` rather than `O17`.
function multiscripts(elements: readonly CslMark[]): CslMarkupNode[] {
  const before: CslMark[] = [];
  const after: CslMark[] = [];
  let scripts = after;
  for (let index = 1; index < elements.length; index++) {
    const element = elements[index];
    if (element === undefined) continue;
    if (mathName(element) === 'mprescripts') {
      scripts = before;
      continue;
    }
    restyle(element, scripts.length % 2 === 0 ? 'subscript' : 'superscript');
    scripts.push(element);
  }
  const base = elements[0];
  return base === undefined ? [] : [...before, base, ...after];
}

// `√s`, and `√(a+b)` for a radicand of more than one token.
function rooted(
  children: readonly CslMarkupNode[],
  elements: readonly CslMark[],
): CslMarkupNode[] {
  const [only] = elements;
  const compound =
    elements.length > 1 || (only !== undefined && isCompound(only));
  return compound ? [ROOT, '(', ...children, ')'] : [ROOT, ...children];
}

// A part of a fraction, between parentheses when it is more than one token:
// `(a+b)/c`, never `a+b/c`.
function bracketed(mark: CslMark): CslMark {
  if (isCompound(mark)) mark.children = ['(', ...mark.children, ')'];
  return mark;
}

// A row of several elements, or a fraction, or a row holding only one of
// those.
function isCompound(mark: CslMark): boolean {
  const name = mathName(mark);
  if (name === 'mfrac') return true;
  if (name !== 'mrow') return false;
  const elements = elementsOf(mark);
  const [only] = elements;
  if (elements.length === 1 && only !== undefined) return isCompound(only);
  return elements.length > 1;
}
