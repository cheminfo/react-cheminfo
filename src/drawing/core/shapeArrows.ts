/**
 * The arrows of the catalogue, pointing right before they are turned: a block
 * arrow, a double one, a chevron and a pentagon. A head is a ratio of the
 * shorter side, so an arrow stretched along its length keeps its head, as in
 * PowerPoint, and it is held within the arrow when the arrow is drawn, never
 * when it is stored: squashed and stretched back, the arrow is as it was.
 */

import { clamp } from '../../format/core/clamp.ts';

import { Pen } from './pen.ts';
import type {
  AdjustHandleDefinition,
  ShapeDefinition,
  ShapeParam,
} from './shapeCatalog.ts';

const SHAFT: ShapeParam<'shaft'> = {
  name: 'shaft',
  kind: 'ratio',
  reference: 'height',
  min: 0.05,
  max: 1,
  default: 0.5,
};

// How long a head or a point is, as a share of the shorter side.
const HEAD_LENGTH = {
  kind: 'ratio',
  reference: 'shorter side',
  min: 0,
  max: 10,
  default: 0.5,
} as const;

const HEAD: ShapeParam<'head'> = { name: 'head', ...HEAD_LENGTH };

const POINT: ShapeParam<'point'> = { name: 'point', ...HEAD_LENGTH };

const blockArrow = {
  id: 'block-arrow',
  size: { width: 3, height: 1.5 },
  params: [SHAFT, HEAD],
  handles: [headHandle(1), shaftHandle(0)],
  pin: (size, values) => ({
    ...values,
    head: headWithin(size, values.head, 1),
  }),
  outline: ({ width: w, height: h }, { shaft, head }) => {
    const neck = w - head * Math.min(w, h);
    const y1 = (h * (1 - shaft)) / 2;
    const y2 = h - y1;
    return {
      contours: [
        new Pen(0, y1)
          .line(neck, y1)
          .line(neck, 0)
          .line(w, h / 2)
          .line(neck, h)
          .line(neck, y2)
          .line(0, y2)
          .close(),
      ],
    };
  },
} as const satisfies ShapeDefinition<'shaft' | 'head'>;

const doubleArrow = {
  id: 'double-arrow',
  size: { width: 3.5, height: 1.5 },
  params: [SHAFT, HEAD],
  handles: [headHandle(2), shaftHandle(0.5)],
  pin: (size, values) => ({
    ...values,
    head: headWithin(size, values.head, 2),
  }),
  outline: ({ width: w, height: h }, { shaft, head }) => {
    const left = head * Math.min(w, h);
    const right = w - left;
    const y1 = (h * (1 - shaft)) / 2;
    const y2 = h - y1;
    return {
      contours: [
        new Pen(0, h / 2)
          .line(left, 0)
          .line(left, y1)
          .line(right, y1)
          .line(right, 0)
          .line(w, h / 2)
          .line(right, h)
          .line(right, y2)
          .line(left, y2)
          .line(left, h)
          .close(),
      ],
    };
  },
} as const satisfies ShapeDefinition<'shaft' | 'head'>;

const chevron = {
  id: 'chevron',
  size: { width: 2.5, height: 1.5 },
  params: [POINT],
  handles: [pointHandle()],
  pin: (size, values) => ({
    ...values,
    point: headWithin(size, values.point, 1),
  }),
  outline: ({ width: w, height: h }, { point }) => {
    const d = point * Math.min(w, h);
    return {
      contours: [
        new Pen(0, 0)
          .line(w - d, 0)
          .line(w, h / 2)
          .line(w - d, h)
          .line(0, h)
          .line(d, h / 2)
          .close(),
      ],
    };
  },
} as const satisfies ShapeDefinition<'point'>;

const pentagonArrow = {
  ...chevron,
  id: 'pentagon-arrow',
  outline: ({ width: w, height: h }, { point }) => {
    const d = point * Math.min(w, h);
    return {
      contours: [
        new Pen(0, 0)
          .line(w - d, 0)
          .line(w, h / 2)
          .line(w - d, h)
          .line(0, h)
          .close(),
      ],
    };
  },
} as const satisfies ShapeDefinition<'point'>;

/** The arrows, by name. */
export const ARROW_SHAPES = {
  'block-arrow': blockArrow,
  'double-arrow': doubleArrow,
  chevron,
  'pentagon-arrow': pentagonArrow,
};

// A head no longer than the arrow, or than half of it when there are two.
function headWithin(
  { width, height }: { width: number; height: number },
  head: number,
  heads: number,
): number {
  return Math.min(head, width / (heads * Math.min(width, height)));
}

// The right head's neck, on the top edge.
function headHandle(heads: number): AdjustHandleDefinition<'head'> {
  return {
    axis: 'x',
    at: ({ width, height }, { head }) => ({
      x: width - head * Math.min(width, height),
      y: 0,
    }),
    drag: (size, _values, local) => ({
      head: headWithin(
        size,
        Math.max((size.width - local.x) / Math.min(size.width, size.height), 0),
        heads,
      ),
    }),
  };
}

// The top of the shaft, on the left edge, or across the middle with two heads.
function shaftHandle(across: number): AdjustHandleDefinition<'shaft'> {
  return {
    axis: 'y',
    at: ({ width, height }, { shaft }) => ({
      x: width * across,
      y: (height * (1 - shaft)) / 2,
    }),
    drag: ({ height }, _values, local) => ({
      shaft: clamp(1 - (2 * local.y) / height, 0.05, 1),
    }),
  };
}

function pointHandle(): AdjustHandleDefinition<'point'> {
  return {
    axis: 'x',
    at: ({ width, height }, { point }) => ({
      x: width - point * Math.min(width, height),
      y: 0,
    }),
    drag: (size, _values, local) => ({
      point: headWithin(
        size,
        Math.max((size.width - local.x) / Math.min(size.width, size.height), 0),
        1,
      ),
    }),
  };
}
