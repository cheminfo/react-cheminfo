/**
 * A plus and a donut, drawn clockwise in their box, y pointing down, the
 * donut's hole the other way, so a nonzero fill leaves it empty.
 */

import { clamp } from '../../format/core/clamp.ts';

import { Pen } from './pen.ts';
import type { ShapeDefinition } from './shapeCatalog.ts';

const plus = {
  id: 'plus',
  size: { width: 2, height: 2 },
  params: [
    {
      name: 'arm',
      kind: 'ratio',
      reference: 'shorter side',
      min: 0.05,
      max: 1,
      default: 1 / 3,
    },
  ],
  handles: [
    {
      axis: 'x',
      at: ({ width, height }, { arm }) => ({
        x: (width - arm * Math.min(width, height)) / 2,
        y: 0,
      }),
      drag: ({ width, height }, _values, local) => ({
        arm: clamp((width - 2 * local.x) / Math.min(width, height), 0.05, 1),
      }),
    },
  ],
  outline: ({ width: w, height: h }, { arm }) => {
    const thickness = arm * Math.min(w, h);
    const x1 = (w - thickness) / 2;
    const x2 = (w + thickness) / 2;
    const y1 = (h - thickness) / 2;
    const y2 = (h + thickness) / 2;
    return {
      contours: [
        new Pen(x1, 0)
          .line(x2, 0)
          .line(x2, y1)
          .line(w, y1)
          .line(w, y2)
          .line(x2, y2)
          .line(x2, h)
          .line(x1, h)
          .line(x1, y2)
          .line(0, y2)
          .line(0, y1)
          .line(x1, y1)
          .close(),
      ],
    };
  },
} as const satisfies ShapeDefinition<'arm'>;

const donut = {
  id: 'donut',
  size: { width: 2, height: 2 },
  params: [
    {
      name: 'thickness',
      kind: 'ratio',
      reference: 'shorter side',
      min: 0.05,
      max: 0.5,
      default: 0.25,
    },
  ],
  handles: [
    {
      axis: 'x',
      at: ({ width, height }, { thickness }) => ({
        x: thickness * Math.min(width, height),
        y: height / 2,
      }),
      drag: ({ width, height }, _values, local) => ({
        thickness: clamp(local.x / Math.min(width, height), 0.05, 0.5),
      }),
    },
  ],
  outline: ({ width: w, height: h }, { thickness }) => {
    const ring = thickness * Math.min(w, h);
    const rx = w / 2;
    const ry = h / 2;
    return {
      contours: [
        new Pen(w, ry).ellipseArc(rx, ry, rx, ry, 0, 2 * Math.PI).close(),
      ],
      holes: [
        new Pen(w - ring, ry)
          .ellipseArc(rx, ry, rx - ring, ry - ring, 0, -2 * Math.PI)
          .close(),
      ],
    };
  },
} as const satisfies ShapeDefinition<'thickness'>;

/** The plus and the donut, by name. */
export const SYMBOL_SHAPES = { plus, donut };
