import { Molecule } from 'openchemlib';
import { create } from 'sdf-creator';
import { expect, test } from 'vitest';

import type { MoleculeEntry } from '../moleculeTableEntries.ts';
import { moleculeTableEntries } from '../moleculeTableEntries.ts';
import { looksLikeSdf } from '../moleculeTableSdf.ts';
import { readMoleculeTable } from '../readMoleculeTable.ts';
import { readStructure } from '../readStructure.ts';

function entriesOf(text: string): MoleculeEntry[] {
  return moleculeTableEntries(readMoleculeTable(text));
}

function sdfOf(records: Array<Record<string, string>>): string {
  const rows: Array<Record<string, string>> = [];
  for (const { smiles, ...fields } of records) {
    rows.push({
      molfile: Molecule.fromSmiles(smiles ?? '').toMolfile(),
      ...fields,
    });
  }
  return create(rows).sdf;
}

test('reads one structure per line', () => {
  expect(entriesOf('CCO\nc1ccccc1')).toStrictEqual([
    { structure: 'CCO', line: 1 },
    { structure: 'c1ccccc1', line: 2 },
  ]);
});

test('takes whatever follows a space as the name', () => {
  expect(entriesOf('CCO ethanol')).toStrictEqual([
    { structure: 'CCO', label: 'ethanol', line: 1 },
  ]);
});

test('a name may hold spaces of its own', () => {
  expect(entriesOf('OC(=O)c1ccccc1 benzoic acid')).toStrictEqual([
    { structure: 'OC(=O)c1ccccc1', label: 'benzoic acid', line: 1 },
  ]);
});

test.each([
  ['CCO\tethanol', 'ethanol'],
  ['CCO;ethanol', 'ethanol'],
  ['CCO,ethanol', 'ethanol'],
  ['CCO, ethanol', 'ethanol'],
  ['CCO|ethanol', 'ethanol'],
])('splits %s on its separator', (line, label) => {
  expect(entriesOf(line)[0]?.label).toBe(label);
});

test('keeps the original line number through blanks and comments', () => {
  const text = '# a heading\n\nCCO ethanol\n\n   \nc1ccccc1 benzene\n';

  expect(entriesOf(text)).toStrictEqual([
    { structure: 'CCO', label: 'ethanol', line: 3 },
    { structure: 'c1ccccc1', label: 'benzene', line: 6 },
  ]);
});

test('a structure with no name carries no label at all', () => {
  const [entry] = entriesOf('CCO');

  expect(entry).toStrictEqual({ structure: 'CCO', line: 1 });
  expect('label' in (entry ?? {})).toBe(false);
});

test('handles Windows line endings', () => {
  expect(entriesOf('CCO ethanol\r\nc1ccccc1 benzene')).toHaveLength(2);
});

test('an empty list is empty', () => {
  expect(entriesOf('')).toStrictEqual([]);
  expect(entriesOf('\n\n  \n')).toStrictEqual([]);
});

test('an SDF is read as a list, one entry per record', () => {
  const sdf = sdfOf([
    { smiles: 'CCO', Name: 'ethanol' },
    { smiles: 'c1ccccc1', Name: 'benzene' },
  ]);

  expect(looksLikeSdf(sdf)).toBe(true);

  const entries = entriesOf(sdf);

  expect(entries).toHaveLength(2);
  expect(entries[0]?.label).toBe('ethanol');
  expect(entries[1]?.label).toBe('benzene');
  expect(entries[0]?.structure).toContain('V2000');
  expect(
    Molecule.fromMolfile(
      readStructure(entries[1]?.structure ?? '').value,
    ).getAllAtoms(),
  ).toBe(6);
});

test('an SDF record with no name field carries no label', () => {
  const sdf = sdfOf([{ smiles: 'CCO', CLogP: '-0.14' }]);

  expect(entriesOf(sdf)[0]?.label).toBeUndefined();
});

test('a list of SMILES is not mistaken for an SDF', () => {
  expect(looksLikeSdf('CCO ethanol\nc1ccccc1 benzene')).toBe(false);
});

