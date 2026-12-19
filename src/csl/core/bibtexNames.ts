/**
 * The names of a `.bib` entry: in `author` and `editor`, as BibTeX reads them,
 * and in a note, as a reference written whole prints them.
 */

import type { LatexTextOptions } from '../../latex/core/latexText.ts';
import { accentCommand } from '../../latex/core/unicodeLatex.ts';

import { bibtexValue } from './bibtexText.ts';
import type { CslName } from './cslItems.ts';
import { textOf } from './cslItems.ts';

/**
 * Names joined by `and`, each as BibTeX reads one: `{van der Waals},
 * Johannes Diderik` (a particle never dropped, braced with the family), `van
 * Beethoven, Ludwig` (one a style may drop, left as BibTeX's von part) and
 * `King, Jr., Martin Luther`; a family name standing alone is braced, `{Curie}`
 * or `{King, Jr.}`, as is an organisation. A given name whose first letter is
 * not ASCII has it written as a special character, `{\'{E}}mile` or
 * `{\L}ukasz`, which BibTeX abbreviates whole where it would cut the UTF-8
 * letter in two.
 * @param names - The names, as CSL JSON holds them.
 * @param options - What the escaping collects.
 * @param forBibtexStyle - Whether a BibTeX style reads them, which abbreviates
 * a given name to its first byte: a first letter LaTeX has no command for is
 * then written `{\relax Ж}`, a group it abbreviates whole. biber reads UTF-8
 * and needs none.
 * @returns The value; empty when no name holds anything.
 */
export function bibtexNames(
  names: readonly CslName[],
  options: LatexTextOptions = {},
  forBibtexStyle = false,
): string {
  let written = '';
  for (const name of names) {
    const one = bibtexName(name, options, forBibtexStyle);
    if (one === '') continue;
    written = written === '' ? one : `${written} and ${one}`;
  }
  return written;
}

/**
 * Names as a reference written whole into a note prints them, `Smith, J.~P.;
 * van der Waals, J.~D.`: the family name and its particles, the initials of
 * the given name, then the suffix. An organisation, or a name given alone, is
 * written whole.
 * @param names - The names, as CSL JSON holds them.
 * @param options - What the escaping collects.
 * @returns The names, a semicolon between two; empty when none holds anything.
 */
export function bibtexNoteNames(
  names: readonly CslName[],
  options: LatexTextOptions = {},
): string {
  let written = '';
  for (const name of names) {
    const one = noteName(name, options);
    if (one === '') continue;
    written = written === '' ? one : `${written}; ${one}`;
  }
  return written;
}

/** A name with the parts CSL JSON writes beside family and given. */
type NameParts = CslName & Readonly<Record<string, unknown>>;

