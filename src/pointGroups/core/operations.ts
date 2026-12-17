/**
 * The operations of a molecular point group.
 *
 * Cartesian and floating point, because the axes of a molecule are not lattice
 * directions. The crystallographic counterpart, which is exact integer
 * arithmetic in the crystal basis, is the `CrystalOperation` of `react-cheminfo/crystal`.
 */
export { canonicalSense } from './point/classify.ts';
export type { PointOperation, PointOperationKind } from './point/operation.ts';
export { indexOfOperation, sameOperation } from './point/compare.ts';
export {
  composeOperations,
  invertOperation,
  operationCycleLength,
  relabelOperation,
} from './point/algebra.ts';
export {
  identityOperation,
  improperOperation,
  inversionOperation,
  operationFromMatrix,
  reflectionOperation,
  rotationOperation,
} from './point/operation.ts';
