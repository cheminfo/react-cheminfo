/**
 * The basic shapes of the catalogue: triangles, a diamond, a parallelogram and
 * a trapezoid, each drawn clockwise in its box, y pointing down.
 */

import { clamp } from '../../format/core/clamp.ts';

import { Pen } from './pen.ts';
import type {
  AdjustHandleDefinition,
  ShapeDefinition,
  ShapeGeometry,
  ShapeSize,
  ShapeValues,
} from './shapeCatalog.ts';

const APEX_HANDLE: AdjustHandleDefinition<'apex'> = {
  axis: 'x',
  at: ({ width }, { apex }) => ({ x: apex * width, y: 0 }),
  drag: ({ width }, _values, local) => ({
    apex: clamp(local.x / width, 0, 1),
  }),
};

const triangle = {
  id: 'triangle',
  size: { width: 2, height: Math.sqrt(3) },
  params: [
    {
      name: 'apex',
      kind: 'ratio',
      reference: 'width',
      min: 0,
      max: 1,
      default: 0.5,
    },
  ],
  handles: [APEX_HANDLE],
  aspect: () => 2 / Math.sqrt(3),
  outline: triangleOutline,
} as const satisfies ShapeDefinition<'apex'>;

const rightTriangle = {
  id: 'right-triangle',
  size: { width: 2, height: 2 },
  params: [
    {
      name: 'apex',
      kind: 'ratio',
      reference: 'width',
      min: 0,
      max: 1,
      default: 0,
    },
  ],
  handles: [APEX_HANDLE],
  outline: triangleOutline,
} as const satisfies ShapeDefinition<'apex'>;

const diamond = {
  id: 'diamond',
  size: { width: 2, height: 2 },
  params: [],
  handles: [],
  outline: ({ width: w, height: h }) => ({
    contours: [
      new Pen(w / 2, 0)
        .line(w, h / 2)
        .line(w / 2, h)
        .line(0, h / 2)
        .close(),
    ],
  }),
} as const satisfies ShapeDefinition<never>;

const parallelogram = {
  id: 'parallelogram',
  size: { width: 2.5, height: 1.5 },
  params: [
    {
      name: 'slant',
      kind: 'ratio',
      reference: 'shorter side',
      min: -10,
      max: 10,
      default: 0.25,
    },
  ],
  handles: [
    {
      // The middle of the top edge reads the lean through zero, both ways.
      axis: 'x',
      at: ({ width, height }, { slant }) => ({
        x: width / 2 + (slant * Math.min(width, height)) / 2,
        y: 0,
      }),
      drag: ({ width, height }, _values, local) => {
        const side = Math.min(width, height);
        const reach = width / side;
        return {
          slant: clamp((2 * (local.x - width / 2)) / side, -reach, reach),
        };
      },
    },
  ],
  pin: ({ width, height }, values) => {
    const reach = width / Math.min(width, height);
    return { ...values, slant: clamp(values.slant, -reach, reach) };
  },
  outline: ({ width: w, height: h }, { slant }) => {
    const lean = slant * Math.min(w, h);
    const left = Math.max(lean, 0);
    const right = w + Math.min(lean, 0);
    return {
      contours: [
        new Pen(left, 0)
          .line(right, 0)
          .line(right - lean, h)
          .line(left - lean, h)
          .close(),
      ],
    };
  },
} as const satisfies ShapeDefinition<'slant'>;

const trapezoid = {
  id: 'trapezoid',
  size: { width: 2.5, height: 1.5 },
  params: [
    {
      name: 'inset',
      kind: 'ratio',
      reference: 'shorter side',
      min: 0,
      max: 10,
      default: 0.25,
    },
  ],
  handles: [
    {
      axis: 'x',
      at: ({ width, height }, { inset }) => ({
        x: inset * Math.min(width, height),
        y: 0,
      }),
      drag: ({ width, height }, _values, local) => {
        const side = Math.min(width, height);
        return { inset: clamp(local.x / side, 0, width / (2 * side)) };
      },
    },
  ],
  pin: ({ width, height }, values) => ({
    ...values,
    inset: Math.min(values.inset, width / (2 * Math.min(width, height))),
  }),
  outline: ({ width: w, height: h }, { inset }) => {
    const top = inset * Math.min(w, h);
    return {
      contours: [
        new Pen(top, 0)
          .line(w - top, 0)
          .line(w, h)
          .line(0, h)
          .close(),
      ],
    };
  },
} as const satisfies ShapeDefinition<'inset'>;

/** The basic shapes, by name. */
export const BASIC_SHAPES = {
  triangle,
  'right-triangle': rightTriangle,
  diamond,
  parallelogram,
  trapezoid,
};

// The apex runs along the top edge: at 0 the right angle is bottom left, at 1
// bottom right.
function triangleOutline(
  { width: w, height: h }: ShapeSize,
  { apex }: ShapeValues<'apex'>,
): ShapeGeometry {
  return { contours: [new Pen(apex * w, 0).line(w, h).line(0, h).close()] };
}
