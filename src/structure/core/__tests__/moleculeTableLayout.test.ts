import { expect, test } from 'vitest';

import { namedLabelColumn, namingColumns } from '../moleculeTableLabel.ts';
import {
  isStructureCell,
  moleculeTableLayout,
} from '../moleculeTableLayout.ts';

import { BUTANE_V2000 } from './molfiles.ts';

test('a SMILES, a SMARTS and a molfile are structures', () => {
  expect(isStructureCell('CCO')).toBe(true);
  expect(isStructureCell('c1ccccc1')).toBe(true);
  expect(isStructureCell('C~[#8]')).toBe(true);
  expect(isStructureCell(BUTANE_V2000)).toBe(true);
});

test('a mass, a CAS number, a name and a header are not structures', () => {
  expect(isStructureCell('46.07')).toBe(false);
  expect(isStructureCell('64-17-5')).toBe(false);
  expect(isStructureCell('ethanol')).toBe(false);
  expect(isStructureCell('CAS')).toBe(false);
  expect(isStructureCell('Name')).toBe(false);
  expect(isStructureCell('')).toBe(false);
});

test('the structures are found in whichever column holds them', () => {
  const rows = [
    ['ethanol', '64-17-5', 'CCO'],
    ['benzene', '71-43-2', 'c1ccccc1'],
  ];

  expect(moleculeTableLayout(rows)).toStrictEqual({
    header: false,
    structureColumn: 2,
    labelColumn: 0,
  });
});

test('a row of words above rows of structures is a header', () => {
  const rows = [
    ['ID', 'Name', 'SMILES'],
    ['1', 'ethanol', 'CCO'],
    ['2', 'benzene', 'c1ccccc1'],
  ];

  expect(moleculeTableLayout(rows)).toStrictEqual({
    header: true,
    structureColumn: 2,
    labelColumn: 1,
  });
});

test('a header with units and accents is still a header', () => {
  const rows = [
    ['Quantité', 'Purity (%)', 'Cat. #', 'Structure'],
    ['5 g', '99', 'A123', 'CCO'],
  ];

  // No header names the molecules, so the first other column holding
  // anything does.
  expect(moleculeTableLayout(rows)).toStrictEqual({
    header: true,
    structureColumn: 3,
    labelColumn: 0,
  });
});

test('a header breaks a tie between two columns of structures', () => {
  const rows = [
    ['Formula', 'SMILES'],
    ['CO', 'CO'],
    ['CCl4', 'ClC(Cl)(Cl)Cl'],
  ];

  expect(moleculeTableLayout(rows).structureColumn).toBe(1);
});

test('a table of CAS numbers is read from its first column, which holds no structure', () => {
  const rows = [
    ['CAS', 'Supplier'],
    ['64-17-5', 'Fluka'],
  ];

  expect(moleculeTableLayout(rows)).toStrictEqual({
    header: true,
    structureColumn: 0,
    labelColumn: 1,
  });
});

test('a single row of words is a molecule list, not an empty table', () => {
  expect(moleculeTableLayout([['Quantity', 'Supplier']])).toStrictEqual({
    header: false,
    structureColumn: 0,
    labelColumn: 1,
  });
});

test('a table of nothing has no column to read', () => {
  expect(moleculeTableLayout([])).toStrictEqual({ header: false });
});

test('a header the caller names is taken as one', () => {
  expect(
    moleculeTableLayout([['SMILES'], ['CCO']], { header: false }),
  ).toStrictEqual({
    header: false,
    structureColumn: 0,
  });
  expect(moleculeTableLayout([['SMILES']], { header: true })).toStrictEqual({
    header: true,
    structureColumn: 0,
  });
});

test('a name column wins over an identifier column', () => {
  expect(namedLabelColumn(['ID', 'SMILES', 'Compound name'], 1)).toBe(2);
  expect(namedLabelColumn(['SMILES', 'MW'], 0)).toBeUndefined();
});

test('a header is recognised in any alphabet', () => {
  const rows = [
    ['Nomé', 'SMILES'],
    ['ethanol', 'CCO'],
    ['benzene', 'c1ccccc1'],
  ];

  expect(moleculeTableLayout(rows)).toStrictEqual({
    header: true,
    structureColumn: 1,
    labelColumn: 0,
  });
});

test.each([
  ['IUPAC_NAME', 'ID'],
  ['CompoundName', 'ID'],
  ['preferredName', 'ID'],
  ['pref_name', 'ID'],
  ['Molecule Title', 'ID'],
  ['molecule_chembl_id', 'Notes'],
])('%s names the molecules', (name, other) => {
  expect(namedLabelColumn([other, 'SMILES', name], 1)).toBe(2);
});

test('a header that only holds a letter of a name is not one', () => {
  expect(
    namedLabelColumn(['SMILES', 'Molecular Weight', 'Acid'], 0),
  ).toBeUndefined();
});

test('columns naming the molecules come best name first, then by position', () => {
  expect(
    namingColumns(['ID', 'SMILES', 'CAS', 'Compound', 'Name', 'Title'], 1),
  ).toStrictEqual([4, 5, 3, 0, 2]);
});
