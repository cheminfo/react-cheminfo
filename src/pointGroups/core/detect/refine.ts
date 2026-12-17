import type { Matrix } from 'ml-matrix';
import { SingularValueDecomposition } from 'ml-matrix';

import type { Mat3 } from '../../../crystal3d/core/mat3.ts';
import {
  applyMatrix,
  matrixDeterminant,
  matrixDistance,
  multiplyMatrices,
} from '../../../crystal3d/core/mat3.ts';
import type { Vec3 } from '../../../crystal3d/core/vec3.ts';
import { vectorDistance } from '../../../crystal3d/core/vec3.ts';

import type { DetectedAtom } from './inventory.ts';

/**
 * How near a product of two operations must land to the operation it is. Two
 * operations of a group with no axis above order 16 are never closer than 0.55,
 * two turns about one axis a sixteenth apart, so a product within 0.25 of one
 * of them can be no other.
 */
const PRODUCT_TOLERANCE = 0.25;

/** Products all landing this near their operation: the group is exact already. */
const EXACT = 1e-9;

/** A round that moves no matrix further than this has converged. */
const CONVERGED = 1e-13;

/** Each round squares what is left of the error, so a few always suffice. */
const MAX_ROUNDS = 8;

/**
 * The operation that best maps every atom onto the atom a candidate sends it
 * to, in the least-squares sense.
 *
 * A candidate is built from two atoms only, so it carries all of their error:
 * one hydrogen out of place by 0.02 Å tilts every axis read off it by half a
 * degree. Fitted over every atom it maps, that error is shared among them all.
 * @param atoms - The atoms, about their centroid.
 * @param matrix - A candidate that maps them onto themselves.
 * @returns The orthogonal matrix of the candidate's determinant that brings
 *   each atom nearest the atom of its element closest to its image.
 */
export function fitOperation(
  atoms: readonly DetectedAtom[],
  matrix: Mat3,
): Mat3 {
  let xx = 0;
  let xy = 0;
  let xz = 0;
  let yx = 0;
  let yy = 0;
  let yz = 0;
  let zx = 0;
  let zy = 0;
  let zz = 0;
  for (const atom of atoms) {
    const target = nearestAlike(
      atoms,
      atom.element,
      applyMatrix(matrix, atom.position),
    );
    const [x, y, z] = atom.position;
    xx += target[0] * x;
    xy += target[0] * y;
    xz += target[0] * z;
    yx += target[1] * x;
    yy += target[1] * y;
    yz += target[1] * z;
    zx += target[2] * x;
    zy += target[2] * y;
    zz += target[2] * z;
  }
  return nearestOrthogonal(
    [
      [xx, xy, xz],
      [yx, yy, yz],
      [zx, zy, zz],
    ],
    Math.sign(matrixDeterminant(matrix)),
  );
}

/**
 * The exact group nearest to operations that only nearly form one.
 *
 * Read off a structure that is only nearly symmetric, every operation of its
 * group is a little off, so a `C₂` is not quite perpendicular to the `C₆` it
 * belongs with and the group cannot be named. Each operation `g` is replaced by
 * the average of `h⁻¹·(hg)` over the group, which is `g` itself for an exact
 * group and averages the error away for a nearly exact one.
 * @param matrices - The operations of a closed set, the identity among them.
 * @returns The matrices of the exact group, in the same order; `null` when
 *   there is nothing to change, because the set is exact already or is no
 *   group at all.
 */
export function exactGroup(matrices: readonly Mat3[]): Mat3[] | null {
  const table = productTable(matrices);
  if (table === null || table.worst <= EXACT) return null;
  let current = averagedGroup(matrices, table.products);
  for (let round = 1; round < MAX_ROUNDS; round++) {
    const next = averagedGroup(current, table.products);
    let change = 0;
    for (let index = 0; index < next.length; index++) {
      const distance = matrixDistance(
        next[index] as Mat3,
        current[index] as Mat3,
      );
      if (distance > change) change = distance;
    }
    current = next;
    if (change <= CONVERGED) break;
  }
  return current;
}

/**
 * The orthogonal matrix of a given determinant nearest to a matrix, in the
 * Frobenius sense.
 * @param matrix - Any 3×3 matrix.
 * @param determinant - `1` for a rotation, `-1` for an improper operation.
 * @returns `U·Vᵀ`, with the direction of the smallest singular value reversed
 *   when that is what gives the determinant asked for.
 */
export function nearestOrthogonal(matrix: Mat3, determinant: number): Mat3 {
  const svd = new SingularValueDecomposition(matrix);
  const u = svd.leftSingularVectors;
  const v = svd.rightSingularVectors;
  const kept = composeFactors(u, v, 1);
  if (Math.sign(matrixDeterminant(kept)) === determinant) return kept;
  // Singular values come largest first, so reversing the last direction is
  // the change of determinant that costs least.
  return composeFactors(u, v, -1);
}

/** Which operation each product is, and how far the furthest product lands. */
interface ProductTable {
  /** `products[h·n + g]` is the index of the operation `h·g` lands on. */
  readonly products: Int32Array;
  readonly worst: number;
}

/**
 * Which operation each product of two operations is.
 * @param matrices - The operations.
 * @returns The table, or `null` when a product lands near none of them or the
 *   table is not that of a group: a row or a column repeating an operation.
 */
