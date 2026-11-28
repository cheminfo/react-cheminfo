/**
 * Directions on the drawing plane: an angle from one point to another, the
 * point at an angle and a distance, an angle brought into one turn or snapped
 * to a step. Angles are in radians and turn clockwise on screen, since y grows
 * downwards.
 */

import type { Point } from './types.ts';

/**
 * The direction from one point to another.
 * @param from - Where the direction starts.
 * @param to - Where it points.
 * @returns The angle in radians, clockwise on screen since y grows downwards.
 */
export function angleTo(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/**
 * The point at a given angle and distance from another.
 * @param origin - Where to start.
 * @param angle - Direction, in radians.
 * @param length - How far.
 * @returns The point reached.
 */
export function polar(origin: Point, angle: number, length: number): Point {
  return {
    x: origin.x + Math.cos(angle) * length,
    y: origin.y + Math.sin(angle) * length,
  };
}

/**
 * An angle brought into [0, 2π).
 * @param angle - Any angle, in radians.
 * @returns The same direction, in [0, 2π).
 */
export function normalizeAngle(angle: number): number {
  const turn = 2 * Math.PI;
  const value = angle % turn;
  return value < 0 ? value + turn : value;
}

/**
 * An angle rounded to the nearest multiple of a step.
 * @param angle - Any angle, in radians.
 * @param step - The step, in radians.
 * @returns The snapped angle.
 */
export function snapAngle(angle: number, step: number): number {
  return Math.round(angle / step) * step;
}
