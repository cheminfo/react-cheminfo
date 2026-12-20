/**
 * The drawing a figure keeps in its own `<metadata>`, as draw and glassware
 * write it: JSON, in a `<cd:document>` element of their namespace.
 */

import {
  escapeRegExp,
  escapeText,
  unescapeXml,
} from '../../share/core/escape.ts';

import { boundPrefix } from './svgMetadata.ts';

/** The namespace of the attributes a drawing writes. */
export const DRAW_NAMESPACE = 'https://draw.cheminfo.org/ns/1';

/**
 * The drawing a figure keeps in its metadata.
 * @param svg - The figure, as an SVG document.
 * @returns The drawing, or `undefined` when the figure keeps none.
 */
export function readDrawingMetadata(svg: string): unknown {
  const prefix = boundPrefix(svg, DRAW_NAMESPACE);
  if (prefix === undefined) return undefined;
  const name = escapeRegExp(`${prefix}:document`);
  const json = new RegExp(
    String.raw`<${name}\b[^>]*>(?<json>[^<]*)</${name}\s*>`,
  ).exec(svg)?.groups?.json;
  if (json === undefined) return undefined;
  try {
    return JSON.parse(unescapeXml(json)) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * A figure holding a drawing and no picture of it: what a site opens the
 * drawing from when nothing else of the figure came.
 * @param drawing - The drawing, or `undefined` for a figure holding none.
 * @returns The figure, as an SVG document.
 */
export function drawingFigure(drawing: unknown): string {
  const open = '<svg xmlns="http://www.w3.org/2000/svg"';
  if (drawing === undefined) return `${open}></svg>`;
  const json = escapeText(JSON.stringify(drawing));
  return `${open} xmlns:cd="${DRAW_NAMESPACE}"><metadata><cd:document>${json}</cd:document></metadata></svg>`;
}
