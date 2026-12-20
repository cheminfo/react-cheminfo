/**
 * Shapes a chemist draws by hand whose bends are gentle: a ring, each corner
 * turning by a full turn shared among its corners, and a zigzag chain, its
 * bonds at 120 degrees. In pixels, like the tolerance of the fit; sampled
 * by `deviceSamples` like the other shapes.
 */

import type { Point } from '../types.ts';

import type { DrawnShape } from './strokeShapes.ts';

/** How long a bond is drawn, in pixels: a side of a ring, a bond of a chain. */
const BOND = 20;

/**
 * A ring drawn in one stroke from a corner, round and back to it, its sides
 * a bond long: a ring of six turns by 60 degrees at each corner, a ring of
 * seven by 51. Its marks are its corners.
 * @param count - How many corners it has.
 * @returns The shape.
 */
export function drawnRing(count: number): DrawnShape {
  const radius = BOND / (2 * Math.sin(Math.PI / count));
  const corners: Point[] = [];
  for (let index = 0; index < count; index++) {
    // Turned off the axes, so no side runs along a row of pixels.
    const angle = (2 * Math.PI * index) / count + 0.3;
    corners.push({
      x: 40 + radius * Math.cos(angle),
      y: 40 + radius * Math.sin(angle),
    });
  }
  return {
    name: `ring of ${count}`,
    path: [...corners, corners[0] as Point],
    marks: corners,
    closed: true,
    turns: true,
  };
}

/**
 * A chain of six bonds drawn as a zigzag, each bond a bond long and at 120
 * degrees to the next, so the stroke turns by 60 degrees at each of its five
 * inner atoms. Its marks are those atoms.
 * @returns The shape.
 */
export function drawnChain(): DrawnShape {
  const path: Point[] = [];
  for (let index = 0; index <= 6; index++) {
    path.push({
      x: 10 + index * BOND * Math.cos(Math.PI / 6),
      y: 40 + (index % 2) * BOND * Math.sin(Math.PI / 6),
    });
  }
  return {
    name: 'zigzag chain',
    path,
    marks: path.slice(1, -1),
    closed: false,
    turns: true,
  };
}
