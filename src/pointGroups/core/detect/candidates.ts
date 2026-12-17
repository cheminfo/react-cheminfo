import type { Mat3 } from '../../../crystal3d/core/mat3.ts';
import {
  multiplyMatrices,
  transposeMatrix,
} from '../../../crystal3d/core/mat3.ts';
import type { Vec3 } from '../../../crystal3d/core/vec3.ts';
import {
  crossProduct,
  dotProduct,
  normalizeVector,
  scaleVector,
  subtractVectors,
  vectorNorm,
} from '../../../crystal3d/core/vec3.ts';

import type { DetectedAtom } from './inventory.ts';

/**
 * Every matrix that could be a symmetry operation of this structure.
 *
 * An operation is fixed by where it sends **two** atoms: one reference atom `a`
 * and one atom `b` not on the same line through the centre. So every candidate
 * comes from a pair `(a′, b′)` at the same distances and the same angle, and
 * each pair gives exactly two matrices — one proper and one improper. Nothing
 * is guessed, so nothing is missed: the `C₃` of an icosahedron through a face,
 * which no axis through an atom or a pair of atoms points along, is found like
 * any other.
 * @param atoms - The atoms, about their centroid.
 * @param tolerance - How far an atom may land from its image, in ångström.
 * @returns Two matrices per matching pair, the proper one first; none when
 *   every atom lies on one line through the centre.
 */
export function candidateMatrices(
  atoms: readonly DetectedAtom[],
  tolerance: number,
): Mat3[] {
  // An atom within the tolerance of the centre is fixed by every operation, so
  // the direction to it is noise and no frame may be built on it: the carbon of
  // a computed methane sits 10⁻⁴ Å off its centroid.
  const offCentre = atoms.filter(
    (atom) => vectorNorm(atom.position) > tolerance,
  );
  const first = chooseReference(offCentre, tolerance);
  if (first === null) return [];
  const second = chooseSecond(offCentre, first);
  if (second === null) return [];
  const base = transposeMatrix(
    orthonormalFrame(first.position, second.position),
  );
  const radiusA = vectorNorm(first.position);
  const radiusB = vectorNorm(second.position);
  const angle = dotProduct(first.position, second.position);
  const slack = tolerance * (radiusA + radiusB + 2);
  const found: Mat3[] = [];
  for (const a of offCentre) {
    if (a.element !== first.element) continue;
    if (Math.abs(vectorNorm(a.position) - radiusA) > slack) continue;
    for (const b of offCentre) {
      if (b.element !== second.element) continue;
      if (Math.abs(vectorNorm(b.position) - radiusB) > slack) continue;
      if (Math.abs(dotProduct(a.position, b.position) - angle) > slack) {
        continue;
      }
      const frame = orthonormalFrame(a.position, b.position);
      if (frame === null) continue;
      found.push(
        multiplyMatrices(frame, base),
        multiplyMatrices(mirrored(frame), base),
      );
    }
  }
  return found;
}

/**
 * The reference atom: one of the rarest element at its distance, so that the
 * pair search has as few candidates as possible.
 * @param atoms - The atoms off the centre.
 * @param tolerance - How far apart two distances may be and still be one, so
 *   that an orbit read off a computed structure is still counted as one.
 * @returns The atom with the fewest alike, or `null` when there is none.
 */
function chooseReference(
  atoms: readonly DetectedAtom[],
  tolerance: number,
): DetectedAtom | null {
  let best: DetectedAtom | null = null;
  let fewest = Infinity;
  for (const atom of atoms) {
    let alike = 0;
    for (const other of atoms) {
      if (other.element !== atom.element) continue;
      if (
        Math.abs(vectorNorm(other.position) - vectorNorm(atom.position)) >
        tolerance
      ) {
        continue;
      }
      alike++;
    }
    if (alike >= fewest) continue;
    fewest = alike;
    best = atom;
  }
  return best;
}

/**
 * The second reference: the atom furthest from the line through the first.
 * @param atoms - The atoms off the centre.
 * @param first - The reference atom.
 * @returns That atom, or `null` when every atom lies on the line.
 */
function chooseSecond(
  atoms: readonly DetectedAtom[],
  first: DetectedAtom,
): DetectedAtom | null {
  let best: DetectedAtom | null = null;
  let furthest = 1e-6;
  for (const atom of atoms) {
    const offLine = vectorNorm(crossProduct(first.position, atom.position));
    if (offLine <= furthest) continue;
    furthest = offLine;
    best = atom;
  }
  return best;
}

/**
 * The frame `[û₁ û₂ û₃]` as columns, with û₁ along `a` and `b` in the û₁û₂ plane.
 * @param a - The direction û₁ is taken along.
 * @param b - A second direction, not along `a`.
 * @returns The right-handed frame, as a rotation matrix.
 */
function orthonormalFrame(a: Vec3, b: Vec3): Mat3 {
  const u1 = normalizeVector(a);
  const u2 = normalizeVector(
    subtractVectors(b, scaleVector(u1, dotProduct(b, u1))),
  );
  const u3 = crossProduct(u1, u2);
  return [
    [u1[0], u2[0], u3[0]],
    [u1[1], u2[1], u3[1]],
    [u1[2], u2[2], u3[2]],
  ];
}

/**
 * The same frame with û₃ reversed, which turns a rotation into an improper one.
 * @param frame - A frame from `orthonormalFrame`.
 * @returns The frame with its third column negated.
 */
function mirrored(frame: Mat3): Mat3 {
  return [
    [frame[0][0], frame[0][1], -frame[0][2]],
    [frame[1][0], frame[1][1], -frame[1][2]],
    [frame[2][0], frame[2][1], -frame[2][2]],
  ];
}
