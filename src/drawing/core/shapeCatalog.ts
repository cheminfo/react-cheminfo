/**
 * The shapes of the catalogue — a star, an arrow, a callout — and what each
 * is made of: the values that make it, the handles that change them, and the
 * outline it is drawn as in its box. A shape is stored as its name and the
 * values that differ from their defaults, never as its outline, so it is
 * drawn again from the same values in whatever box it is stretched to.
 */

import type { Contour } from './contour.ts';
import type { GraphicTool } from './graphicTools.ts';
import { ARROW_SHAPES } from './shapeArrows.ts';
import { BASIC_SHAPES } from './shapeBasics.ts';
import { CALLOUT_SHAPES } from './shapeCallouts.ts';
import { SOLID_SHAPES } from './shapeSolids.ts';
import { STAR_SHAPES } from './shapeStars.ts';
import { SYMBOL_SHAPES } from './shapeSymbols.ts';
import type { Point } from './types.ts';

/** Every shape of the catalogue, in the order the menu shows them. */
export const SHAPE_IDS = [
  'triangle',
  'right-triangle',
  'diamond',
  'parallelogram',
  'trapezoid',
  'regular-polygon',
  'star',
  'plus',
  'donut',
  'cylinder',
  'cube',
  'block-arrow',
  'double-arrow',
  'chevron',
  'pentagon-arrow',
  'rectangle-callout',
  'rounded-callout',
  'oval-callout',
] as const;

/** A shape of the catalogue. */
export type ShapeId = (typeof SHAPE_IDS)[number];

/** A shape's stored values: only those that differ from their defaults. */
export type ShapeParams = Readonly<Partial<Record<string, number>>>;

/** Every value of a shape, resolved: defaults filled in, limits applied. */
export type ShapeValues<P extends string = string> = Readonly<
  Record<P, number>
>;

/** The size of the box a shape is drawn in. */
export interface ShapeSize {
  /** Its width. */
  readonly width: number;
  /** Its height. */
  readonly height: number;
}

/** A shape in hand, with the values it is placed with. */
export interface ShapeTool {
  /** Which shape. */
  shape: ShapeId;
  /**
   * The values it is placed with, where they differ from the defaults.
   * @default undefined — the shape's defaults
   */
  params?: ShapeParams;
}

/** What the shape menu offers: a drawing tool, or a shape of the catalogue. */
export type ShapePickerId = GraphicTool | ShapeId;

/** One value a shape is made of. */
export interface ShapeParam<P extends string = string> {
  /** Its key in the stored values. */
  readonly name: P;
  /** An integer, a ratio, or one coordinate of a point. */
  readonly kind: 'count' | 'ratio' | 'coordinate';
  /**
   * What a ratio, or a coordinate measured from the centre, is a ratio of.
   * @default undefined — a count, a ratio of nothing
   */
  readonly reference?: 'width' | 'height' | 'shorter side' | 'outer radius';
  /** The smallest value it takes, whatever the box. */
  readonly min: number;
  /** The largest value it takes, whatever the box. */
  readonly max: number;
  /** Its value when none is set. */
  readonly default: number;
  /**
   * A default read off the values declared before it, used in place of
   * `default`: the value follows them until it is set, as a star's inner
   * radius follows its count of points.
   * @default undefined — `default`
   */
  follows?(values: ShapeValues<P>): number;
}

/** A handle that changes a shape's values as it is dragged. */
export interface AdjustHandleDefinition<P extends string = string> {
  /** What the pointer is read along: one axis, a ray from the centre, or both axes. */
  readonly axis: 'x' | 'y' | 'ray' | 'free';
  /** Where it sits, in the unturned box, its top-left corner the origin. */
  at(size: ShapeSize, values: ShapeValues<P>): Point;
  /** What a pointer at `local`, in the same frame, sets: values within every limit. */
  drag(
    size: ShapeSize,
    values: ShapeValues<P>,
    local: Point,
  ): Partial<Record<P, number>>;
}

/** A shape drawn in its box: what is filled and stroked, and its holes. */
export interface ShapeGeometry {
  /** The closed contours that are filled and stroked. */
  readonly contours: readonly Contour[];
  /**
   * Holes, wound against `contours`, so a nonzero fill leaves them empty.
   * @default undefined — no hole
   */
  readonly holes?: readonly Contour[];
}

/** A shape of the catalogue: its values, its outline and its handles. */
export interface ShapeDefinition<P extends string = string> {
  /** Which shape. */
  readonly id: ShapeId;
  /** What a click places, in bond lengths. */
  readonly size: ShapeSize;
  /** Its values, in order: a default may read the values before it. */
  readonly params: ReadonlyArray<ShapeParam<P>>;
  /** Its adjust handles; a count has none. */
  readonly handles: ReadonlyArray<AdjustHandleDefinition<P>>;
  /**
   * Width over height of the undistorted shape, which a click and Shift keep.
   * @default undefined — `size` for a click, a square for Shift
   */
  aspect?(values: ShapeValues<P>): number;
  /**
   * The values drawn in a box of this size: the limits that follow the box,
   * applied when the shape is drawn and never stored.
   * @default undefined — no limit beyond each value's own range
   */
  pin?(size: ShapeSize, values: ShapeValues<P>): ShapeValues<P>;
  /** Its outline, in a box of this size, its top-left corner the origin. */
  outline(size: ShapeSize, values: ShapeValues<P>): ShapeGeometry;
}

/** Every shape of the catalogue, by name. */
export const SHAPES: Readonly<Record<ShapeId, ShapeDefinition>> = {
  ...BASIC_SHAPES,
  ...STAR_SHAPES,
  ...SYMBOL_SHAPES,
  ...SOLID_SHAPES,
  ...ARROW_SHAPES,
  ...CALLOUT_SHAPES,
};

/** A section of the shape menu. */
export type ShapeSectionId = 'lines' | 'basic' | 'arrows' | 'callouts';

/** A section of the shape menu, and what it offers. */
export interface ShapeSection {
  /** Which section. */
  readonly id: ShapeSectionId;
  /** What it offers, in order. */
  readonly entries: readonly ShapePickerId[];
}

/** The sections of the shape menu, in order. */
export const SHAPE_SECTIONS: readonly ShapeSection[] = [
  { id: 'lines', entries: ['line', 'polyline', 'curve', 'polygon'] },
  {
    id: 'basic',
    entries: [
      'rectangle',
      'rounded-rectangle',
      'ellipse',
      'circle',
      'triangle',
      'right-triangle',
      'diamond',
      'parallelogram',
      'trapezoid',
      'regular-polygon',
      'star',
      'plus',
      'donut',
      'cylinder',
      'cube',
    ],
  },
  {
    id: 'arrows',
    entries: ['block-arrow', 'double-arrow', 'chevron', 'pentagon-arrow'],
  },
  {
    id: 'callouts',
    entries: ['rectangle-callout', 'rounded-callout', 'oval-callout'],
  },
];

const SHAPE_ID_SET: ReadonlySet<string> = new Set(SHAPE_IDS);

/**
 * Whether a value names a shape of the catalogue.
 * @param value - What was read.
 * @returns True for a shape's name.
 */
export function isShapeId(value: unknown): value is ShapeId {
  return typeof value === 'string' && SHAPE_ID_SET.has(value);
}
