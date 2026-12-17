import { expect, test } from 'vitest';

import { DEFAULT_TOLERANCE, detectPointGroup } from '../detect.ts';
import { operationsOf } from '../groups.ts';
import {
  indexOfName,
  operationLabelParts,
  operationNames,
} from '../operationNames.ts';
import { axisLetter } from '../point/labels.ts';
import { operationDisplayNames } from '../point/naming.ts';
import { finitePointGroups } from '../pointGroupTable.ts';

import type { MoleculeAtom } from './molecules.ts';
import {
  BENZENE,
  METHANE,
  WATER,
  elementsOf,
  ethane,
  orbitAtoms,
  positionsOf,
} from './molecules.ts';

/** Four points in general position: their orbit under G has exactly G. */
const SEED: readonly MoleculeAtom[] = [
  { element: 'C', position: [0.9137, 0.4271, 1.2831] },
  { element: 'N', position: [1.7213, -0.6132, 0.3117] },
  { element: 'O', position: [0.2119, 1.9312, -0.7734] },
  { element: 'F', position: [-0.8814, 0.7731, 1.5522] },
];

test('a label the group carries once is the whole name', () => {
  // Three planes at 60° to each other have no direction indices, so a textbook
  // primes them.
  expect(operationNames(operationsOf('C3v'))).toStrictEqual([
    'E',
    'C3',
    'σv',
    'C3^2',
    'σv^′',
    'σv^″',
  ]);
});

test('an axis on a rational direction is named by its indices, never a vector', () => {
  const names = operationNames(operationsOf('Td'));

  expect(names).toContain('C3(111)');
  expect(names).toContain('σ(11̄0)');
  expect(names).toContain('S4(x)');

  for (const name of names) expect(name).not.toContain('[');
});

test('a repeated label carries the plane or the axis it acts in', () => {
  expect(operationNames(operationsOf('C2v'))).toStrictEqual([
    'E',
    'C2',
    'σv(xz)',
    'σv(yz)',
  ]);
});

test('the operations a molecule is detected with are named once each, never by a vector', () => {
  // The buttons of an operations panel and the labels drawn in a scene are this
  // list: a name repeated would leave an operation no link can reach, and a
  // vector is what a 3D label prints when no name was found.
  const molecules: Array<readonly [readonly MoleculeAtom[], number]> = [
    [WATER, DEFAULT_TOLERANCE],
    [BENZENE, DEFAULT_TOLERANCE],
    [METHANE, DEFAULT_TOLERANCE],
    [ethane(0), DEFAULT_TOLERANCE],
    [ethane(30), DEFAULT_TOLERANCE],
    [ethane(60), DEFAULT_TOLERANCE],
  ];
  // An orbit is exact, and dense: it is read at a tolerance that merges none
  // of its points.
  for (const group of finitePointGroups()) {
    molecules.push([orbitAtoms(SEED, operationsOf(group.id)), 1e-4]);
  }
  const wrong: string[] = [];
  for (const [atoms, tolerance] of molecules) {
    const found = detectPointGroup(
      positionsOf(atoms),
      elementsOf(atoms),
      tolerance,
    );
    const names = operationDisplayNames(found.operations);
    if (new Set(names).size !== names.length) {
      wrong.push(`${found.group} repeats a name`);
    }
    for (const name of names) {
      if (readsAsVector(name)) wrong.push(`${found.group} ${name}`);
    }
  }

  expect(molecules).toHaveLength(57);
  expect(wrong).toStrictEqual([]);
});

test('benzene names its principal two-fold C2(z), and the other six otherwise', () => {
  const found = detectPointGroup(positionsOf(BENZENE), elementsOf(BENZENE));
  const twoFolds: string[] = [];
  for (const name of operationNames(found.operations)) {
    if (name.startsWith('C2')) twoFolds.push(name);
  }

  // The other six are the ring plane's, in two classes of three, and no
  // operation of D6h turns one kind into the other.
  expect(twoFolds.toSorted()).toStrictEqual([
    'C2(z)',
    'C2^′(1)',
    'C2^′(2)',
    'C2^′(3)',
    'C2^″(1)',
    'C2^″(2)',
    'C2^″(3)',
  ]);
});

test('the names a link carries are the names a group is listed with', () => {
  let checked = 0;
  for (const group of finitePointGroups()) {
    const operations = operationsOf(group.id);
    const displayed = operationDisplayNames(operations);

    expect(
      operationNames(operations),
      `the names of ${group.id}`,
    ).toStrictEqual(displayed);
    expect(new Set(displayed).size, `the distinct names of ${group.id}`).toBe(
      group.order,
    );

    checked++;
  }

  expect(checked).toBe(51);
});

test('a name the molecule has not got is -1, so a stale link still opens', () => {
  const operations = operationsOf('C2v');

  expect(indexOfName(operations, 'σv(yz)')).toBe(3);
  expect(indexOfName(operations, 'C3')).toBe(-1);
});

test('a name splits into what is set where', () => {
  expect(operationLabelParts('C3^2')).toStrictEqual({
    multiplicity: '',
    symbol: 'C',
    subscript: '3',
    superscript: '2',
    situation: '',
  });
  expect(operationLabelParts('σv(xz)')).toStrictEqual({
    multiplicity: '',
    symbol: 'σ',
    subscript: 'v',
    superscript: '',
    situation: 'xz',
  });
  expect(operationLabelParts('S4^3(x)')).toStrictEqual({
    multiplicity: '',
    symbol: 'S',
    subscript: '4',
    superscript: '3',
    situation: 'x',
  });
  expect(operationLabelParts('i')).toStrictEqual({
    multiplicity: '',
    symbol: 'i',
    subscript: '',
    superscript: '',
    situation: '',
  });
});

test('a class header keeps its count on the line, not under the symbol', () => {
  expect(operationLabelParts('2C6')).toStrictEqual({
    multiplicity: '2',
    symbol: 'C',
    subscript: '6',
    superscript: '',
    situation: '',
  });
  expect(operationLabelParts('12C5^2')).toStrictEqual({
    multiplicity: '12',
    symbol: 'C',
    subscript: '5',
    superscript: '2',
    situation: '',
  });
  expect(operationLabelParts('4σd')).toStrictEqual({
    multiplicity: '4',
    symbol: 'σ',
    subscript: 'd',
    superscript: '',
    situation: '',
  });
});

test('an axis on a Cartesian direction is a letter, either way along it', () => {
  expect(axisLetter([0, 0, 1])).toBe('z');
  expect(axisLetter([0, 0, -1])).toBe('z');
  expect(axisLetter([1, 0, 0])).toBe('x');
  expect(axisLetter([0, 1, 0])).toBe('y');
});

test('any other axis is written out, and never as -0', () => {
  const third = Math.sqrt(1 / 3);

  expect(axisLetter([third, third, third])).toBe('[0.577 0.577 0.577]');
  expect(axisLetter([Math.sqrt(3) / 2, -0.5, -0])).toBe('[0.866 -0.5 0]');
});

/**
 * Whether a name prints a direction as numbers, which a 3D label must not.
 * @param name - An operation's name.
 * @returns True for a bracketed vector or a decimal number.
 */
function readsAsVector(name: string): boolean {
  return name.includes('[') || /\d\.\d/.test(name);
}
