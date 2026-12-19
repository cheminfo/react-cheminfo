import escapeLatex from 'escape-latex';

import {
  clusterEnd,
  codePointLength,
  isCombiningMark,
  isDroppedCodePoint,
  isRunCodePoint,
} from './codePoints.ts';
import { mathAccented } from './mathAccents.ts';
import type { LatexScript } from './unicodeLatex.ts';
import { accentCommand, latexEntry } from './unicodeLatex.ts';

/** What `latexText` collects while it escapes. */
export interface LatexTextOptions {
  /**
   * Receives the packages the escaped text needs: `textgreek` for Greek
   * letters, `amssymb`, `amsmath` or `pifont` for some symbols.
   * @default undefined — nothing is collected
   */
  packages?: Set<string>;
  /**
   * Receives the characters no table entry covers, each kept in the LaTeX as
   * it is: one code point each, so a preamble can declare it for pdflatex.
   * @default undefined — nothing is collected
   */
  unknown?: Set<string>;
}

/**
 * Escapes text for pdflatex with `\usepackage[T1]{fontenc}`. The ten LaTeX
 * specials and `<`, `>`, `|`, `"` are escaped, and a ligature nobody typed
 * (`--`, `,,`, `''`) is kept apart. Latin-1 and Latin Extended-A letters stay
 * UTF-8; any other character the table covers becomes its command, math ones
 * inside `\ensuremath{}`, and a run of superscripts or subscripts shares one
 * `\textsuperscript{}` or `\textsubscript{}`. Combining marks are composed or
 * written as accents, in math where text has none; a character canonically
 * equal to another is written as that one (U+2000 as U+2002). Controls and
 * zero-width characters are dropped, line ends (CR, CRLF, VT, FF, NEL, U+2028
 * and U+2029) become `\n`, and anything else is kept and added to `unknown`.
 * @param text - The text to escape.
 * @param options - Where to collect the packages and the unknown characters.
 * @returns The LaTeX.
 */
export function latexText(
  text: string,
  options: LatexTextOptions = {},
): string {
  const writer: Writer = {
    packages: options.packages,
    unknown: options.unknown,
    output: '',
    last: '',
    script: undefined,
    scriptText: '',
  };
  const source = text.replaceAll(/\r\n?|[\v\f\u0085\u2028\u2029]/g, '\n');
  let runStart = 0;
  let index = 0;
  while (index < source.length) {
    const codePoint = source.codePointAt(index) ?? 0;
    if (isRunCodePoint(codePoint)) {
      index++;
      continue;
    }
    // A mark belongs to the letter before it, which the run gives back.
    const start =
      isCombiningMark(codePoint) && index > runStart ? index - 1 : index;
    const end = clusterEnd(source, index);
    writeRun(writer, source.slice(runStart, start));
    if (end - start === codePointLength(codePoint)) {
      writeCodePoint(writer, codePoint);
    } else {
      writeCluster(writer, source.slice(start, end));
    }
    index = end;
    runStart = end;
  }
  writeRun(writer, source.slice(runStart));
  flushScript(writer);
  return writer.output;
}

/**
 * Escapes a URL for hyperref's `\url` and `\href`, inside any argument: `%`
 * and `#` take a backslash, and a space, a backslash, a brace, `^`, a control
 * or any character beyond ASCII is percent-encoded in UTF-8 as `\%XX`, which
 * hyperref reads as `%XX`. A lone surrogate, having no UTF-8 form, is dropped,
 * and every other character stays.
 * @param url - The URL.
 * @returns The URL, ready for `\url{}` or the first argument of `\href`.
 */
export function latexUrl(url: string): string {
  return url.replaceAll(URL_SPECIALS, urlEscape);
}

interface Writer {
  readonly packages: Set<string> | undefined;
  readonly unknown: Set<string> | undefined;
  output: string;
  // The last character written, read without flattening the output.
  last: string;
  script: LatexScript | undefined;
  scriptText: string;
}

const MORE_ESCAPES: Record<string, string> = {
  '"': String.raw`\textquotedbl{}`,
  '<': String.raw`\textless{}`,
  '>': String.raw`\textgreater{}`,
  '|': String.raw`\textbar{}`,
};

