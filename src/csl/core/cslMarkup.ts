/**
 * The inline HTML CSL JSON carries in its values — Crossref's `<i>`, `<sub>`,
 * `<sup>`, small capitals and MathML, and CSL's own `nocase` span — read into
 * the tree a writer walks. Entities are read and white space collapsed to
 * single spaces.
 */

import { unescapeXml } from '../../share/core/escape.ts';

import { readMathml } from './cslMathml.ts';

/** What a tag of CSL's inline HTML does to the text it holds. */
export type CslMarkStyle =
  | 'bold'
  | 'italic'
  | 'nocase'
  | 'none'
  | 'smallCaps'
  | 'struck'
  | 'subscript'
  | 'superscript';

/** A tag of CSL's inline HTML and what it holds. */
export interface CslMark {
  /** The tag that opened it, in lower case. */
  tag: string;
  /**
   * What it does to its text: `nocase` keeps it from any change of case,
   * `none` is a tag that only groups it, `struck` is MathML's slash through
   * it.
   */
  style: CslMarkStyle;
  /** Its text and the tags inside it, in order. */
  children: CslMarkupNode[];
  /**
   * The attributes of a MathML tag, by name in lower case, their entities
   * read: what `mfenced` and `menclose` are drawn by.
   * @default undefined — no other tag keeps them
   */
  attributes?: ReadonlyMap<string, string>;
}

/** A run of text, or a tag holding more. */
export type CslMarkupNode = string | CslMark;

/**
 * A CSL value as a tree of its text and its tags. `<i>`/`<em>`, `<b>`/
 * `<strong>`, `<sub>`, `<sup>`, `<sc>`/`<scp>`, a small-caps span and a
 * `nocase` span keep their meaning; `<u>`, `<tt>`, `<ovl>`, `<font>` and a
 * namespaced tag (`<jats:italic>`) only group their text, a `<br>` is a
 * space, and a closing tag naming no open one is ignored. MathML (`<mml:…>`)
 * keeps its scripts, fractions, roots, accents, fences and strokes, as
 * `readMathml` reads them, and a namespaced tag closing itself
 * (`<mml:none/>`) is kept, empty, for the place it holds. Only those tags,
 * with well-formed attributes, are read as tags: in `T<Tc and T>Tc`, `<` and
 * `>` are text.
 * @param html - The value as CSL JSON holds it.
 * @returns Its text and tags, in order.
 */
export function parseCslMarkup(html: string): CslMarkupNode[] {
  const root: CslMark = { tag: '', style: 'none', children: [] };
  const open: CslMark[] = [root];
  let position = 0;
  for (const match of html.matchAll(TAG)) {
    const closing = match.groups?.closing ?? '';
    const tag = (match.groups?.name ?? '').toLowerCase();
    const attributes = match.groups?.attributes ?? '';
    // Text, which the next run takes with what follows it.
    if (!isTag(closing, tag, attributes)) continue;
    const parent = open.at(-1) ?? root;
    addText(parent, html.slice(position, match.index));
    position = match.index + match[0].length;
    if (tag === 'br') {
      addText(parent, ' ');
    } else if (closing === '/') {
      const index = openIndex(open, tag);
      if (index > 0) open.splice(index);
    } else {
      const mark: CslMark = {
        tag,
        style: styleOf(tag, attributes),
        children: [],
      };
      if (tag.startsWith('mml:')) mark.attributes = attributesOf(attributes);
      const empty = attributes.endsWith('/');
      if (!empty || tag.includes(':')) parent.children.push(mark);
      if (!empty) open.push(mark);
    }
  }
  addText(open.at(-1) ?? root, html.slice(position));
  return readMathml(root.children);
}

const TAG =
  /<(?<closing>\/?)(?<name>[a-z][\da-z]*(?::[a-z][\d.a-z-]*)?)(?<attributes>[^<>]*)>/giu;
// Quoted attributes, then the `/` of a tag that closes itself.
const ATTRIBUTES = /^(?:\s+[a-z][\w.:-]*\s*=\s*(?:"[^"]*"|'[^']*'))*\s*\/?$/iu;
// One attribute of a tag `ATTRIBUTES` accepts.
const ATTRIBUTE =
  /(?<name>[a-z][\w.:-]*)\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/giu;
const CLOSING_ATTRIBUTES = /^\s*$/u;
const SMALL_CAPS = /font-variant\s*:\s*small-caps/iu;
const NOCASE = /\bnocase\b/iu;
const SPACES = /[\t\n\v\f\r \u0085\u2028\u2029]+/gu;

const TAG_STYLES = new Map<string, CslMarkStyle>([
  ['b', 'bold'],
  ['em', 'italic'],
  ['i', 'italic'],
  ['sc', 'smallCaps'],
  ['scp', 'smallCaps'],
  ['strong', 'bold'],
  ['sub', 'subscript'],
  ['sup', 'superscript'],
]);

// The tags CSL JSON carries besides those of `TAG_STYLES`.
const OTHER_TAGS = new Set(['br', 'font', 'ovl', 'span', 'tt', 'u']);

function isTag(closing: string, tag: string, attributes: string): boolean {
  const known = TAG_STYLES.has(tag) || OTHER_TAGS.has(tag) || tag.includes(':');
  if (!known) return false;
  return (closing === '/' ? CLOSING_ATTRIBUTES : ATTRIBUTES).test(attributes);
}

function addText(mark: CslMark, raw: string): void {
  if (raw === '') return;
  mark.children.push(unescapeXml(raw).replaceAll(SPACES, ' '));
}

// A closing tag closes the innermost open tag it names, with every tag opened
// inside it.
function openIndex(open: readonly CslMark[], tag: string): number {
  for (let index = open.length - 1; index > 0; index--) {
    if (open[index]?.tag === tag) return index;
  }
  return -1;
}

function styleOf(tag: string, attributes: string): CslMarkStyle {
  if (tag !== 'span') return TAG_STYLES.get(tag) ?? 'none';
  if (SMALL_CAPS.test(attributes)) return 'smallCaps';
  return NOCASE.test(attributes) ? 'nocase' : 'none';
}

function attributesOf(text: string): Map<string, string> {
  const read = new Map<string, string>();
  for (const match of text.matchAll(ATTRIBUTE)) {
    const name = match.groups?.name ?? '';
    const value = match.groups?.double ?? match.groups?.single ?? '';
    read.set(name.toLowerCase(), unescapeXml(value));
  }
  return read;
}
