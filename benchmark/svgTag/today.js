// The SVG readers at react-cheminfo commit da79f4c, after 0.152.1, and the
// image site's reading of its figure's picture with them: the tests' copy
// src/download/core/__tests__/svgMarkupReference.ts with its types stripped
// (node:module stripTypeScriptTypes) and written into the doc comments, the
// functions renamed; svgRootTag (src/download/core/svgMarkup.ts) and the
// site's readFigurePicture (image.cheminfo.org src/files/figure/heldPicture.ts,
// what it reads of the image entry left out: the same in both variants)
// copied in.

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

/** What a picture may be: one the figure carries in itself, never a link elsewhere. */
const EMBEDDED = /^data:image\/(?:png|jpeg);base64,[\d+/=a-z]+$/i;

/**
 * Text read out of XML or HTML, its entities replaced by the characters they
 * stand for: the five of XML, `&nbsp;`, and numeric references, in one pass.
 * @param {string} text - Text as written in an element or an attribute.
 * @returns {string} The text.
 */
export function unescapeXmlToday(text) {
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
 * The value of an attribute written in a tag, in double or single quotes,
 * its entities replaced by the characters they stand for (`unescapeXml`).
 * @param {string} tag - The tag.
 * @param {string} name - The attribute.
 * @returns {string | undefined} Its value, or `undefined` when the tag does not write it.
 */
export function svgAttributeToday(tag, name) {
  const pattern = new RegExp(
    String.raw`\s${name}\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')`,
  );
  const groups = pattern.exec(tag)?.groups;
  const value = groups?.double ?? groups?.single;
  return value === undefined ? undefined : unescapeXmlToday(value);
}

/**
 * The pattern the image site finds its figure's picture with, for any element
 * name and id: `/<image\b[^>]*\bid="raster"[^>]*>/` for `image` and `raster`.
 * @param {string} name - The element's name.
 * @param {string} id - Its id, as written between the double quotes.
 * @returns {RegExp} The pattern.
 */
export function tagByIdPatternToday(name, id) {
  return new RegExp(
    String.raw`<${escapeRegExpToday(name)}\b[^>]*\bid="${escapeRegExpToday(id)}"[^>]*>`,
  );
}

/**
 * The opening tag of the first element of a name whose id is written as
 * given, found by the image site's pattern.
 * @param {string} svg - The SVG document.
 * @param {string} name - The element's name, e.g. `image`.
 * @param {string} id - Its id, as written between the double quotes.
 * @returns {string | undefined} The tag, or `undefined` when the pattern finds none.
 */
export function svgTagByIdToday(svg, name, id) {
  return tagByIdPatternToday(name, id).exec(svg)?.[0];
}

/**
 * The image site's picture tag, found by its own pattern.
 * @param {string} svg - The figure.
 * @returns {string | undefined} The tag, or `undefined`.
 */
export function rasterTagToday(svg) {
  return /<image\b[^>]*\bid="raster"[^>]*>/.exec(svg)?.[0];
}

/**
 * The opening tag of an SVG's root element.
 * @param {string} svg - The SVG document.
 * @returns {string} The tag, or an empty string when there is none.
 */
export function svgRootTagToday(svg) {
  return /<svg\b[^>]*>/i.exec(svg)?.[0] ?? '';
}

/**
 * The picture a figure of the image site carries: its `<image id="raster">`,
 * at the image's size, and how much it was scaled down.
 * @param {string} svg - The figure.
 * @returns {{ href: string, width: number, height: number, scale: number } | undefined} The picture, or `undefined` for a figure without one it carries.
 */
export function readFigurePictureToday(svg) {
  const tag = rasterTagToday(svg);
  if (tag === undefined) return undefined;
  const href =
    svgAttributeToday(tag, 'href') ?? svgAttributeToday(tag, 'xlink:href');
  const width = Number(svgAttributeToday(tag, 'width'));
  const height = Number(svgAttributeToday(tag, 'height'));
  if (href === undefined || !EMBEDDED.test(href)) return undefined;
  if (!(width > 0 && height > 0)) return undefined;
  const root = svgRootTagToday(svg);
  const scale = Number(svgAttributeToday(root, 'data-raster-scale') ?? 1);
  return { href, width, height, scale: scale > 0 ? scale : 1 };
}

/**
 * A text to match literally inside a regular expression.
 * @param {string} value - The text.
 * @returns {string} It, with every character a pattern reads escaped.
 */
function escapeRegExpToday(value) {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}