// T1 sets each of these pairs as one glyph: an en dash, „, ”, “, ¡ or ¿.
const LIGATURE = /(?<doubled>[-,'`])(?=\k<doubled>)|[!?](?=`)/g;
const DOUBLED = new Set(['-', ',', "'", '`']);

// Marks set under the letter, which keeps its dot on an i or a j.
const BELOW_MARKS = new Set([0x323, 0x326, 0x327, 0x328, 0x331]);
const DOTLESS = new Map([
  ['i', String.raw`\i`],
  ['j', String.raw`\j`],
]);

const URL_ESCAPES: Record<string, string> = {
  '#': String.raw`\#`,
  '%': String.raw`\%`,
};
// Beyond printable ASCII, or a character an argument or a URL cannot hold.
const URL_SPECIALS = /[^!-~]|[#%\\^{}]/gu;

function urlEscape(character: string): string {
  const escaped = URL_ESCAPES[character];
  if (escaped !== undefined) return escaped;
  const codePoint = character.codePointAt(0) ?? 0;
  // A lone surrogate has no UTF-8 form, and encodeURIComponent throws on it.
  if (codePoint >= 0xd800 && codePoint <= 0xdfff) return '';
  return encodeURIComponent(character).replaceAll('%', String.raw`\%`);
}

function writeRun(writer: Writer, run: string): void {
  if (run === '') return;
  const escaped = escapeLatex(run, { escapeMapFn: withMoreEscapes });
  writeLatex(writer, escaped.replaceAll(LIGATURE, '$&{}'));
}

function withMoreEscapes(
  escapes: Record<string, string>,
): Record<string, string> {
  return { ...escapes, ...MORE_ESCAPES };
}

function writeCodePoint(writer: Writer, codePoint: number): void {
  const character = String.fromCodePoint(codePoint);
  if (isRunCodePoint(codePoint)) {
    writeRun(writer, character);
    return;
  }
  const entry = latexEntry(codePoint);
  if (entry !== undefined) {
    if (entry.package !== undefined) writer.packages?.add(entry.package);
    if (entry.script === undefined) writeLatex(writer, entry.latex);
    else writeScript(writer, entry.script, entry.latex);
    return;
  }
  if (isDroppedCodePoint(codePoint)) return;
  // No code point of an NFC string changes under NFC, so this recurses once.
  const composed = character.normalize('NFC');
  if (composed !== character) {
    writeCluster(writer, composed);
    return;
  }
  if (writeAccented(writer, character)) return;
  writer.unknown?.add(character);
  writeLatex(writer, character);
}

function writeCluster(writer: Writer, cluster: string): void {
  const composed = cluster.normalize('NFC');
  const first = composed.codePointAt(0) ?? 0;
  if (composed.length === codePointLength(first)) {
    writeCodePoint(writer, first);
    return;
  }
  if (writeAccented(writer, composed)) return;
  const math = mathAccented(composed, (base) => latexText(base, writer));
  if (math !== undefined) {
    writeLatex(writer, math);
    return;
  }
  for (const character of composed) {
    writeCodePoint(writer, character.codePointAt(0) ?? 0);
  }
}

// A letter LaTeX accents: ǎ is written \v{a}, and ấ \'{\^{a}}.
function writeAccented(writer: Writer, cluster: string): boolean {
  const decomposed = cluster.normalize('NFD');
  if (decomposed.length < 2 || !/^[a-z]/i.test(decomposed)) return false;
  let latex = accentBase(decomposed);
  for (let index = 1; index < decomposed.length; index++) {
    const command = accentCommand(decomposed.codePointAt(index) ?? 0);
    if (command === undefined) return false;
    latex = `${command}{${latex}}`;
  }
  writeLatex(writer, latex);
  return true;
}

// Under a mark set above it, an i or a j loses its dot.
function accentBase(decomposed: string): string {
  const letter = decomposed.charAt(0);
  const dotless = DOTLESS.get(letter);
  if (dotless === undefined) return letter;
  for (let index = 1; index < decomposed.length; index++) {
    if (!BELOW_MARKS.has(decomposed.codePointAt(index) ?? 0)) return dotless;
  }
  return letter;
}

function writeScript(writer: Writer, script: LatexScript, text: string): void {
  if (writer.script !== script) flushScript(writer);
  writer.script = script;
  writer.scriptText += text;
}

function writeLatex(writer: Writer, latex: string): void {
  flushScript(writer);
  append(writer, latex);
}

function flushScript(writer: Writer): void {
  const { script, scriptText } = writer;
  if (script === undefined) return;
  writer.script = undefined;
  writer.scriptText = '';
  append(writer, String.raw`\text${script}{${scriptText}}`);
}

function append(writer: Writer, latex: string): void {
  if (joinsInLigature(writer.last, latex.charAt(0))) writer.output += '{}';
  writer.output += latex;
  writer.last = latex.at(-1) ?? writer.last;
}

function joinsInLigature(before: string, after: string): boolean {
  if (before === after) return DOUBLED.has(after);
  return after === '`' && (before === '!' || before === '?');
}
