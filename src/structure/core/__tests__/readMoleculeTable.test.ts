import { expect, test } from 'vitest';

import { looksLikeSdf, sdfMoleculeTable } from '../moleculeTableSdf.ts';
import {
  moleculeTableFromRows,
  readMoleculeTable,
} from '../readMoleculeTable.ts';

import { BUTANE_V2000 } from './molfiles.ts';

const SDF = `${BUTANE_V2000}>  <Name>
butane

>  <CAS>
106-97-8

$$$$
${BUTANE_V2000}>  <MW>
58.12

$$$$
`;

test('a CSV with a header reads as named columns', () => {
  const text =
    'Name,SMILES,CAS\nethanol,CCO,64-17-5\n\n"acetic acid, glacial",CC(=O)O,64-19-7\n';

  expect(readMoleculeTable(text)).toStrictEqual({
    format: 'delimited',
    delimiter: ',',
    columns: ['Name', 'SMILES', 'CAS'],
    header: true,
    structureColumn: 1,
    labelColumn: 0,
    rows: [
      { line: 2, cells: ['ethanol', 'CCO', '64-17-5'] },
      { line: 4, cells: ['acetic acid, glacial', 'CC(=O)O', '64-19-7'] },
    ],
  });
});

test('a TSV with no header names its columns by position, short rows padded', () => {
  const text = 'CCO\tethanol\t46.07\n# a comment\nc1ccccc1\tbenzene\n';

  expect(readMoleculeTable(text)).toStrictEqual({
    format: 'delimited',
    delimiter: '\t',
    columns: ['Column 1', 'Column 2', 'Column 3'],
    header: false,
    structureColumn: 0,
    labelColumn: 1,
    rows: [
      { line: 1, cells: ['CCO', 'ethanol', '46.07'] },
      { line: 3, cells: ['c1ccccc1', 'benzene', ''] },
    ],
  });
});

test('a .smi file keeps a name of several words, and a comma in it', () => {
  const text = 'OC(=O)c1ccccc1 benzoic acid\nCCO ethanol, absolute\nC\n';

  expect(readMoleculeTable(text)).toStrictEqual({
    format: 'lines',
    columns: ['Column 1', 'Column 2'],
    header: false,
    structureColumn: 0,
    labelColumn: 1,
    rows: [
      { line: 1, cells: ['OC(=O)c1ccccc1', 'benzoic acid'] },
      { line: 2, cells: ['CCO', 'ethanol, absolute'] },
      { line: 3, cells: ['C', ''] },
    ],
  });
});

test('the header can be forced off', () => {
  const table = readMoleculeTable('SMILES\nCCO\n', { header: false });

  expect(table.header).toBe(false);
  expect(table.rows).toStrictEqual([
    { line: 1, cells: ['SMILES'] },
    { line: 2, cells: ['CCO'] },
  ]);
});

test('an SDF reads as a molfile column and one column per field', () => {
  expect(looksLikeSdf(SDF)).toBe(true);
  expect(looksLikeSdf('CCO\nc1ccccc1')).toBe(false);

  expect(readMoleculeTable(SDF)).toStrictEqual({
    format: 'sdf',
    columns: ['molfile', 'Name', 'CAS', 'MW'],
    header: false,
    structureColumn: 0,
    labelColumn: 1,
    rows: [
      { line: 1, cells: [BUTANE_V2000, 'butane', '106-97-8', ''] },
      { line: 2, cells: [BUTANE_V2000, '', '', '58.12'] },
    ],
  });
});

test('a single molfile reads as an SDF of one record, its blank title kept', () => {
  const table = sdfMoleculeTable(BUTANE_V2000);

  expect(table.columns).toStrictEqual(['molfile']);
  expect(table.rows).toHaveLength(1);
  expect(table.rows[0]?.cells[0]?.startsWith('\nOCL MolfileCreator')).toBe(
    true,
  );
  expect(readMoleculeTable(BUTANE_V2000).format).toBe('sdf');
});

test('rows read elsewhere keep their lines, and a molfile cell is not trimmed', () => {
  const table = moleculeTableFromRows(
    [
      { line: 1, cells: [' Structure ', 'Name'] },
      { line: 2, cells: [BUTANE_V2000, ' butane '] },
      { line: 3, cells: ['', ''] },
      { line: 4, cells: ['CCO'] },
    ],
    'xlsx',
  );

  expect(table).toStrictEqual({
    format: 'xlsx',
    columns: ['Structure', 'Name'],
    header: true,
    structureColumn: 0,
    labelColumn: 1,
    rows: [
      { line: 2, cells: [BUTANE_V2000, 'butane'] },
      { line: 4, cells: ['CCO', ''] },
    ],
  });
});

test('empty text is an empty table', () => {
  expect(readMoleculeTable('')).toStrictEqual({
    format: 'lines',
    columns: [],
    header: false,
    rows: [],
  });
});
