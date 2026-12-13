/**
 * The callouts: a rectangle, a rounded rectangle and an oval, each with a
 * tail running to a tip that is free to leave the box. The tip is measured
 * from the middle of the box, in ratios of its width and its height, so it
 * stays where it was against the box when the box is stretched.
 */

import { clamp } from '../../format/core/clamp.ts';

import { Pen } from './pen.ts';
import type {
  AdjustHandleDefinition,
  ShapeDefinition,
  ShapeGeometry,
  ShapeParam,
  ShapeSize,
} from './shapeCatalog.ts';
import type { Point } from './types.ts';

/** How far the tip may go from the middle, in widths and heights. */
const TIP_REACH = 5;

/** How far either side of the tip's direction an oval's arc stops, in radians. */
const OVAL_GAP = Math.PI / 12;

const TIP_X: ShapeParam<'tipX'> = {
  name: 'tipX',
  kind: 'coordinate',
  reference: 'width',
  min: -TIP_REACH,
  max: TIP_REACH,
  default: -0.20833,
};

const TIP_Y: ShapeParam<'tipY'> = {
  name: 'tipY',
  kind: 'coordinate',
  reference: 'height',
  min: -TIP_REACH,
  max: TIP_REACH,
  default: 0.625,
};

const TIP_HANDLE: AdjustHandleDefinition<'tipX' | 'tipY'> = {
  axis: 'free',
  at: (size, { tipX, tipY }) => tipOf(size, tipX, tipY),
  drag: ({ width, height }, _values, local) => ({
    tipX: clamp((local.x - width / 2) / width, -TIP_REACH, TIP_REACH),
    tipY: clamp((local.y - height / 2) / height, -TIP_REACH, TIP_REACH),
  }),
};

const rectangleCallout = {
  id: 'rectangle-callout',
  size: { width: 3, height: 2 },
  params: [TIP_X, TIP_Y],
  handles: [TIP_HANDLE],
  outline: (size, { tipX, tipY }) => boxCallout(size, 0, tipX, tipY),
} as const satisfies ShapeDefinition<'tipX' | 'tipY'>;

const roundedCallout = {
  id: 'rounded-callout',
  size: { width: 3, height: 2 },
  params: [
    TIP_X,
    TIP_Y,
    {
      name: 'radius',
      kind: 'ratio',
      reference: 'shorter side',
      min: 0,
      max: 0.5,
      default: 1 / 6,
    },
  ],
  handles: [
    TIP_HANDLE,
    {
      axis: 'x',
      at: ({ width, height }, { radius }) => ({
        x: radius * Math.min(width, height),
        y: 0,
      }),
      drag: ({ width, height }, _values, local) => ({
        radius: clamp(local.x / Math.min(width, height), 0, 0.5),
      }),
    },
  ],
  outline: (size, { tipX, tipY, radius }) =>
    boxCallout(size, radius * Math.min(size.width, size.height), tipX, tipY),
} as const satisfies ShapeDefinition<'tipX' | 'tipY' | 'radius'>;

const ovalCallout = {
  id: 'oval-callout',
  size: { width: 3, height: 2 },
  params: [TIP_X, TIP_Y],
  handles: [TIP_HANDLE],
  outline: (size, { tipX, tipY }) => {
    const rx = size.width / 2;
    const ry = size.height / 2;
    const tip = tipOf(size, tipX, tipY);
    const toward = Math.atan2((tip.y - ry) / ry, (tip.x - rx) / rx);
    const from = toward + OVAL_GAP;
    const pen = new Pen(rx + rx * Math.cos(from), ry + ry * Math.sin(from))
      .ellipseArc(rx, ry, rx, ry, from, toward - OVAL_GAP + 2 * Math.PI)
      .line(tip.x, tip.y);
    return { contours: [pen.close()] };
  },
} as const satisfies ShapeDefinition<'tipX' | 'tipY'>;

/** The callouts, by name. */
export const CALLOUT_SHAPES = {
  'rectangle-callout': rectangleCallout,
  'rounded-callout': roundedCallout,
  'oval-callout': ovalCallout,
};

function tipOf(
  { width, height }: ShapeSize,
  tipX: number,
  tipY: number,
): Point {
  return { x: width / 2 + tipX * width, y: height / 2 + tipY * height };
}

/** One side of a callout's box, as its outline walks it. */
interface BoxSide {
  /** The axis it runs along. */
  axis: 'x' | 'y';
  /** Where it stands on the other axis. */
  at: number;
  /** Its length. */
  length: number;
  /** Which way the outline walks it: 1 along its axis, -1 against it. */
  way: 1 | -1;
}

// A rectangle, its corners rounded by `radius`, walked clockwise from the top
// left, with its tail on the side facing the tip.
function boxCallout(
  size: ShapeSize,
  radius: number,
  tipX: number,
  tipY: number,
): ShapeGeometry {
  const { width: w, height: h } = size;
  const tip = tipOf(size, tipX, tipY);
  const side = facing(tipX, tipY);
  const r = radius;
  const pen = new Pen(r, 0);
  if (side === 'top') {
    tail(pen, tip, r, { axis: 'x', at: 0, length: w, way: 1 });
  }
  corner(pen, { x: w - r, y: r }, r, -Math.PI / 2, { x: w, y: 0 });
  if (side === 'right') {
    tail(pen, tip, r, { axis: 'y', at: w, length: h, way: 1 });
  }
  corner(pen, { x: w - r, y: h - r }, r, 0, { x: w, y: h });
  if (side === 'bottom') {
    tail(pen, tip, r, { axis: 'x', at: h, length: w, way: -1 });
  }
  corner(pen, { x: r, y: h - r }, r, Math.PI / 2, { x: 0, y: h });
  if (side === 'left') {
    tail(pen, tip, r, { axis: 'y', at: 0, length: h, way: -1 });
  }
  if (r > 0) pen.arc(r, r, r, Math.PI, 1.5 * Math.PI);
  return { contours: [pen.close()] };
}

// The side facing the tip: the one its larger offset, in widths and heights,
// points at.
function facing(
  tipX: number,
  tipY: number,
): 'top' | 'right' | 'bottom' | 'left' {
  if (Math.abs(tipY) > Math.abs(tipX)) return tipY < 0 ? 'top' : 'bottom';
  return tipX < 0 ? 'left' : 'right';
}

// A side's tail: to its base, out to the tip and back. The base is a quarter
// of what the corners leave of the side, centred on the tip's projection and
// kept clear of the corners; a tip inside the box makes the tail a notch.
function tail(pen: Pen, tip: Point, radius: number, side: BoxSide): void {
  const { axis, at, length, way } = side;
  const base = (length - 2 * radius) / 4;
  const centre = clamp(
    axis === 'x' ? tip.x : tip.y,
    radius + base / 2,
    length - radius - base / 2,
  );
  const first = centre - (way * base) / 2;
  const last = centre + (way * base) / 2;
  if (axis === 'x') {
    pen.line(first, at).line(tip.x, tip.y).line(last, at);
  } else {
    pen.line(at, first).line(tip.x, tip.y).line(at, last);
  }
}

// A corner of the box: a quarter circle from `from`, clockwise, or the corner
// itself when it is not rounded.
function corner(
  pen: Pen,
  centre: Point,
  radius: number,
  from: number,
  point: Point,
): void {
  if (radius > 0) {
    pen.arc(centre.x, centre.y, radius, from, from + Math.PI / 2);
  } else {
    pen.line(point.x, point.y);
  }
}
