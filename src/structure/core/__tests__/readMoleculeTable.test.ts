import { readFileSync } from 'node:fs';
import { join } from 'node:path';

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

test('bytes are decoded as UTF-8, and as latin1 when they are not UTF-8', () => {
  const latin1 = readFileSync(join(import.meta.dirname, 'data/latin1.smi'));

  expect(readMoleculeTable(latin1).rows).toStrictEqual([
    { line: 1, cells: ['CCO', 'café'] },
    { line: 2, cells: ['c1ccccc1', 'benzène'] },
  ]);
  expect(
    readMoleculeTable(new TextEncoder().encode('CCO café\n')).rows,
  ).toStrictEqual([{ line: 1, cells: ['CCO', 'café'] }]);
});

test('a byte-order mark is not part of the first column name', () => {
  const bytes = new TextEncoder().encode('\uFEFFName,SMILES\nethanol,CCO\n');

  expect(readMoleculeTable(bytes).columns).toStrictEqual(['Name', 'SMILES']);
});

test('UTF-16 bytes are read from their byte-order mark', () => {
  const text = 'CCO ethanol';
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes.set([0xff, 0xfe]);
  for (let index = 0; index < text.length; index++) {
    bytes[2 + index * 2] = text.codePointAt(index) ?? 0;
  }

  expect(readMoleculeTable(bytes).rows).toStrictEqual([
    { line: 1, cells: ['CCO', 'ethanol'] },
  ]);
});

test('a table can be separated by pipes', () => {
  const table = readMoleculeTable('SMILES|Name\nCCO|ethanol\nc1ccccc1|benzene');

  expect(table.delimiter).toBe('|');
  expect(table.columns).toStrictEqual(['SMILES', 'Name']);
  expect(table.rows).toStrictEqual([
    { line: 2, cells: ['CCO', 'ethanol'] },
    { line: 3, cells: ['c1ccccc1', 'benzene'] },
  ]);
});

test('names holding commas do not turn a TSV into a CSV', () => {
  const text =
    'Name\tSMILES\n1,2-dichloroethane\tClCCCl\n1,2,4-trichlorobenzene\tClc1ccc(Cl)c(Cl)c1\n1,2,3-trichloropropane\tClCC(Cl)CCl\n';

  const table = readMoleculeTable(text);

  expect(table.delimiter).toBe('\t');
  expect(table.rows[1]?.cells).toStrictEqual([
    '1,2,4-trichlorobenzene',
    'Clc1ccc(Cl)c(Cl)c1',
  ]);
});

test.each([
  ['Name;SMILES\nethanol;CCO\nbenzene;c1ccccc1\n', ';'],
  ['Name\tSMILES\nethanol\tCCO\nbenzene\tc1ccccc1\n', '\t'],
  ['Name|SMILES\nethanol|CCO\nbenzene|c1ccccc1\n', '|'],
])(
  'a table of two columns keeps its separator after a trailing newline',
  (text, delimiter) => {
    const table = readMoleculeTable(text);

    expect(table.format).toBe('delimited');
    expect(table.delimiter).toBe(delimiter);
    expect(table.header).toBe(true);
  },
);

test('a comment line does not turn a table into a list', () => {
  const table = readMoleculeTable('CCO;ethanol\n# a comment\n');

  expect(table.format).toBe('delimited');
  expect(table.rows).toStrictEqual([{ line: 1, cells: ['CCO', 'ethanol'] }]);
});

test('a comment holding separators does not decide the separator', () => {
  const text = [
    '# exported on 2026-01-02, by me; keep',
    'CC(C)C(C)C;2,3-dimethylbutane;79-29-8',
    'CC(C)CC(C)C;2,4-dimethylpentane;108-08-7',
    '',
  ].join('\n');

  const table = readMoleculeTable(text);

  expect(table.format).toBe('delimited');
  expect(table.delimiter).toBe(';');
  expect(table.rows).toStrictEqual([
    { line: 2, cells: ['CC(C)C(C)C', '2,3-dimethylbutane', '79-29-8'] },
    { line: 3, cells: ['CC(C)CC(C)C', '2,4-dimethylpentane', '108-08-7'] },
  ]);
});

test('a pipe table whose names hold a comma each is not read on the commas', () => {
  const table = readMoleculeTable(
    'benzoic acid, absolute|OC(=O)c1ccccc1\nparacetamol, absolute|CC(=O)Nc1ccc(O)cc1\n',
  );

  expect(table.delimiter).toBe('|');
  expect(table.structureColumn).toBe(1);
  expect(table.rows[1]?.cells).toStrictEqual([
    'paracetamol, absolute',
    'CC(=O)Nc1ccc(O)cc1',
  ]);
});

test('names with one comma each do not make a list of commas', () => {
  const table = readMoleculeTable(
    'CC(C)C(C)C;2,3-dimethylbutane\nCC(C)CC(C)C;2,4-dimethylpentane\n',
  );

  expect(table.delimiter).toBe(';');
  expect(table.rows[0]?.cells).toStrictEqual([
    'CC(C)C(C)C',
    '2,3-dimethylbutane',
  ]);
});

test('naming the separator reads the file as a table whatever it holds', () => {
  const table = readMoleculeTable('CCO\nCCC', { delimiter: ',' });

  expect(table.format).toBe('delimited');
  expect(table.delimiter).toBe(',');
  expect(table.rows).toStrictEqual([
    { line: 1, cells: ['CCO'] },
    { line: 2, cells: ['CCC'] },
  ]);
});

test('the separators the guess chooses among can be named', () => {
  const text = 'CCO|ethanol\nc1ccccc1|benzene';

  expect(readMoleculeTable(text).format).toBe('delimited');
  expect(readMoleculeTable(text, { delimiters: ['\t', ','] }).format).toBe(
    'lines',
  );
});
