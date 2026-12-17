/**
 * What is done with operations once they exist: composed, inverted, repeated
 * until they return to the identity, and renamed.
 */

import type { Mat3 } from '../../../crystal3d/core/mat3.ts';
import {
  multiplyMatrices,
  transposeMatrix,
} from '../../../crystal3d/core/mat3.ts';

import type { PointOperation } from './operation.ts';
import { operationFromMatrix } from './operation.ts';

/**
 * `a` applied after `b`.
 * @param a - The operation applied second.
 * @param b - The operation applied first.
 * @param options - How the product is read, as in `operationFromMatrix`.
 * @param options.maxOrder - The largest `n` accepted, 12 by default.
 * @param options.angleTolerance - How far from `2πk/n` the product may turn,
 *   in turns, 1e-6 by default.
 * @returns The product `a · b`.
 */
export function composeOperations(
  a: PointOperation,
  b: PointOperation,
  options: {
    readonly maxOrder?: number;
    readonly angleTolerance?: number;
  } = {},
): PointOperation {
  return operationFromMatrix(multiplyMatrices(a.matrix, b.matrix), options);
}

/**
 * The matrix of `g a g⁻¹`: `a` seen from where `g` carries it.
 *
 * It stays a matrix. Read back as an operation, the product of two operations
 * found on a molecule turns by an angle as inexact as their axes — 60.001° for
 * a benzene written to four decimals — which no axis order accepts.
 * @param g - The operation conjugating.
 * @param a - The operation conjugated.
 * @returns `G A Gᵀ`, the transpose of an orthogonal matrix being its inverse.
 */
export function conjugateMatrix(g: PointOperation, a: PointOperation): Mat3 {
  return multiplyMatrices(
    multiplyMatrices(g.matrix, a.matrix),
    transposeMatrix(g.matrix),
  );
}

/**
 * The inverse operation, which for an orthogonal matrix is its transpose.
 * @param operation - Any operation.
 * @param maxOrder - The largest `n` accepted when the inverse is read back.
 * @returns The inverse, about the same axis: `C₃` gives `C₃²`.
 */
export function invertOperation(
  operation: PointOperation,
  maxOrder = 12,
): PointOperation {
  return operationFromMatrix(transposeMatrix(operation.matrix), {
    axis: operation.axis ?? undefined,
    maxOrder,
  });
}

/**
 * How many times the operation must be repeated to return to the identity.
 *
 * This is the rule students get wrong: `order(Sₙ) = n` for even n but **2n for
 * odd n**, because `Sₙᵏ = σ_h^k Cₙᵏ` and `σ_h^k = E` only for even k. So an `S₃`
 * axis generates six operations, and that set is the group `C₃h`.
 * @param operation - Any operation.
 * @returns The smallest m for which the m-th power is E.
 */
export function operationCycleLength(operation: PointOperation): number {
  switch (operation.kind) {
    case 'E': {
      return 1;
    }
    case 'i':
    case 'sigma': {
      return 2;
    }
    case 'Cn': {
      return operation.order;
    }
    case 'Sn': {
      return operation.order % 2 === 0 ? operation.order : 2 * operation.order;
    }
    // no default
  }
}

/**
 * The same operation under another name, for the σ_h / σ_v / σ_d distinction.
 * @param operation - Any operation.
 * @param label - The label it is to carry: `σh`, `σv`, `σd`.
 * @returns A copy carrying that label.
 */
export function relabelOperation(
  operation: PointOperation,
  label: string,
): PointOperation {
  return { ...operation, label };
}
