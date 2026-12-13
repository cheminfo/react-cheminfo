/**
 * A shape of the catalogue placed by a click or a drag: the box it takes, and
 * the graphic it becomes there, with the values it was in hand with.
 */

import type { NewGraphic } from './graphics.ts';
import type { ShapeTool } from './shapeCatalog.ts';
import { SHAPES } from './shapeCatalog.ts';
import { parseShapeParams, resolveShapeValues } from './shapeParams.ts';
import type { Box, Point } from './types.ts';

/**
 * A shape placed by a click: its own height, the width its proportions give
 * it, centred on the click.
 * @param tool - The shape in hand.
 * @param point - Where, in points.
 * @param unit - The drawing's scale, its bond length, in points.
 * @returns The shape.
 */
export function clickedShape(
  tool: ShapeTool,
  point: Point,
  unit: number,
): NewGraphic {
  const height = SHAPES[tool.shape].size.height * unit;
  const width = height * shapeAspect(tool);
  return shapeGraphic(tool, {
    x: point.x - width / 2,
    y: point.y - height / 2,
    width,
    height,
  });
}

/**
 * Width over height of a shape undistorted, which a click and Shift keep: a
 * regular star, an equilateral triangle.
 * @param tool - The shape in hand.
 * @returns The ratio.
 */
export function shapeAspect(tool: ShapeTool): number {
  const definition = SHAPES[tool.shape];
  if (!definition.aspect) {
    return definition.size.width / definition.size.height;
  }
  return definition.aspect(
    resolveShapeValues(definition, tool.params, definition.size),
  );
}

/**
 * The graphic a shape in hand becomes in a box.
 * @param tool - The shape in hand.
 * @param box - Its box, in points.
 * @returns The graphic, its values only where they differ from the defaults.
 */
export function shapeGraphic(tool: ShapeTool, box: Box): NewGraphic {
  const params = parseShapeParams(tool.shape, tool.params);
  return {
    kind: 'shape',
    shape: tool.shape,
    ...(params ? { params } : {}),
    ...box,
  };
}
