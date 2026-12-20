/**
 * What svg2pdf.js draws otherwise than a browser, rewritten in the parsed SVG
 * before it is drawn.
 *
 * - A stroke painted under its fill (`paint-order: stroke`), the halo every
 *   label of the family carries: svg2pdf.js strokes after filling, so a white
 *   halo covers its letters. The element is drawn twice instead, its stroke
 *   alone and then its fill alone.
 * - A text length on a single character: svg2pdf.js spreads the difference
 *   between the length and the text's width over the gaps between its
 *   characters, of which one character has none, and writes `Infinity` into
 *   the page, which is no PDF number. One glyph keeps its own width instead.
 * - A picture nobody sees, such as every frame but one of a moving figure:
 *   svg2pdf.js writes the whole of it into the file and draws it invisible.
 */

import {
  inheritedPresentation,
  ownPresentation,
  setPresentation,
} from './svgPresentation.ts';

/**
 * Rewrite an SVG so svg2pdf.js draws it as a browser does.
 * @param root - The SVG, parsed; changed in place.
 */
export function prepareSvgForPdf(root: Element): void {
  dropUnseenPictures(root);
  paintStrokesFirst(root);
  dropSingleCharacterLengths(root);
}

/**
 * Take out every picture whose opacity, or that of a group around it, is
 * zero. Its opacity may come from the figure's own stylesheet, so a copy is
 * read in the page, in a shadow root its rules do not leave. A picture with an
 * id stays, since something may refer to it.
 * @param root - The SVG, parsed; changed in place.
 */
export function dropUnseenPictures(root: Element): void {
  const pictures = root.querySelectorAll('image');
  if (pictures.length === 0) return;
  const copy = document.importNode(root, true);
  const host = document.createElement('div');
  host.style.display = 'none';
  host.attachShadow({ mode: 'open' }).append(copy);
  document.body.append(host);
  const copies = copy.querySelectorAll('image');
  for (let index = 0; index < pictures.length; index++) {
    const picture = pictures[index] as Element;
    if (picture.id === '' && isUnseen(copies[index] as Element)) {
      picture.remove();
    }
  }
  host.remove();
}

/**
 * Draw every element whose stroke is painted under its fill as two: a copy
 * with its stroke alone, then the element with its fill alone.
 * @param root - The SVG, parsed; changed in place.
 */
export function paintStrokesFirst(root: Element): void {
  // A static list: the copies added on the way are not visited.
  for (const element of root.querySelectorAll('*')) {
    if (!PAINTED.has(element.localName) || !strokesFirst(element)) continue;
    const halo = element.cloneNode(true) as Element;
    removeIds(halo);
    stopPainting(halo, 'fill');
    if (MARKED.has(element.localName)) {
      for (const marker of MARKERS) setPresentation(halo, marker, 'none');
    }
    stopPainting(element, 'stroke');
    element.before(halo);
  }
}

/**
 * Take the text length off every text of a single character.
 * @param root - The SVG, parsed; changed in place.
 */
export function dropSingleCharacterLengths(root: Element): void {
  for (const text of root.querySelectorAll('text[textLength]')) {
    const characters = (text.textContent ?? '').replaceAll(/\s+/g, ' ').trim();
    if (characters.length > 1) continue;
    text.removeAttribute('textLength');
    text.removeAttribute('lengthAdjust');
  }
}

/** The elements both filled and stroked. */
const PAINTED = new Set([
  'circle',
  'ellipse',
  'path',
  'polygon',
  'polyline',
  'rect',
  'text',
]);
/** Those of them that carry markers, which the stroke's copy leaves out. */
const MARKED = new Set(['path', 'polygon', 'polyline']);
const MARKERS = ['marker-start', 'marker-mid', 'marker-end'];
const DEFAULT_ORDER = ['fill', 'stroke', 'markers'];

// Whether an element in the page, or one around it, is wholly transparent.
function isUnseen(element: Element): boolean {
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (Number.parseFloat(globalThis.getComputedStyle(node).opacity) === 0) {
      return true;
    }
  }
  return false;
}

// Whether the element paints a stroke and a fill, the stroke first. A paint
// order lists some of the three, and the rest follow in their usual order.
function strokesFirst(element: Element): boolean {
  const order = inheritedPresentation(element, 'paint-order');
  if (order === undefined) return false;
  const listed = order.toLowerCase().split(/\s+/);
  for (const paint of DEFAULT_ORDER) {
    if (!listed.includes(paint)) listed.push(paint);
  }
  if (listed.indexOf('stroke') > listed.indexOf('fill')) return false;
  const stroke = inheritedPresentation(element, 'stroke');
  const fill = inheritedPresentation(element, 'fill');
  return stroke !== undefined && stroke !== 'none' && fill !== 'none';
}

// An element and its descendants stop painting a fill or a stroke.
function stopPainting(element: Element, paint: 'fill' | 'stroke'): void {
  setPresentation(element, paint, 'none');
  for (const descendant of element.querySelectorAll('*')) {
    if (ownPresentation(descendant, paint) !== undefined) {
      setPresentation(descendant, paint, 'none');
    }
  }
}

// What refers to an id keeps finding the element, not its copy.
function removeIds(element: Element): void {
  element.removeAttribute('id');
  for (const descendant of element.querySelectorAll('[id]')) {
    descendant.removeAttribute('id');
  }
}
