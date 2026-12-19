/**
 * Text as a BibTeX field holds it: every character escaped for LaTeX by
 * `latexText`, a brace spelled as the command printing it (BibTeX counts every
 * brace, escaped or not), and the inline HTML of CSL JSON read as the LaTeX
 * commands it stands for. In a title, every word holding a capital is braced,
 * so a style that lower-cases titles still prints `{NMR}` and `{Diels}`.
 */

import type { LatexTextOptions } from '../../latex/core/latexText.ts';
import { latexText } from '../../latex/core/latexText.ts';
import { unescapeXml } from '../../share/core/escape.ts';

import type { CslMark, CslMarkStyle, CslMarkupNode } from './cslMarkup.ts';
import { parseCslMarkup } from './cslMarkup.ts';

/**
 * A value that may carry CSL's inline HTML — a journal, a series — as LaTeX:
 * `<i>`, `<b>`, `<sub>`, `<sup>`, `<sc>` and a small-caps span become
 * `\textit`, `\textbf`, `\textsubscript`, `\textsuperscript` and `\textsc`, a
 * `nocase` span a braced group, MathML's scripts subscripts and superscripts,
 * its fractions `1/2`, its accents and fences what they draw, and its slash
 * through a letter `\cancel`, of the cancel package; any other tag is dropped
 * and its text kept.
 * @param html - The value as CSL JSON holds it, entities such as `&amp;` read.
 * @param options - What the escaping collects.
 * @returns The LaTeX, on one line.
 */
export function bibtexText(
  html: string,
  options: LatexTextOptions = {},
): string {
  const state: WriteState = { escaping: options, atStart: true };
  return writeNodes(parseCslMarkup(html.trim()), false, state);
}

/**
 * A title as LaTeX, read as {@link bibtexText} reads a value, with every word
 * holding a capital braced, `{NMR}`, so a style that lower-cases titles keeps
 * it. A first word whose only capital is its first letter stays unbraced:
 * BibTeX never lower-cases the first letter of a title.
 * @param html - The title as CSL JSON holds it.
 * @param options - What the escaping collects.
 * @returns The LaTeX, on one line.
 */
export function bibtexTitle(
  html: string,
  options: LatexTextOptions = {},
): string {
  const state: WriteState = { escaping: options, atStart: true };
  return writeNodes(parseCslMarkup(html.trim()), true, state);
}

/**
 * A plain value — a name, a publisher, a volume — as LaTeX: its entities read,
 * its white space collapsed and trimmed, every character escaped.
 * @param text - The value.
 * @param options - What the escaping collects.
 * @returns The LaTeX; empty for a value holding only white space.
 */
export function bibtexValue(
  text: string,
  options: LatexTextOptions = {},
): string {
  const plain = unescapeXml(text).replaceAll(SPACES, ' ').trim();
  return bibtexEscaped(plain, options);
}

/**
 * LaTeX whose case no style changes, `{NMR}`. A group opening on a command is
 * a special character to BibTeX, whose letters it still changes, so it takes a
 * second pair of braces: `{{\textit{NMR}}}`.
 * @param latex - The LaTeX.
 * @returns It, braced.
 */
export function bibtexGroup(latex: string): string {
  return latex.startsWith('\\') ? `{{${latex}}}` : `{${latex}}`;
}

interface WriteState {
  escaping: LatexTextOptions;
  /** Nothing is written yet: the next letter is the first BibTeX reads. */
  atStart: boolean;
}

type CommandStyle = Exclude<CslMarkStyle, 'nocase' | 'none'>;

const COMMANDS: Readonly<Record<CommandStyle, string>> = {
  bold: String.raw`\textbf`,
  italic: String.raw`\textit`,
  smallCaps: String.raw`\textsc`,
  struck: String.raw`\cancel`,
  subscript: String.raw`\textsubscript`,
  superscript: String.raw`\textsuperscript`,
};

const BRACE_LEFT = String.raw`\textbraceleft{}`;
const BRACE_RIGHT = String.raw`\textbraceright{}`;
const SPACES = /[\t\n\v\f\r \u0085\u2028\u2029]+/gu;
const LEADING_PUNCTUATION = /^\p{P}+/u;
const TRAILING_PUNCTUATION = /\p{P}+$/u;
const CAPITAL = /[\p{Lt}\p{Lu}]/u;
const ASCII_CAPITAL = /[A-Z]/u;
const FIRST_ASCII_CAPITAL = /^[A-Z]/u;
// T1 sets two of these in a row as one glyph: an en dash, „, ” or “.
const DOUBLED = new Set(['-', ',', "'", '`']);

