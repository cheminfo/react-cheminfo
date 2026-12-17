import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import type { Mat3 } from '../../../crystal3d/core/mat3.ts';
import {
  matrixDeterminant,
  matrixDistance,
  multiplyMatrices,
  rotationMatrix,
  scaleMatrix,
} from '../../../crystal3d/core/mat3.ts';
import type { Vec3 } from '../../../crystal3d/core/vec3.ts';
import { normalizeVector } from '../../../crystal3d/core/vec3.ts';
import { exactGroup, nearestOrthogonal } from '../detect/refine.ts';
import { operationsOf } from '../groups.ts';
import type { PointOperation } from '../operations.ts';

test('the nearest orthogonal matrix to a scaled rotation is the rotation', () => {
  const turn = rotationMatrix([0.6, 0, 0.8], 0.7);

  expect(
    matrixDistance(nearestOrthogonal(scaleMatrix(turn, 3), 1), turn),
  ).toBeLessThan(1e-12);
});

test('asked for the other determinant, it reverses the cheapest direction', () => {
  const stretched: Mat3 = [
    [3, 0, 0],
    [0, 2, 0],
    [0, 0, 1],
  ];

  expect(
    matrixDistance(nearestOrthogonal(stretched, -1), [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, -1],
    ]),
  ).toBeLessThan(1e-12);
});

test('an exact group is left as it is', () => {
  expect(exactGroup(matricesOf(operationsOf('D6h')))).toBeNull();
});

test('a set that is no group is refused', () => {
  const group = matricesOf(operationsOf('C3v'));

  expect(exactGroup(group.slice(0, -1))).toBeNull();
});

test('a group read off a noisy structure is made exact where it was', () => {
  const exact = matricesOf(operationsOf('D3h'));
  const generator = new XSadd(7);
  const noisy = new Array<Mat3>(exact.length);
  for (let index = 0; index < exact.length; index++) {
    // Each operation off by up to half a degree, about an axis of its own.
    const axis = normalizeVector([
      generator.getFloat() - 0.5,
      generator.getFloat() - 0.5,
      generator.getFloat() - 0.5,
    ] as Vec3);
    const angle = (generator.getFloat() * 0.5 * Math.PI) / 180;
    noisy[index] = multiplyMatrices(
      rotationMatrix(axis, angle),
      exact[index] as Mat3,
    );
  }

  expect(worstProduct(noisy)).toBeGreaterThan(1e-3);

  const averaged = exactGroup(noisy);

  expect(averaged).not.toBeNull();

  const result = averaged as Mat3[];

  expect(result).toHaveLength(12);
  expect(worstProduct(result)).toBeLessThan(1e-12);

  let furthest = 0;
  let determinantsKept = 0;
  for (let index = 0; index < result.length; index++) {
    const matrix = result[index] as Mat3;
    const before = noisy[index] as Mat3;
    furthest = Math.max(furthest, matrixDistance(matrix, before));
    if (
      Math.sign(matrixDeterminant(matrix)) ===
      Math.sign(matrixDeterminant(before))
    ) {
      determinantsKept++;
    }
  }

  expect(furthest).toBeLessThan(0.05);
  expect(determinantsKept).toBe(12);
});

/**
 * The matrices of some operations.
 * @param operations - The operations.
 * @returns Their matrices, in the same order.
 */
function matricesOf(operations: readonly PointOperation[]): Mat3[] {
  const matrices = new Array<Mat3>(operations.length);
  for (let index = 0; index < operations.length; index++) {
    matrices[index] = (operations[index] as PointOperation).matrix;
  }
  return matrices;
}

/**
 * How far the product of two matrices of a set lands from the nearest one.
 * @param matrices - The set.
 * @returns The largest such distance over every ordered pair.
 */
function worstProduct(matrices: readonly Mat3[]): number {
  let worst = 0;
  for (const left of matrices) {
    for (const right of matrices) {
      const product = multiplyMatrices(left, right);
      let nearest = Infinity;
      for (const candidate of matrices) {
        nearest = Math.min(nearest, matrixDistance(product, candidate));
      }
      worst = Math.max(worst, nearest);
    }
  }
  return worst;
}
