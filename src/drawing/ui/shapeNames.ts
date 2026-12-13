/**
 * The words of the shape menu, as keys of the chrome's catalog: each entry's
 * name and the other words it is found by, each section's heading, and the
 * label of each value a shape is made of. No key is ever built at run time.
 */

import type { ChromeKey } from '../../i18n/core/chromeCatalog.ts';
import type { Translate } from '../../i18n/core/index.ts';
import type { ShapePickerId, ShapeSectionId } from '../core/shapeCatalog.ts';

/** The name of each entry of the shape menu. */
export const SHAPE_NAME_KEYS: Readonly<Record<ShapePickerId, ChromeKey>> = {
  line: 'editor.shape.line.name',
  polyline: 'editor.shape.polyline.name',
  curve: 'editor.shape.curve.name',
  polygon: 'editor.shape.polygon.name',
  rectangle: 'editor.shape.rectangle.name',
  'rounded-rectangle': 'editor.shape.rounded-rectangle.name',
  ellipse: 'editor.shape.ellipse.name',
  circle: 'editor.shape.circle.name',
  triangle: 'editor.shape.triangle.name',
  'right-triangle': 'editor.shape.right-triangle.name',
  diamond: 'editor.shape.diamond.name',
  parallelogram: 'editor.shape.parallelogram.name',
  trapezoid: 'editor.shape.trapezoid.name',
  'regular-polygon': 'editor.shape.regular-polygon.name',
  star: 'editor.shape.star.name',
  plus: 'editor.shape.plus.name',
  donut: 'editor.shape.donut.name',
  cylinder: 'editor.shape.cylinder.name',
  cube: 'editor.shape.cube.name',
  'block-arrow': 'editor.shape.block-arrow.name',
  'double-arrow': 'editor.shape.double-arrow.name',
  chevron: 'editor.shape.chevron.name',
  'pentagon-arrow': 'editor.shape.pentagon-arrow.name',
  'rectangle-callout': 'editor.shape.rectangle-callout.name',
  'rounded-callout': 'editor.shape.rounded-callout.name',
  'oval-callout': 'editor.shape.oval-callout.name',
};

/** The other words each entry of the shape menu is found by, comma-separated. */
export const SHAPE_KEYWORD_KEYS: Readonly<Record<ShapePickerId, ChromeKey>> = {
  line: 'editor.shape.line.keywords',
  polyline: 'editor.shape.polyline.keywords',
  curve: 'editor.shape.curve.keywords',
  polygon: 'editor.shape.polygon.keywords',
  rectangle: 'editor.shape.rectangle.keywords',
  'rounded-rectangle': 'editor.shape.rounded-rectangle.keywords',
  ellipse: 'editor.shape.ellipse.keywords',
  circle: 'editor.shape.circle.keywords',
  triangle: 'editor.shape.triangle.keywords',
  'right-triangle': 'editor.shape.right-triangle.keywords',
  diamond: 'editor.shape.diamond.keywords',
  parallelogram: 'editor.shape.parallelogram.keywords',
  trapezoid: 'editor.shape.trapezoid.keywords',
  'regular-polygon': 'editor.shape.regular-polygon.keywords',
  star: 'editor.shape.star.keywords',
  plus: 'editor.shape.plus.keywords',
  donut: 'editor.shape.donut.keywords',
  cylinder: 'editor.shape.cylinder.keywords',
  cube: 'editor.shape.cube.keywords',
  'block-arrow': 'editor.shape.block-arrow.keywords',
  'double-arrow': 'editor.shape.double-arrow.keywords',
  chevron: 'editor.shape.chevron.keywords',
  'pentagon-arrow': 'editor.shape.pentagon-arrow.keywords',
  'rectangle-callout': 'editor.shape.rectangle-callout.keywords',
  'rounded-callout': 'editor.shape.rounded-callout.keywords',
  'oval-callout': 'editor.shape.oval-callout.keywords',
};

/** The heading of each section of the shape menu. */
export const SHAPE_SECTION_KEYS: Readonly<Record<ShapeSectionId, ChromeKey>> = {
  lines: 'editor.shapes.section.lines',
  basic: 'editor.shapes.section.basic',
  arrows: 'editor.shapes.section.arrows',
  callouts: 'editor.shapes.section.callouts',
};

/** The label of each value a shape of the catalogue is made of, by its name. */
export const PARAM_LABEL_KEYS: Readonly<Partial<Record<string, ChromeKey>>> = {
  apex: 'editor.shapeParam.apex',
  slant: 'editor.shapeParam.slant',
  inset: 'editor.shapeParam.inset',
  sides: 'editor.shapeParam.sides',
  points: 'editor.shapeParam.points',
  inner: 'editor.shapeParam.inner',
  arm: 'editor.shapeParam.arm',
  thickness: 'editor.shapeParam.thickness',
  depth: 'editor.shapeParam.depth',
  shaft: 'editor.shapeParam.shaft',
  head: 'editor.shapeParam.head',
  point: 'editor.shapeParam.point',
  tipX: 'editor.shapeParam.tipX',
  tipY: 'editor.shapeParam.tipY',
  radius: 'editor.shapeParam.radius',
};

/**
 * The name of an entry of the shape menu, in the page's language.
 * @param t - The chrome's formatter.
 * @param id - The entry.
 * @returns Its name, as its tile and its tooltip show it.
 */
export function shapePickerName(
  t: Translate<ChromeKey>,
  id: ShapePickerId,
): string {
  return t(SHAPE_NAME_KEYS[id]);
}

/**
 * The label of a value a shape is made of, in the page's language.
 * @param t - The chrome's formatter.
 * @param name - The value's name in the stored values.
 * @returns Its label; the name itself for a value with none.
 */
export function shapeParamLabel(t: Translate<ChromeKey>, name: string): string {
  const key = PARAM_LABEL_KEYS[name];
  return key ? t(key) : name;
}
