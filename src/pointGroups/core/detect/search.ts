import type { Mat3 } from '../../../crystal3d/core/mat3.ts';
import { closeGroup } from '../groups.ts';
import type { PointOperation } from '../operations.ts';
import { indexOfOperation, operationFromMatrix } from '../operations.ts';

import { candidateMatrices } from './candidates.ts';
import type { DetectedAtom } from './inventory.ts';
import { mapsOnto } from './inventory.ts';
import { exactGroup, fitOperation } from './refine.ts';

/**
 * How far two operation matrices may be and still be the same operation, for a
 * structure whose furthest atom is `radius` from the centre.
 *
 * An operation found at a distance tolerance is only nearly exact — a candidate
 * whose reference pair is off by the width of the tolerance turns by a little
 * too much — so the group has to be assembled with room for that, or a `C₃` and
 * its own square fail to compose back to the identity. Two operations count as
 * one when no atom can tell them apart at this tolerance, which is what ties
 * this to the distance the user set.
 * @param tolerance - How far an atom may land from its image, in ångström.
 * @param radius - How far the furthest atom is from the centre, in ångström.
 * @returns The matrix distance two operations may differ by, never under 1e-3.
 */
export function matrixTolerance(tolerance: number, radius: number): number {
  return Math.max(1e-3, tolerance / Math.max(1, radius));
}

/**
 * How far from `2πk/n` a matrix may turn and still be read as `Cₙᵏ`, in turns.
 *
 * Two fractions with denominators up to 16 are never closer than 1/240, so this
 * has to stay well under that or an axis would be read as the wrong order.
 */
export const ANGLE_TOLERANCE = 2e-3;

/** What the search found, and whether it composes into a group. */
export interface SearchResult {
  readonly operations: readonly PointOperation[];
  /** `false` when the operations do not close, which means the tolerance is too loose. */
  readonly closed: boolean;
}

/**
 * The group of a structure, or the operations found when they do not close.
 * @param atoms - The atoms, about their centroid.
 * @param tolerance - How far an atom may land from its image, in ångström.
 * @param maxOrder - The highest `Cₙ` a found matrix may stand for.
 * @returns The operations, and whether they closed into a group.
 */
export function closedOperations(
  atoms: readonly DetectedAtom[],
  tolerance: number,
  maxOrder: number,
): SearchResult {
  const found = generatorsFrom(atoms, tolerance, maxOrder);
  let group: readonly PointOperation[];
  try {
    group = closeGroup(found, {
      tolerance: matrixTolerance(tolerance, furthest(atoms)),
      angleTolerance: ANGLE_TOLERANCE,
    });
  } catch {
    // The operations found do not compose into a group, which means the
    // tolerance is too loose for this structure. Say so rather than invent one.
    return { operations: found, closed: false };
  }
  return { operations: exactOperations(group, maxOrder), closed: true };
}

/**
 * The operations of the exact group nearest a closed set.
 *
 * On a structure that is only nearly symmetric the set closes at the tolerance
 * but is not exact: its axes are a fraction of a degree from where they belong,
 * so a `C₂′` is not quite perpendicular to the principal axis, a `C₃` not quite
 * along the `C₆` it is the square of, and the group cannot be named. Exact,
 * every relation between the axes holds to rounding.
 * @param operations - A closed set, the identity among them.
 * @param maxOrder - The highest `Cₙ` a found matrix may stand for.
 * @returns The operations of the exact group, in the same order, or the set
 *   itself when it is exact already or its products do not form a group.
 */
function exactOperations(
  operations: readonly PointOperation[],
  maxOrder: number,
): readonly PointOperation[] {
  const matrices = new Array<Mat3>(operations.length);
  for (let index = 0; index < operations.length; index++) {
    matrices[index] = (operations[index] as PointOperation).matrix;
  }
  const exact = exactGroup(matrices);
  if (exact === null) return operations;
  const rebuilt = new Array<PointOperation>(operations.length);
  try {
    for (let index = 0; index < operations.length; index++) {
      const operation = operations[index] as PointOperation;
      rebuilt[index] = operationFromMatrix(exact[index] as Mat3, {
        // Kept in the sense it was found in, so no label changes with it.
        axis: operation.axis ?? undefined,
        maxOrder: 2 * maxOrder,
        angleTolerance: ANGLE_TOLERANCE,
      });
    }
  } catch {
    return operations;
  }
  return rebuilt;
}

/**
 * How far the furthest atom is from the centre.
 * @param atoms - The atoms, about their centroid.
 * @returns The distance in ångström, 0 when there is no atom.
 */
export function furthest(atoms: readonly DetectedAtom[]): number {
  let radius = 0;
  for (const atom of atoms) {
    const distance = Math.hypot(...atom.position);
    if (distance > radius) radius = distance;
  }
  return radius;
}

/**
 * Every operation the structure really has.
 *
 * A candidate that maps the molecule onto itself is an operation, so this list
 * is already the group; it is still closed afterwards, because a candidate whose
 * order is above `maxOrder` is refused and a group missing one operation is
 * worse than a slow one.
 * @param atoms - The atoms, about their centroid.
 * @param tolerance - How far an atom may land from its image, in ångström.
 * @param maxOrder - The highest `Cₙ` a found matrix may stand for.
 * @returns Every distinct operation found, in the order it was found.
 */
export function generatorsFrom(
  atoms: readonly DetectedAtom[],
  tolerance: number,
  maxOrder: number,
): PointOperation[] {
  const operations: PointOperation[] = [];
  const sameTolerance = matrixTolerance(tolerance, furthest(atoms));
  for (const candidate of candidateMatrices(atoms, tolerance)) {
    if (!mapsOnto(atoms, candidate, tolerance)) continue;
    // Fitted over every atom rather than the two it was built from, unless
    // the fit no longer maps the structure, which only a degenerate one does.
    const fitted = fitOperation(atoms, candidate);
    const matrix = mapsOnto(atoms, fitted, tolerance) ? fitted : candidate;
    let operation: PointOperation;
    try {
      operation = operationFromMatrix(matrix, {
        maxOrder: 2 * maxOrder,
        // A candidate accepted at this tolerance is only nearly an operation,
        // so the angle it turns by is only nearly 2πk/n.
        angleTolerance: ANGLE_TOLERANCE,
      });
    } catch {
      // An axis of an order no point group of this size has: not an operation.
      continue;
    }
    // Two candidates that snap to the same operation are one generator.
    const same = indexOfOperation(operations, operation, sameTolerance);
    if (same === -1) {
      operations.push(operation);
    }
  }
  return operations;
}