function productTable(matrices: readonly Mat3[]): ProductTable | null {
  const count = matrices.length;
  const products = new Int32Array(count * count);
  let worst = 0;
  for (let h = 0; h < count; h++) {
    for (let g = 0; g < count; g++) {
      const product = multiplyMatrices(
        matrices[h] as Mat3,
        matrices[g] as Mat3,
      );
      let best = -1;
      let closest = PRODUCT_TOLERANCE;
      for (let k = 0; k < count; k++) {
        const distance = matrixDistance(product, matrices[k] as Mat3);
        if (distance >= closest) continue;
        closest = distance;
        best = k;
      }
      if (best === -1) return null;
      products[h * count + g] = best;
      if (closest > worst) worst = closest;
    }
  }
  return isLatinSquare(products, count) ? { products, worst } : null;
}

/**
 * Whether every row and every column of a table holds each index once, which
 * the multiplication table of a group does.
 * @param products - The table, row by row.
 * @param count - Its side.
 * @returns Whether it is a Latin square.
 */
function isLatinSquare(products: Int32Array, count: number): boolean {
  const rowSeen = new Int32Array(count).fill(-1);
  const columnSeen = new Int32Array(count).fill(-1);
  for (let line = 0; line < count; line++) {
    for (let cell = 0; cell < count; cell++) {
      const inRow = products[line * count + cell] as number;
      const inColumn = products[cell * count + line] as number;
      if (rowSeen[inRow] === line || columnSeen[inColumn] === line) {
        return false;
      }
      rowSeen[inRow] = line;
      columnSeen[inColumn] = line;
    }
  }
  return true;
}

/**
 * One round of averaging over the whole group.
 * @param current - The operations as they stand.
 * @param products - Their product table.
 * @returns Every operation averaged, in the same order.
 */
function averagedGroup(current: readonly Mat3[], products: Int32Array): Mat3[] {
  const averaged = new Array<Mat3>(current.length);
  for (let g = 0; g < current.length; g++) {
    averaged[g] = averagedOperation(current, products, g);
  }
  return averaged;
}

/**
 * One operation of the group, averaged as `Σ_h h⁻¹·(hg)` and brought back to
 * the nearest orthogonal matrix, which the sum's scale does not change.
 * @param current - The operations as they stand.
 * @param products - Their product table.
 * @param g - Which operation.
 * @returns The averaged operation, of the same determinant.
 */
function averagedOperation(
  current: readonly Mat3[],
  products: Int32Array,
  g: number,
): Mat3 {
  const count = current.length;
  let m00 = 0;
  let m01 = 0;
  let m02 = 0;
  let m10 = 0;
  let m11 = 0;
  let m12 = 0;
  let m20 = 0;
  let m21 = 0;
  let m22 = 0;
  for (let h = 0; h < count; h++) {
    // h⁻¹ is hᵀ, so (hᵀ·hg)ᵢⱼ = Σₖ hₖᵢ·(hg)ₖⱼ.
    const inverse = current[h] as Mat3;
    const product = current[products[h * count + g] as number] as Mat3;
    for (let k = 0; k < 3; k++) {
      const left = inverse[k] as Vec3;
      const right = product[k] as Vec3;
      m00 += left[0] * right[0];
      m01 += left[0] * right[1];
      m02 += left[0] * right[2];
      m10 += left[1] * right[0];
      m11 += left[1] * right[1];
      m12 += left[1] * right[2];
      m20 += left[2] * right[0];
      m21 += left[2] * right[1];
      m22 += left[2] * right[2];
    }
  }
  return nearestOrthogonal(
    [
      [m00, m01, m02],
      [m10, m11, m12],
      [m20, m21, m22],
    ],
    Math.sign(matrixDeterminant(current[g] as Mat3)),
  );
}

/**
 * `U·D·Vᵀ`, with `D` the identity save for its last entry.
 * @param u - The left singular vectors, as columns.
 * @param v - The right singular vectors, as columns.
 * @param last - The last entry of `D`, `1` or `-1`.
 * @returns The product, as a matrix.
 */
function composeFactors(u: Matrix, v: Matrix, last: number): Mat3 {
  return [
    composedRow(u, v, 0, last),
    composedRow(u, v, 1, last),
    composedRow(u, v, 2, last),
  ];
}

/**
 * One row of {@link composeFactors}.
 * @param u - The left singular vectors, as columns.
 * @param v - The right singular vectors, as columns.
 * @param row - Which row.
 * @param last - The last entry of `D`.
 * @returns The row.
 */
function composedRow(u: Matrix, v: Matrix, row: number, last: number): Vec3 {
  return [
    composedEntry(u, v, row, 0, last),
    composedEntry(u, v, row, 1, last),
    composedEntry(u, v, row, 2, last),
  ];
}

/**
 * One entry of {@link composeFactors}.
 * @param u - The left singular vectors, as columns.
 * @param v - The right singular vectors, as columns.
 * @param row - Which row.
 * @param column - Which column.
 * @param last - The last entry of `D`.
 * @returns The entry.
 */
function composedEntry(
  u: Matrix,
  v: Matrix,
  row: number,
  column: number,
  last: number,
): number {
  return (
    u.get(row, 0) * v.get(column, 0) +
    u.get(row, 1) * v.get(column, 1) +
    last * u.get(row, 2) * v.get(column, 2)
  );
}

/**
 * Where the atom of an element nearest a point stands.
 * @param atoms - The atoms.
 * @param element - The element looked for.
 * @param point - Where to look from.
 * @returns The position of the nearest such atom, or the point itself when
 *   there is none.
 */
function nearestAlike(
  atoms: readonly DetectedAtom[],
  element: string,
  point: Vec3,
): Vec3 {
  let nearest: Vec3 = point;
  let closest = Infinity;
  for (const atom of atoms) {
    if (atom.element !== element) continue;
    const distance = vectorDistance(atom.position, point);
    if (distance >= closest) continue;
    closest = distance;
    nearest = atom.position;
  }
  return nearest;
}
