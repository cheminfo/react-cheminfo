/**
 * Naming an operation by the class it belongs to.
 *
 * A label is not a name: D₆ₕ writes `C2` on seven of its operations and `σv` on
 * six. What tells them apart is never their position in a list — `C2(5)` says
 * nothing about the axis it turns about — but the class they sit in, which is
 * the same thing the character table's columns are made of.
 */

import { operationClassIndices } from './classes.ts';
import { axisLetter, directionIndices } from './direction.ts';
import type { PointOperation } from './operation.ts';
import { nameOneLabel } from './sharedLabels.ts';

/**
 * Every operation of a set, named the way a chemist writes it on a page, and
 * all distinct.
 *
 * A label the group carries once is the name. A label it repeats is named from
 * the operation's **conjugacy class**, in this order:
 *
 * 1. by a **Cartesian axis letter** when the class puts every member on one —
 *    `C2(z)`, `σv(xz)`, `S4(y)`;
 * 2. by **direction indices** when the axes are rational — `C3(111)`,
 *    `σ(11̄0)`, which is how a cubic group's axes have always been written;
 * 3. by a **prime within the class** when two or three of them share an axis
 *    kind no index reaches — `σv`, `σv′`, `σv″`;
 * 4. by a **number within the class**, never within the group, when there are
 *    more than three — `σd(1)` … `σd(6)`.
 *
 * Where several classes carry one label and none of them is named by a place,
 * the **class** takes the prime and its members the number, which is exactly
 * how a textbook writes D₆ₕ: `C2(z)`, then `C2′(1)…C2′(3)` through the atoms
 * and `C2″(1)…C2″(3)` through the bonds.
 *
 * Never by a Cartesian vector: `σd(⊥[0.259 0.966 0])` is exact, teaches
 * nothing, and is not what the reader has to type back.
 *
 * A prime is written as a power — `σv^′` — because that is where
 * `operationLabelParts` puts what is set above the symbol, which is where a
 * prime goes.
 * @param operations - The operations, in the order they are printed.
 * @returns One name per operation, all distinct.
 */
export function operationDisplayNames(
  operations: readonly PointOperation[],
): readonly string[] {
  // An empty place is one no letter and no index reaches, which is what sends
  // a class to a prime or to a number.
  const places: string[] = [];
  for (const operation of operations) {
    places.push(operationPlace(operation) ?? '');
  }
  const classes = operationClassIndices(operations);
  const names = new Array<string>(operations.length).fill('');
  for (const [label, buckets] of bucketsByLabel(operations, classes)) {
    nameOneLabel(label, buckets, places, names);
  }
  return names;
}

/**
 * Where an operation acts, written the way a chemist writes it.
 * @param operation - Any operation.
 * @returns `xz` or `y` for a coordinate plane or axis, `110` or `11̄0` for any
 *   other rational direction, and `null` for an operation with no axis or one
 *   whose direction has no whole indices.
 */
export function operationPlace(operation: PointOperation): string | null {
  const axis = operation.axis;
  if (axis === null) return null;
  const letter = axisLetter(axis);
  if (!letter.startsWith('[')) {
    if (operation.kind !== 'sigma') return letter;
    if (letter === 'x') return 'yz';
    return letter === 'y' ? 'xz' : 'xy';
  }
  return directionIndices(axis);
}

/**
 * The operations carrying one label, gathered per class, each class in the
 * order its first member appears.
 * @param operations - The operations, in the order they are printed.
 * @param classes - The class index of each operation.
 * @returns The indices of the operations, per label and then per class.
 */
function bucketsByLabel(
  operations: readonly PointOperation[],
  classes: readonly number[],
): ReadonlyMap<string, readonly number[][]> {
  const perLabel = new Map<string, Map<number, number[]>>();
  for (let index = 0; index < operations.length; index++) {
    const label = (operations[index] as PointOperation).label;
    let perClass = perLabel.get(label);
    if (perClass === undefined) {
      perClass = new Map<number, number[]>();
      perLabel.set(label, perClass);
    }
    const key = classes[index] as number;
    const bucket = perClass.get(key);
    if (bucket === undefined) perClass.set(key, [index]);
    else bucket.push(index);
  }
  const buckets = new Map<string, readonly number[][]>();
  for (const [label, perClass] of perLabel) {
    buckets.set(label, [...perClass.values()]);
  }
  return buckets;
}
