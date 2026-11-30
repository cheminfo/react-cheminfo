// The SVG readers at react-cheminfo commit da79f4c, after 0.152.1:
// unescapeXml and escapeRegExp (src/share/core/escape.ts; the unescapeXml of
// src/drawing/render/markup.ts was the same code) and svgAttribute
// (src/download/core/svgMarkup.ts), and the image site's pattern for its
// figure's picture (src/files/figure/heldPicture.ts,
// /<image\b[^>]*\bid="raster"[^>]*>/), written for any element name and id.
// The reference of the differential tests; the benchmark's copy
// benchmark/svgTag/today.js is this file with its types stripped.

/**
 * The named entities read back: the five of XML, and `&nbsp;`, which an HTML
 * serializer writes for U+00A0 when a page holds the SVG inline.
 */
const ENTITIES: Readonly<Record<string, string>> = {
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  amp: '&',
  nbsp: '\u00A0',
};

/**
 * Text read out of XML or HTML, its entities replaced by the characters they
 * stand for: the five of XML, `&nbsp;`, and numeric references, in one pass.
 * @param text - Text as written in an element or an attribute.
 * @returns The text.
 */
export function unescapeXmlReference(text: string): string {
  return text.replaceAll(
    /&(?<entity>#x[0-9a-f]+|#\d+|lt|gt|quot|apos|amp|nbsp);/gi,
    (_, entity: string) => {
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
 * @param tag - The tag.
 * @param name - The attribute.
 * @returns Its value, or `undefined` when the tag does not write it.
 */
export function svgAttributeReference(
  tag: string,
  name: string,
): string | undefined {
  const pattern = new RegExp(
    String.raw`\s${name}\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')`,
  );
  const groups = pattern.exec(tag)?.groups;
  const value = groups?.double ?? groups?.single;
  return value === undefined ? undefined : unescapeXmlReference(value);
}

/**
 * The pattern the image site finds its figure's picture with, for any element
 * name and id: `/<image\b[^>]*\bid="raster"[^>]*>/` for `image` and `raster`.
 * @param name - The element's name.
 * @param id - Its id, as written between the double quotes.
 * @returns The pattern.
 */
export function tagByIdPattern(name: string, id: string): RegExp {
  return new RegExp(
    String.raw`<${escapeRegExpReference(name)}\b[^>]*\bid="${escapeRegExpReference(id)}"[^>]*>`,
  );
}

/**
 * The opening tag of the first element of a name whose id is written as
 * given, found by the image site's pattern.
 * @param svg - The SVG document.
 * @param name - The element's name, e.g. `image`.
 * @param id - Its id, as written between the double quotes.
 * @returns The tag, or `undefined` when the pattern finds none.
 */
export function svgTagByIdReference(
  svg: string,
  name: string,
  id: string,
): string | undefined {
  return tagByIdPattern(name, id).exec(svg)?.[0];
}

/**
 * A text to match literally inside a regular expression.
 * @param value - The text.
 * @returns It, with every character a pattern reads escaped.
 */
function escapeRegExpReference(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}