test('a blank-separated file is read a line at a time, whatever it holds', () => {
  const table = readMoleculeTable('CCO ethanol\nOC(=O)c1ccccc1 benzoic acid');

  expect(table.format).toBe('lines');
  expect(table.delimiter).toBeUndefined();
  expect(moleculeTableEntries(table)[1]?.label).toBe('benzoic acid');
});

test('a CSV with a header names its columns and keeps the rest as fields', () => {
  const table = readMoleculeTable(
    'ID,Name,SMILES,CAS\n1,ethanol,CCO,64-17-5\n2,benzene,c1ccccc1,71-43-2',
  );

  expect(table.format).toBe('delimited');
  expect(table.delimiter).toBe(',');
  expect(table.columns).toStrictEqual(['ID', 'Name', 'SMILES', 'CAS']);
  expect(table.structureColumn).toBe(2);
  expect(table.labelColumn).toBe(1);
  expect(table.header).toBe(true);
  expect(moleculeTableEntries(table)).toStrictEqual([
    {
      structure: 'CCO',
      label: 'ethanol',
      line: 2,
      fields: { ID: '1', CAS: '64-17-5' },
    },
    {
      structure: 'c1ccccc1',
      label: 'benzene',
      line: 3,
      fields: { ID: '2', CAS: '71-43-2' },
    },
  ]);
});

test('the column is found by reading it, not by trusting the header', () => {
  const table = readMoleculeTable(
    'first,second\nethanol,CCO\nbenzene,c1ccccc1',
  );

  expect(table.structureColumn).toBe(1);
  expect(table.labelColumn).toBe(0);
});

test('a formula column is not a structure column: it does not parse', () => {
  const table = readMoleculeTable(
    'Name,Formula,SMILES\nethanol,C2H6O,CCO\nbenzene,C6H6,c1ccccc1',
  );

  expect(table.structureColumn).toBe(2);
  expect(moleculeTableEntries(table)[0]?.fields).toStrictEqual({
    Formula: 'C2H6O',
  });
});

test('a header saying SMILES breaks a real tie between parsing columns', () => {
  // Both `Reagent` and `SMILES` hold readable structures, so reading alone
  // cannot choose — this is the case the header rule exists for.
  const table = readMoleculeTable(
    'Name,Reagent,SMILES\nethanol,CC,CCO\nbenzene,CC,c1ccccc1',
  );
  const entries = moleculeTableEntries(table);

  expect(table.header).toBe(true);
  expect(table.structureColumn).toBe(2);
  expect(entries[0]?.structure).toBe('CCO');
  expect(entries[0]?.fields).toStrictEqual({ Reagent: 'CC' });
});

test('with no header to consult, the leftmost parsing column wins the tie', () => {
  // The control for the test above: same columns, no header row, so the rule
  // has nothing to read and falls back to position.
  const table = readMoleculeTable('ethanol,CC,CCO\nbenzene,CC,c1ccccc1');

  expect(table.header).toBe(false);
  expect(table.structureColumn).toBe(1);
  expect(moleculeTableEntries(table)[0]?.structure).toBe('CC');
});

test('a name is taken from Name rather than from ID', () => {
  const entries = entriesOf('ID\tName\tSMILES\nA1\tethanol\tCCO');

  expect(entries[0]?.label).toBe('ethanol');
  expect(entries[0]?.fields).toStrictEqual({ ID: 'A1' });
});

test('a table with no header calls its columns by their position', () => {
  const table = readMoleculeTable('CCO,ethanol,46.07\nc1ccccc1,benzene,78.11');

  expect(table.header).toBe(false);
  expect(table.columns).toStrictEqual(['Column 1', 'Column 2', 'Column 3']);
  expect(moleculeTableEntries(table)[0]).toStrictEqual({
    structure: 'CCO',
    label: 'ethanol',
    line: 1,
    fields: { 'Column 3': '46.07' },
  });
});

