/**
 * A shape's values, read, resolved and changed. What is stored is only what
 * differs from the defaults, each value within its own range and to the
 * hundred-thousandth, as PowerPoint keeps them; what is drawn is every value,
 * its default filled in and the limits of its box applied. Those limits are
 * never stored, so a shape squashed and stretched back is the shape it was.
 */

import { clamp } from '../../format/core/clamp.ts';

import type {
  ShapeDefinition,
  ShapeId,
  ShapeParam,
  ShapeParams,
  ShapeSize,
  ShapeValues,
} from './shapeCatalog.ts';
import { SHAPES } from './shapeCatalog.ts';

/** Steps per unit a ratio or a coordinate is stored with. */
const STORED_STEPS = 100_000;

/**
 * A shape's stored values, read from anything: only the values it declares,
 * finite, a count rounded to a whole number and any other value to the
 * hundred-thousandth, each within its own range, and none equal to the
 * default it would take.
 * @param shape - The shape.
 * @param value - What was read, or what an edit made.
 * @returns The values to store; undefined when every value is its default.
 */
export function parseShapeParams(
  shape: ShapeId,
  value: unknown,
): ShapeParams | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const read = value as Readonly<Record<string, unknown>>;
  const resolved: Record<string, number> = {};
  const stored: Record<string, number> = {};
  let kept = false;
  for (const param of SHAPES[shape].params) {
    const fallback = defaultOf(param, resolved);
    const raw = read[param.name];
    const given =
      typeof raw === 'number' && Number.isFinite(raw)
        ? withinRange(param, raw)
        : undefined;
    resolved[param.name] = given ?? fallback;
    if (given !== undefined && given !== withinRange(param, fallback)) {
      stored[param.name] = given;
      kept = true;
    }
  }
  return kept ? stored : undefined;
}

/**
 * Every value of a shape, in the order it declares them: the stored one or
 * its default, which may follow the values before it, within its own range,
 * then held within what a box of this size allows.
 * @param definition - The shape.
 * @param params - Its stored values.
 * @param size - The box it is drawn in.
 * @returns The values its outline and its handles read.
 */
export function resolveShapeValues(
  definition: ShapeDefinition,
  params: ShapeParams | undefined,
  size: ShapeSize,
): ShapeValues {
  const values: Record<string, number> = {};
  for (const param of definition.params) {
    const stored = params?.[param.name];
    values[param.name] =
      stored === undefined
        ? defaultOf(param, values)
        : withinRange(param, stored);
  }
  return definition.pin ? definition.pin(size, values) : values;
}

/**
 * A shape's stored values with some changed: what an edit writes. A change
 * to `undefined` gives that value its default back, and a value set to what
 * its default would be is not kept.
 * @param graphic - The shape and its stored values.
 * @param graphic.shape - Which shape.
 * @param graphic.params - Its stored values.
 * @param changes - The values changed.
 * @returns The values to store; undefined when every value is its default.
 */
export function shapeParamsWith(
  graphic: { readonly shape: ShapeId; readonly params?: ShapeParams },
  changes: Readonly<Record<string, number | undefined>>,
): ShapeParams | undefined {
  return parseShapeParams(graphic.shape, { ...graphic.params, ...changes });
}

function defaultOf(param: ShapeParam, values: ShapeValues): number {
  return param.follows ? param.follows(values) : param.default;
}

// A value as it is stored: within its range, a count whole, any other value
// to the hundred-thousandth, so a handle let go where it was taken keeps the
// default.
function withinRange(param: ShapeParam, value: number): number {
  const { kind, min, max } = param;
  const step = kind === 'count' ? 1 : STORED_STEPS;
  return clamp(Math.round(value * step) / step, min, max) + 0;
}
