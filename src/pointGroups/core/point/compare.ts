import type { Mat3 } from '../../../crystal3d/core/mat3.ts';
import { matrixDistance } from '../../../crystal3d/core/mat3.ts';

import type { PointOperation } from './operation.ts';

/**
 * Whether two operations are the same to `tolerance`, compared on their matrices.
 * @param a - The first operation.
 * @param b - The second operation.
 * @param tolerance - The largest Frobenius distance between the two matrices.
 * @returns Whether they are one operation.
 */
export function sameOperation(
  a: PointOperation,
  b: PointOperation,
  tolerance = 1e-6,
): boolean {
  return matrixDistance(a.matrix, b.matrix) <= tolerance;
}

/**
 * The index of the first operation equal to `operation`, or −1.
 * @param operations - The operations searched.
 * @param operation - The operation looked for.
 * @param tolerance - The largest Frobenius distance between two matrices.
 * @returns The index, or −1 when no operation matches.
 */
export function indexOfOperation(
  operations: readonly PointOperation[],
  operation: PointOperation,
  tolerance = 1e-6,
): number {
  for (let i = 0; i < operations.length; i++) {
    if (sameOperation(operations[i] as PointOperation, operation, tolerance)) {
      return i;
    }
  }
  return -1;
}

/**
 * How far a product of a group's operations may lie from the operation it is,
 * as a Frobenius distance between matrices, when the operations were read off
 * a molecule.
 *
 * An operation the detector finds turns by an exact angle, but about an axis
 * only as exact as the coordinates; its products carry that error, and more
 * at a loose tolerance. Two distinct operations of a catalogued group are
 * never closer than 1.08 — `C₈` and `C₈²`, or two of `D₈ₕ`'s mirrors 22.5°
 * apart — so half of that still finds the right one, and never another.
 */
export const MATCH_TOLERANCE = 0.5;

/**
 * The index of the operation whose matrix is nearest `matrix`, or −1 when
 * none is within `tolerance`.
 * @param operations - The operations searched.
 * @param matrix - The matrix looked for, typically a product never read back
 *   as an operation.
 * @param tolerance - The largest Frobenius distance accepted.
 * @returns The index of the nearest operation, or −1.
 */
export function indexOfNearestMatrix(
  operations: readonly PointOperation[],
  matrix: Mat3,
  tolerance: number,
): number {
  let nearest = -1;
  let shortest = tolerance;
  for (let i = 0; i < operations.length; i++) {
    const distance = matrixDistance(
      (operations[i] as PointOperation).matrix,
      matrix,
    );
    if (distance <= shortest) {
      nearest = i;
      shortest = distance;
    }
  }
  return nearest;
}