test('a quoted name holding the separator stays one name', () => {
  expect(entriesOf('smiles,name\nCCO,"ethanol, absolute"')[0]?.label).toBe(
    'ethanol, absolute',
  );
});

test('a quoted field spanning two lines still numbers the rows by line', () => {
  const entries = entriesOf(
    'smiles,name\nCCO,"ethanol\nabsolute"\nc1ccccc1,benzene',
  );

  expect(entries[0]?.line).toBe(2);
  expect(entries[1]).toStrictEqual({
    structure: 'c1ccccc1',
    label: 'benzene',
    line: 4,
  });
});

test('a header the file does not carry is not invented', () => {
  expect(readMoleculeTable('CCO,ethanol\nc1ccccc1,benzene').header).toBe(false);
  expect(entriesOf('CCO,ethanol')[0]?.line).toBe(1);
});

test('an SDF keeps every field of a record beside the name', () => {
  const sdf = sdfOf([
    {
      smiles: 'CCO',
      Name: 'ethanol',
      CLogP: '-0.14',
      CAS: '64-17-5',
    },
  ]);

  expect(entriesOf(sdf)[0]?.fields).toStrictEqual({
    CLogP: '-0.14',
    CAS: '64-17-5',
  });
});

test('a one-column list drops an unreadable first line as its header', () => {
  // `SMILES` over a column of structures is a header, and the only thing that
  // tells it from a structure is that it does not read as one.
  const entries = entriesOf('SMILES\nCCO\nCCC');

  expect(entries.map((entry) => entry.structure)).toStrictEqual(['CCO', 'CCC']);
  expect(entries.map((entry) => entry.line)).toStrictEqual([2, 3]);
});

test('a one-column list keeps a readable first line', () => {
  const entries = entriesOf('CCO\nCCC\nCCCC');

  expect(entries.map((entry) => entry.structure)).toStrictEqual([
    'CCO',
    'CCC',
    'CCCC',
  ]);
  expect(entries.map((entry) => entry.line)).toStrictEqual([1, 2, 3]);
});

test('a row with no name is named by its identifier, which is then not a field', () => {
  const entries = entriesOf(
    'ID,Name,SMILES,Batch\nA1,ethanol,CCO,B1\nA2,,c1ccccc1,B2',
  );

  expect(entries).toStrictEqual([
    {
      structure: 'CCO',
      label: 'ethanol',
      line: 2,
      fields: { ID: 'A1', Batch: 'B1' },
    },
    { structure: 'c1ccccc1', label: 'A2', line: 3, fields: { Batch: 'B2' } },
  ]);
});

test('an SDF record with no Name is named by its ID', () => {
  const sdf = sdfOf([
    { smiles: 'CCO', Name: 'ethanol', ID: 'A1' },
    { smiles: 'c1ccccc1', ID: 'A2' },
  ]);
  const entries = entriesOf(sdf);

  expect(entries[0]?.label).toBe('ethanol');
  expect(entries[0]?.fields).toStrictEqual({ ID: 'A1' });
  expect(entries[1]?.label).toBe('A2');
  expect(entries[1]?.fields).toBeUndefined();
});

test('a list nothing parses in is read from its first column, named by the next', () => {
  const table = readMoleculeTable('foo bar\nbaz qux');

  expect(table.structureColumn).toBe(0);
  expect(moleculeTableEntries(table)).toStrictEqual([
    { structure: 'foo', label: 'bar', line: 1 },
    { structure: 'baz', label: 'qux', line: 2 },
  ]);
});

test('a header in another alphabet than English is still a header', () => {
  const table = readMoleculeTable(
    'Nomé\tSMILES\nethanol\tCCO\nbenzene\tc1ccccc1',
  );

  expect(table.header).toBe(true);
  expect(table.columns).toStrictEqual(['Nomé', 'SMILES']);
  expect(moleculeTableEntries(table)[0]).toStrictEqual({
    structure: 'CCO',
    label: 'ethanol',
    line: 2,
  });
});