function writeNodes(
  nodes: readonly CslMarkupNode[],
  protect: boolean,
  state: WriteState,
): string {
  let written = '';
  for (const node of nodes) {
    const piece =
      typeof node === 'string'
        ? writeText(node, protect, state)
        : writeMark(node, protect, state);
    written = joined(written, piece);
  }
  return written;
}

function writeMark(mark: CslMark, protect: boolean, state: WriteState): string {
  const { style, children } = mark;
  if (style === 'none') return writeNodes(children, protect, state);
  if (!holdsText(children)) return '';
  state.atStart = false;
  if (style === 'nocase') {
    return bibtexGroup(writeNodes(children, false, state));
  }
  if (style === 'struck') state.escaping.packages?.add('cancel');
  const content = writeNodes(children, protect, state);
  return `${COMMANDS[style]}{${content}}`;
}

// Whether any text lies under the nodes, however deep: a mark holding none,
// as MathML's `<mml:none/>`, is written as nothing, never `\textsubscript{}`.
function holdsText(nodes: readonly CslMarkupNode[]): boolean {
  for (const node of nodes) {
    if (typeof node === 'string' || holdsText(node.children)) return true;
  }
  return false;
}

function writeText(text: string, protect: boolean, state: WriteState): string {
  if (!protect) return bibtexEscaped(text, state.escaping);
  const words = text.split(' ');
  let written = '';
  for (let index = 0; index < words.length; index++) {
    const word = words[index] ?? '';
    if (index > 0) written += ' ';
    if (word === '') continue;
    written += writeWord(word, state);
    state.atStart = false;
  }
  return written;
}

// The punctuation around a word stays outside its braces, `({NMR})`, unless
// LaTeX spells it with a capital, as `\S`.
function writeWord(word: string, state: WriteState): string {
  const lead = LEADING_PUNCTUATION.exec(word)?.[0] ?? '';
  if (lead.length === word.length) {
    return guarded(bibtexEscaped(word, state.escaping));
  }
  const trail = TRAILING_PUNCTUATION.exec(word)?.[0] ?? '';
  const core = word.slice(lead.length, word.length - trail.length);
  const escaped = bibtexEscaped(core, state.escaping);
  const keepsFirst =
    state.atStart && lead === '' && capitalOnlyFirst(core, escaped);
  const written =
    keepsFirst || !holdsCapital(core, escaped) ? escaped : bibtexGroup(escaped);
  const before = guarded(bibtexEscaped(lead, state.escaping));
  const after = guarded(bibtexEscaped(trail, state.escaping));
  return joined(joined(before, written), after);
}

// Pieces escaped apart are kept apart where they meet, as `latexText` keeps
// apart a ligature nobody typed: `a-` and `-b` are `a-{}-b`, never an en dash,
// and `?` before a backtick is never ¿.
function joined(before: string, after: string): string {
  const last = before.at(-1) ?? '';
  const first = after.charAt(0);
  const ligature =
    (last === first && DOUBLED.has(first)) ||
    (first === '`' && (last === '!' || last === '?'));
  return ligature ? `${before}{}${after}` : `${before}${after}`;
}

// A command written with a capital (`\textDelta`) is a capital to BibTeX,
// which lower-cases the letters of a command at the top level as any others.
function holdsCapital(core: string, escaped: string): boolean {
  return CAPITAL.test(core) || ASCII_CAPITAL.test(escaped);
}

function capitalOnlyFirst(core: string, escaped: string): boolean {
  return (
    FIRST_ASCII_CAPITAL.test(escaped) &&
    !ASCII_CAPITAL.test(escaped.slice(1)) &&
    !CAPITAL.test(core.slice(1))
  );
}

function guarded(text: string): string {
  return ASCII_CAPITAL.test(text) ? bibtexGroup(text) : text;
}

function bibtexEscaped(text: string, escaping: LatexTextOptions): string {
  let written = '';
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (character !== '{' && character !== '}') continue;
    if (index > start) written += latexText(text.slice(start, index), escaping);
    written += character === '{' ? BRACE_LEFT : BRACE_RIGHT;
    start = index + 1;
  }
  if (start < text.length) written += latexText(text.slice(start), escaping);
  return written;
}
