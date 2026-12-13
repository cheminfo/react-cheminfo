/**
 * The shapes drawn as solids: a cylinder and a cube. Their faces are separate
 * contours that share edges and never overlap, so each face is hit on its own
 * and a fill covers each once.
 */

import { clamp } from '../../format/core/clamp.ts';

import { Pen } from './pen.ts';
import type { ShapeDefinition } from './shapeCatalog.ts';

const DEPTH = {
  name: 'depth',
  kind: 'ratio',
  reference: 'shorter side',
  min: 0,
  max: 1,
  default: 0.25,
} as const;

const cylinder = {
  id: 'cylinder',
  size: { width: 1.5, height: 2 },
  params: [DEPTH],
  handles: [
    {
      // The front of the top: the depth is the top ellipse's height.
      axis: 'y',
      at: ({ width, height }, { depth }) => ({
        x: width / 2,
        y: depth * Math.min(width, height),
      }),
      drag: ({ width, height }, _values, local) => ({
        depth: clamp(local.y / Math.min(width, height), 0, 1),
      }),
    },
  ],
  outline: ({ width: w, height: h }, { depth }) => {
    const rim = depth * Math.min(w, h);
    const rx = w / 2;
    const ry = rim / 2;
    const body = new Pen(0, ry)
      .ellipseArc(rx, ry, rx, ry, Math.PI, 0)
      .line(w, h - ry)
      .ellipseArc(rx, h - ry, rx, ry, 0, Math.PI)
      .close();
    const top = new Pen(w, ry)
      .ellipseArc(rx, ry, rx, ry, 0, 2 * Math.PI)
      .close();
    return { contours: [body, top] };
  },
} as const satisfies ShapeDefinition<'depth'>;

const cube = {
  id: 'cube',
  size: { width: 2, height: 2 },
  params: [DEPTH],
  handles: [
    {
      axis: 'y',
      at: ({ width, height }, { depth }) => ({
        x: 0,
        y: depth * Math.min(width, height),
      }),
      drag: ({ width, height }, _values, local) => ({
        depth: clamp(local.y / Math.min(width, height), 0, 1),
      }),
    },
  ],
  outline: ({ width: w, height: h }, { depth }) => {
    const d = depth * Math.min(w, h);
    const front = new Pen(0, d)
      .line(w - d, d)
      .line(w - d, h)
      .line(0, h)
      .close();
    const top = new Pen(0, d)
      .line(d, 0)
      .line(w, 0)
      .line(w - d, d)
      .close();
    const side = new Pen(w - d, d)
      .line(w, 0)
      .line(w, h - d)
      .line(w - d, h)
      .close();
    return { contours: [front, top, side] };
  },
} as const satisfies ShapeDefinition<'depth'>;

/** The solids, by name. */
export const SOLID_SHAPES = { cylinder, cube };
