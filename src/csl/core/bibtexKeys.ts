/**
 * The keys a `.bib` file cites its works by, `smith2020synthesis`: the first
 * author's family name, the year and the first word of the title, in ASCII
 * letters and lower case, so the same works always get the same keys.
 */

import { seriesLetter } from '../../referents/core/seriesLetter.ts';

import type { CslItem, CslName } from './cslItems.ts';
import { itemYear, namesOf, textOf } from './cslItems.ts';
import type { CslMarkupNode } from './cslMarkup.ts';
import { parseCslMarkup } from './cslMarkup.ts';

/**
 * The key a work is cited by when no other work has taken it: the family name
 * of its first author (else of its first editor), its year, then the first
 * word of its title that is not a function word.
 * @param item - The work.
 * @returns `smith2020synthesis`; `item` for a work giving none of the three.
 */
export function bibtexKeyBase(item: CslItem): string {
  const person = namesOf(item.author)[0] ?? namesOf(item.editor)[0];
  const year = String(itemYear(item) ?? '');
  const key = `${nameWord(person)}${year}${titleWord(textOf(item.title))}`;
  return key === '' ? 'item' : key;
}

/**
 * A key no other work has taken: the base, else the base followed by `a`,
 * `b`… `z`, `aa`, `ab`…
 * @param base - The key the work would take.
 * @param used - The keys taken so far, in lower case, as BibTeX compares them;
 * the key returned is added to them.
 * @returns The key.
 */
export function uniqueBibtexKey(base: string, used: Set<string>): string {
  let key = base;
  for (let count = 1; used.has(key.toLowerCase()); count++) {
    key = `${base}${seriesLetter(count - 1)}`;
  }
  used.add(key.toLowerCase());
  return key;
}

/**
 * The keys a call must not hand out.
 * @param taken - Keys already in use, in any case.
 * @returns A new set of them in lower case, which the keys handed out are
 * added to.
 */
export function takenKeys(taken?: ReadonlySet<string>): Set<string> {
  const keys = new Set<string>();
  if (taken === undefined) return keys;
  for (const key of taken) keys.add(key.toLowerCase());
  return keys;
}

const WORDS = /\s+/u;

// A title is named by the first word that says what it is about.
const FUNCTION_WORDS = new Set([
  'an',
  'and',
  'as',
  'at',
  'by',
  'for',
  'from',
  'in',
  'into',
  'is',
  'of',
  'on',
  'or',
  'the',
  'to',
  'via',
  'with',
]);

// Letters NFD does not take apart into a base letter and its accents.
const SPELLED = new Map([
  ['ß', 'ss'],
  ['æ', 'ae'],
  ['œ', 'oe'],
  ['ø', 'o'],
  ['đ', 'd'],
  ['ð', 'd'],
  ['ħ', 'h'],
  ['ı', 'i'],
  ['ł', 'l'],
  ['ŋ', 'ng'],
  ['ŧ', 't'],
  ['þ', 'th'],
]);

function nameWord(name: CslName | undefined): string {
  if (typeof name !== 'object' || name === null) return '';
  return (
    asciiLetters(textOf(name.family)) ||
    titleWord(textOf(name.literal)) ||
    asciiLetters(textOf(name.given))
  );
}

function titleWord(html: string): string {
  const words = plainText(parseCslMarkup(html)).split(WORDS);
  for (const word of words) {
    const letters = asciiLetters(word);
    if (letters.length > 1 && !FUNCTION_WORDS.has(letters)) return letters;
  }
  return '';
}

// The text of a value, read as a BibTeX field reads its tags.
function plainText(nodes: readonly CslMarkupNode[]): string {
  let text = '';
  for (const node of nodes) {
    text += typeof node === 'string' ? node : plainText(node.children);
  }
  return text;
}

// `Müller` → `muller`, `Straße` → `strasse`: accents dropped, the letters NFD
// leaves whole spelled out, anything else outside a–z left out.
function asciiLetters(text: string): string {
  let letters = '';
  for (const character of text.normalize('NFD').toLowerCase()) {
    if (character >= 'a' && character <= 'z') letters += character;
    else letters += SPELLED.get(character) ?? '';
  }
  return letters;
}