const TIGHT_PARTICLE = /['’-]$/u;
const ASCII_LETTER = /^[A-Za-z]$/u;
const GIVEN_PARTS = /(?<separator>[\s.-]*)(?<part>[^\s.-]+)/gu;
const FIRST_LETTER = /\p{L}\p{M}*/u;

// The first letter of a given name, or of a part of it after a space, a tie or
// a hyphen, when it is not ASCII: the letter kept as UTF-8, or the command
// `latexText` wrote for it, as `\textcommabelow{S}`.
const INITIAL =
  /(?<=^|[ ~-])(?:\P{ASCII}|\\(?:[A-Za-z]+|[^A-Za-z\s])(?:\{(?:[^{}]|\{[^{}]*\})*\})+)/gu;

// The letters NFD leaves whole, and the command LaTeX names each with.
const LETTER_COMMANDS = new Map([
  ['Æ', String.raw`\AE`],
  ['æ', String.raw`\ae`],
  ['Ð', String.raw`\DH`],
  ['ð', String.raw`\dh`],
  ['Đ', String.raw`\DJ`],
  ['đ', String.raw`\dj`],
  ['Ĳ', String.raw`\IJ`],
  ['ĳ', String.raw`\ij`],
  ['Ł', String.raw`\L`],
  ['ł', String.raw`\l`],
  ['Ŋ', String.raw`\NG`],
  ['ŋ', String.raw`\ng`],
  ['Ø', String.raw`\O`],
  ['ø', String.raw`\o`],
  ['Œ', String.raw`\OE`],
  ['œ', String.raw`\oe`],
  ['Þ', String.raw`\TH`],
  ['þ', String.raw`\th`],
]);

function bibtexName(
  name: CslName,
  options: LatexTextOptions,
  forBibtexStyle: boolean,
): string {
  if (typeof name !== 'object' || name === null) return '';
  const parts = name as NameParts;
  const literal = bibtexValue(textOf(parts.literal), options);
  if (literal !== '') return `{${literal}}`;
  const family = bibtexValue(textOf(parts.family), options);
  const given = protectInitials(
    bibtexValue(textOf(parts.given), options),
    forBibtexStyle,
  );
  if (family === '') return given === '' ? '' : `{${given}}`;
  const kept = particleOf(parts['non-dropping-particle'], options);
  const dropped = particleOf(parts['dropping-particle'], options);
  const suffix = bibtexValue(textOf(parts.suffix), options);
  if (given === '') {
    // With no given name after it, the comma before a suffix would end the
    // name, which BibTeX reports as an error.
    if (suffix !== '') return `${dropped}{${kept}${family}, ${suffix}}`;
    return `${dropped}${familyPart(family, kept, dropped === '')}`;
  }
  const last = `${dropped}${familyPart(family, kept, false)}`;
  return suffix === '' ? `${last}, ${given}` : `${last}, ${suffix}, ${given}`;
}

// Braced, a particle is never taken from the family, nor a family standing
// alone split in two; left before it, a lower-case particle is BibTeX's von
// part, which a style may drop.
function familyPart(family: string, kept: string, alone: boolean): string {
  if (kept !== '') return `{${kept}${family}}`;
  return alone ? `{${family}}` : family;
}

// `van der Waals`, but `d'Alembert` and `al-Khwarizmi`: a particle ending in an
// apostrophe or a hyphen takes no space before the family.
function particleOf(value: unknown, options: LatexTextOptions): string {
  const text = textOf(value).trim();
  if (text === '') return '';
  const written = bibtexValue(text, options);
  return TIGHT_PARTICLE.test(text) ? written : `${written} `;
}

// BibTeX abbreviates a given name to its first byte, half of a UTF-8 letter,
// and a command to its first letter; a special character, a group opening on
// a command such as `{\'{E}}`, it abbreviates whole. biber reads the command
// back as the letter. A letter with no command opens such a group with
// `\relax`, for a BibTeX style only.
function protectInitials(given: string, forBibtexStyle: boolean): string {
  return given.replaceAll(INITIAL, (initial: string) => {
    const latex = initial.startsWith('\\') ? initial : letterCommand(initial);
    if (latex !== undefined) return `{${latex}}`;
    return forBibtexStyle ? String.raw`{\relax ${initial}}` : initial;
  });
}

// The command a letter kept as UTF-8 is written with, `\'{E}` for É and `\L`
// for Ł; undefined for a letter LaTeX has none for, which stays as it is.
function letterCommand(letter: string): string | undefined {
  const whole = LETTER_COMMANDS.get(letter);
  if (whole !== undefined) return whole;
  const decomposed = letter.normalize('NFD');
  let latex = decomposed.charAt(0);
  if (decomposed.length < 2 || !ASCII_LETTER.test(latex)) return undefined;
  for (let index = 1; index < decomposed.length; index++) {
    const command = accentCommand(decomposed.codePointAt(index) ?? 0);
    if (command === undefined) return undefined;
    latex = `${command}{${latex}}`;
  }
  return latex;
}

function noteName(name: CslName, options: LatexTextOptions): string {
  if (typeof name !== 'object' || name === null) return '';
  const parts = name as NameParts;
  const literal = bibtexValue(textOf(parts.literal), options);
  if (literal !== '') return literal;
  const family = bibtexValue(textOf(parts.family), options);
  const given = textOf(parts.given);
  if (family === '') return bibtexValue(given, options);
  const kept = particleOf(parts['non-dropping-particle'], options);
  const dropped = particleOf(parts['dropping-particle'], options);
  const initials = initialsOf(given, options);
  const suffix = bibtexValue(textOf(parts.suffix), options);
  let written = `${dropped}${kept}${family}`;
  if (initials !== '') written += `, ${initials}`;
  return suffix === '' ? written : `${written}, ${suffix}`;
}

// `Johannes Diderik` is `J.~D.`, `Jean-Émile` `J.-É.` and `J.-P.` stays
// `J.-P.`: the first letter of each part, a hyphen kept where it joined two.
function initialsOf(given: string, options: LatexTextOptions): string {
  let written = '';
  for (const match of given.normalize('NFC').matchAll(GIVEN_PARTS)) {
    const part = match.groups?.part ?? '';
    const letter = FIRST_LETTER.exec(part)?.[0];
    const initial =
      letter === undefined
        ? bibtexValue(part, options)
        : `${bibtexValue(letter, options)}.`;
    if (written === '') {
      written = initial;
    } else {
      const hyphen = (match.groups?.separator ?? '').includes('-');
      written += `${hyphen ? '-' : '~'}${initial}`;
    }
  }
  return written;
}
