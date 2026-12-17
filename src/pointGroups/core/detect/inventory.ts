import type { Mat3 } from '../../../crystal3d/core/mat3.ts';
import type { Vec3 } from '../../../crystal3d/core/vec3.ts';
import {
  collinear,
  subtractVectors,
  vectorDistance,
  vectorNorm,
} from '../../../crystal3d/core/vec3.ts';

/** One atom, as the detector sees it: an element and a position from the centroid. */
export interface DetectedAtom {
  readonly element: string;
  readonly position: Vec3;
}

/** An axis and the highest-order rotation found on it. */
export interface AxisFinding {
  readonly axis: Vec3;
  readonly order: number;
}

/** What the tolerance means, and how far a search goes. */
export interface DetectionOptions {
  /**
   * How far an atom may land from the atom it maps onto, in ångström, for an
   * atom 2 Å from the centre. It grows with the radius, because a misalignment
   * of a given angle displaces a distant atom further: a flat tolerance is
   * either too tight for a cage or too loose for a hydride.
   * @default 0.1
   */
  readonly tolerance?: number;
  /**
   * The highest `Cₙ` a found matrix may stand for.
   * @default 8
   */
  readonly maxOrder?: number;
}

/**
 * Every atom moved so the centroid, which every operation fixes, is the origin.
 * @param positions - Cartesian coordinates in ångström.
 * @param elements - One element symbol per position.
 * @throws {RangeError} When `positions` and `elements` differ in length.
 * @returns One atom per position, in the same order, about the centroid.
 */
export function centreAtoms(
  positions: readonly Vec3[],
  elements: readonly string[],
): DetectedAtom[] {
  if (positions.length !== elements.length) {
    throw new RangeError('every position needs an element symbol');
  }
  let x = 0;
  let y = 0;
  let z = 0;
  for (const position of positions) {
    x += position[0];
    y += position[1];
    z += position[2];
  }
  const count = positions.length || 1;
  const centre: Vec3 = [x / count, y / count, z / count];
  return positions.map((position, index) => ({
    element: elements[index] as string,
    position: subtractVectors(position, centre),
  }));
}

/**
 * Whether the matrix maps every atom onto an atom of the same element.
 *
 * An atom at the centre is fixed by every operation, and still has to be of the
 * element it maps onto, which it is because it maps onto itself.
 * @param atoms - The atoms, about their centroid.
 * @param matrix - The candidate operation, a Cartesian matrix.
 * @param tolerance - How far an image may land from an atom, in ångström, at
 *   2 Å from the centre; it grows with the radius beyond that.
 * @returns Whether every image lands on an atom of the same element.
 */
export function mapsOnto(
  atoms: readonly DetectedAtom[],
  matrix: Mat3,
  tolerance: number,
): boolean {
  for (const atom of atoms) {
    const [x, y, z] = atom.position;
    const image: Vec3 = [
      matrix[0][0] * x + matrix[0][1] * y + matrix[0][2] * z,
      matrix[1][0] * x + matrix[1][1] * y + matrix[1][2] * z,
      matrix[2][0] * x + matrix[2][1] * y + matrix[2][2] * z,
    ];
    const allowed = tolerance * Math.max(1, vectorNorm(atom.position) / 2);
    let hit = false;
    for (const other of atoms) {
      if (other.element !== atom.element) continue;
      if (vectorDistance(other.position, image) > allowed) continue;
      hit = true;
      break;
    }
    if (!hit) return false;
  }
  return true;
}

/**
 * Whether every atom lies on one line, which the two continuous groups need.
 * @param atoms - The atoms, about their centroid.
 * @returns Whether they are collinear, which is true for fewer than three.
 */
export function isLinear(atoms: readonly DetectedAtom[]): boolean {
  return collinear(atoms.map((atom) => atom.position));
}
