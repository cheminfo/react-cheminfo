// The SVG readers of this change, and the image site's reading of its
// figure's picture with them: unescapeXml (src/share/core/escape.ts) and
// svgRootTag, svgTagById and svgAttribute (src/download/core/svgMarkup.ts)
// with their types stripped (node:module stripTypeScriptTypes) and written
// into the doc comments, the functions renamed; the site's readFigurePicture
// (image.cheminfo.org src/files/figure/heldPicture.ts) copied in, calling
// svgTagById where it runs its pattern.

/**
 * The named entities read back: the five of XML, and `&nbsp;`, which an HTML
 * serializer writes for U+00A0 when a page holds the SVG inline.
 */
const ENTITIES = {
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  amp: '&',
  nbsp: '\u00A0',
};

/** An ASCII letter, a digit or an underscore: a character `\w` matches. */
const WORD_CHARACTER = /\w/;

/** What a picture may be: one the figure carries in itself, never a link elsewhere. */
const EMBEDDED = /^data:image\/(?:png|jpeg);base64,[\d+/=a-z]+$/i;

/**
 * Text read out of XML or HTML, its entities replaced by the characters they
 * stand for: the five of XML, `&nbsp;`, and numeric references, in one pass.
 * Text without an `&` holds no entity and comes back as it is, so a value of
 * millions of characters — a picture embedded as a `data:` URL — costs one
 * search for the character.
 * @param {string} text - Text as written in an element or an attribute.
 * @returns {string} The text.
 */
export function unescapeXmlNew(text) {
  if (!text.includes('&')) return text;
  return text.replaceAll(
    /&(?<entity>#x[0-9a-f]+|#\d+|lt|gt|quot|apos|amp|nbsp);/gi,
    (_, entity) => {
      const name = entity.toLowerCase();
      const named = ENTITIES[name];
      if (named !== undefined) return named;
      const code = name.startsWith('#x')
        ? Number.parseInt(name.slice(2), 16)
        : Number.parseInt(name.slice(1), 10);
      return String.fromCodePoint(code);
    },
  );
}

/**
 * The opening tag of an SVG's root element.
 * @param {string} svg - The SVG document.
 * @returns {string} The tag, or an empty string when there is none.
 */
export function svgRootTagNew(svg) {
  return /<svg\b[^>]*>/i.exec(svg)?.[0] ?? '';
}

/**
 * The opening tag of the first element of a name written with an id: the
 * text `/<name\b[^>]*\bid="id"[^>]*>/` matches, found by searching forward.
 * Each `<name` that no letter, digit or underscore follows opens a tag that
 * runs to its first `>`, and the tag is the one when `id="id"` stands in it
 * after a character that is none of those, so `data-id="id"` counts too.
 * Matching the pattern would run to the end of a tag and back to the id:
 * twice the length of a picture the tag embeds, millions of characters.
 * @param {string} svg - The SVG document.
 * @param {string} name - The element's name, e.g. `image`.
 * @param {string} id - Its id, as written between the double quotes. A tag ends at its first `>`, so an id holding one is never found.
 * @returns {string | undefined} The tag, or `undefined` when the document writes no such element.
 */
export function svgTagByIdNew(svg, name, id) {
  const open = `<${name}`;
  const attribute = `id="${id}"`;
  // The first `>` at or after the current name, and the first place the id
  // is written there or later: neither search goes back over the text.
  let end = -1;
  let at = -1;
  for (
    let start = svg.indexOf(open);
    start !== -1;
    start = svg.indexOf(open, start + 1)
  ) {
    const after = start + open.length;
    if (!isWordBoundary(svg, after)) continue;
    if (end < after) end = svg.indexOf('>', after);
    if (end === -1) return undefined;
    if (at < after) at = svg.indexOf(attribute, after);
    while (
      at !== -1 &&
      at + attribute.length <= end &&
      !isWordBoundary(svg, at)
    ) {
      at = svg.indexOf(attribute, at + 1);
    }
    if (at === -1) return undefined;
    if (at + attribute.length <= end) return svg.slice(start, end + 1);
  }
  return undefined;
}

/**
 * The value of an attribute written in a tag, in double or single quotes,
 * its entities replaced by the characters they stand for (`unescapeXml`).
 * @param {string} tag - The tag.
 * @param {string} name - The attribute.
 * @returns {string | undefined} Its value, or `undefined` when the tag does not write it.
 */
export function svgAttributeNew(tag, name) {
  const pattern = new RegExp(
    String.raw`\s${name}\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')`,
  );
  const groups = pattern.exec(tag)?.groups;
  const value = groups?.double ?? groups?.single;
  return value === undefined ? undefined : unescapeXmlNew(value);
}

/**
 * The picture a figure of the image site carries: its `<image id="raster">`,
 * at the image's size, and how much it was scaled down.
 * @param {string} svg - The figure.
 * @returns {{ href: string, width: number, height: number, scale: number } | undefined} The picture, or `undefined` for a figure without one it carries.
 */
export function readFigurePictureNew(svg) {
  const tag = svgTagByIdNew(svg, 'image', 'raster');
  if (tag === undefined) return undefined;
  const href =
    svgAttributeNew(tag, 'href') ?? svgAttributeNew(tag, 'xlink:href');
  const width = Number(svgAttributeNew(tag, 'width'));
  const height = Number(svgAttributeNew(tag, 'height'));
  if (href === undefined || !EMBEDDED.test(href)) return undefined;
  if (!(width > 0 && height > 0)) return undefined;
  const root = svgRootTagNew(svg);
  const scale = Number(svgAttributeNew(root, 'data-raster-scale') ?? 1);
  return { href, width, height, scale: scale > 0 ? scale : 1 };
}

// Where `\b` holds: between a word character and anything else, the ends of
// the text counting as anything else.
function isWordBoundary(text, index) {
  return (
    WORD_CHARACTER.test(text.charAt(index - 1)) !==
    WORD_CHARACTER.test(text.charAt(index))
  );
}
