import { expect, test } from 'vitest';

import { atomName } from '../../../molstar/core/index.ts';
import { readXyzText, toXyzText } from '../structureText.ts';

test('the file is a count, a comment and one line per atom', () => {
  expect(
    toXyzText([
      { element: 'Na', position: [0, 0, 0] },
      { element: 'Cl', position: [2.5, -1, 0.125] },
    ]),
  ).toBe(
    '2\ncrystal\nNa 0.000000 0.000000 0.000000\nCl 2.500000 -1.000000 0.125000\n',
  );
});

test('the comment is the caller’s when it gives one', () => {
  expect(
    toXyzText([{ element: 'C', position: [0, 0, 0] }], 'methane').split(
      '\n',
      2,
    )[1],
  ).toBe('methane');
});

test('a negative zero is written as zero, so two identical scenes match', () => {
  expect(toXyzText([{ element: 'H', position: [-0, 0, 0] }])).toContain(
    'H 0.000000 0.000000 0.000000',
  );
});

test('an empty scene is refused: molstar reads a count of zero as the end of the file', () => {
  expect(() => toXyzText([])).toThrow('at least one atom');
});

test('an atom is named by its element and its place in the scene, from one', () => {
  expect(atomName('O', 0)).toBe('O 1');
  expect(atomName('H', 2)).toBe('H 3');
});

test('molstar upper-cases a symbol on the way in, and it comes back written properly', () => {
  // Hovering a quartz silicon said `SI 2` until this was applied.
  expect(atomName('SI', 1)).toBe('Si 2');
  expect(atomName('Si', 1)).toBe('Si 2');
  expect(atomName('cl', 0)).toBe('Cl 1');
});

test('a file reads back as the atoms and the comment it was written with', () => {
  const atoms = [
    { element: 'O', position: [0, 0, 0.117] },
    { element: 'H', position: [0, 0.757, -0.469] },
    { element: 'H', position: [0, -0.757, -0.469] },
  ] as const;

  expect(readXyzText(toXyzText(atoms, 'water'))).toStrictEqual({
    comment: 'water',
    atoms: [
      { element: 'O', position: [0, 0, 0.117] },
      { element: 'H', position: [0, 0.757, -0.469] },
      { element: 'H', position: [0, -0.757, -0.469] },
    ],
  });
});

test('a symbol comes back written properly, and the columns after the coordinates are left', () => {
  expect(
    readXyzText('2\r\n\r\nCL 0 0 0 -0.5\r\n  na\t1 2 3e-1\r\n'),
  ).toStrictEqual({
    comment: '',
    atoms: [
      { element: 'Cl', position: [0, 0, 0] },
      { element: 'Na', position: [1, 2, 0.3] },
    ],
  });
});

test('only the first frame is read', () => {
  expect(
    readXyzText('1\nfirst\nHe 0 0 0\n1\nsecond\nNe 1 1 1\n').atoms,
  ).toStrictEqual([{ element: 'He', position: [0, 0, 0] }]);
});

test('a count that is not a positive whole number is refused', () => {
  expect(() => readXyzText('')).toThrow('the number of its atoms');
  expect(() => readXyzText('0\nempty\n')).toThrow('the number of its atoms');
  expect(() => readXyzText('1.5\nhalf\nH 0 0 0\n')).toThrow(
    'the number of its atoms',
  );
});

test('a file holding fewer atoms than it counts is refused', () => {
  expect(() => readXyzText('3\ncut\nH 0 0 0')).toThrow(
    'the file counts 3 atoms and holds 1.',
  );
});

test('a line that is not an element and three numbers is refused by its number', () => {
  expect(() => readXyzText('1\nx\nH 0 0\n')).toThrow('line 3 is not');
  expect(() => readXyzText('2\nx\nH 0 0 0\nH 0 zero 0\n')).toThrow(
    'line 4 is not',
  );
  expect(() => readXyzText('1\nx\n6 0 0 0\n')).toThrow('line 3 is not');
  expect(() => readXyzText('2\nx\nH 0 0 0\n\n')).toThrow('line 4 is not');
});
