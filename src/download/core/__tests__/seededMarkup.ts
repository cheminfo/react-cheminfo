/**
 * Markup and text drawn from a seeded generator, made of the pieces the SVG
 * readers decide on: names a word follows or not, ids after a word character
 * or not, quotes, `>` and `/>`, entities, two-byte characters, surrogates
 * alone or in pairs, and now and then a picture of thousands of characters.
 */

/** Characters around the pieces: one-byte, two-byte, a pair, half of one. */
const CHARACTERS = [
  ' ',
  '\n',
  '\t',
  '=',
  ':',
  '-',
  '_',
  '.',
  'a',
  'Z',
  '9',
  'e',
  'i',
  'd',
  '"',
  "'",
  '>',
  '<',
  '/',
  '\u00A0',
  '²',
  '–',
  'Δ',
  '😀',
  '\uD800',
];

/** The characters of base64. */
const BASE64 =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Entities, whole, cut, unknown or past the last code point, and text
 * standing next to them.
 */
const TEXT_PIECES = [
  '&amp;',
  '&lt;',
  '&GT;',
  '&quot;',
  '&apos;',
  '&nbsp;',
  '&#43;',
  '&#x41;',
  '&#X1F600;',
  '&#0;',
  '&#xD800;',
  '&#xFFFF;',
  '&#x10FFFF;',
  '&#x110000;',
  '&amp',
  '&;',
  '&#;',
  '&#x;',
  '&unknown;',
  '&&amp;;',
  '&',
  '#',
  'x',
  ';',
  'amp',
  'lt;',
  '41',
];

/**
 * A run of markup around one element name and one id: the name opening a
 * tag, followed by a word or not; the id written as an attribute, after a
 * word character or not, cut short or in other quotes; attributes, closers
 * and entities; and now and then a `data:` URL thousands of characters long.
 * @param random - The seeded generator, e.g. `new XSadd(seed).random`.
 * @param name - The element name the run is built around.
 * @param id - The id it is built around.
 * @param pieces - How many pieces to draw.
 * @returns The markup.
 */
export function seededMarkup(
  random: () => number,
  name: string,
  id: string,
  pieces: number,
): string {
  const kinds = [
    `<${name}`,
    `<${name} `,
    `<${name}\n`,
    `<${name}/`,
    `<${name}>`,
    `<${name}X`,
    `<${name}_`,
    `<${name}1`,
    `<${name}:files`,
    `<${name}-x`,
    `</${name}>`,
    ` id="${id}"`,
    `id="${id}"`,
    `\tid="${id}"`,
    ` data-id="${id}"`,
    ` xid="${id}"`,
    ` _id="${id}"`,
    ` :id="${id}"`,
    ` id="${id}s"`,
    ` id='${id}'`,
    ` id = "${id}"`,
    ` ID="${id}"`,
    ` id="${id.slice(0, -1)}"`,
    ' width="2"',
    ' height="3"',
    ' x="0"',
    '>',
    '/>',
    '>>',
  ];
  let markup = '';
  for (let index = 0; index < pieces; index++) {
    const draw = random();
    if (draw < 0.5) markup += pick(random, kinds);
    else if (draw < 0.8) markup += pick(random, CHARACTERS);
    else if (draw < 0.97) markup += pick(random, TEXT_PIECES);
    else markup += ` href="${picture(random, 1000 + random() * 20_000)}"`;
  }
  return markup;
}

/**
 * Text drawn from entities, whole, cut or unknown, and the characters around
 * them, as an element's text or an attribute's value may hold them.
 * @param random - The seeded generator.
 * @param pieces - How many pieces to draw.
 * @returns The text.
 */
export function seededText(random: () => number, pieces: number): string {
  let text = '';
  for (let index = 0; index < pieces; index++) {
    text +=
      random() < 0.6 ? pick(random, TEXT_PIECES) : pick(random, CHARACTERS);
  }
  return text;
}

/**
 * A `data:` URL of a PNG, its base64 a block drawn from the generator,
 * repeated to the length asked for.
 * @param random - The seeded generator.
 * @param length - About how many base64 characters it holds.
 * @returns The URL.
 */
export function picture(random: () => number, length: number): string {
  let block = '';
  for (let index = 0; index < 256; index++) {
    block += BASE64.charAt(Math.floor(random() * BASE64.length));
  }
  const base64 = block.repeat(Math.ceil(length / 256)).slice(0, length);
  return `data:image/png;base64,iVBORw0KGgo${base64}=`;
}

function pick(random: () => number, values: readonly string[]): string {
  return values[Math.floor(random() * values.length)] ?? '';
}
