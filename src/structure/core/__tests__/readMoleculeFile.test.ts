import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test } from 'vitest';

import { readMoleculeFile } from '../readMoleculeFile.ts';

test('the first sheet of a workbook is read, numbers and dates as text', async () => {
  const bytes = readFileSync(join(import.meta.dirname, 'data/molecules.xlsx'));
  const file = new File([bytes], 'Molecules.XLSX');

  await expect(readMoleculeFile(file)).resolves.toStrictEqual({
    format: 'xlsx',
    columns: ['Name', 'SMILES', 'CAS No.', 'Purity (%)', 'Received'],
    header: true,
    structureColumn: 1,
    labelColumn: 0,
    rows: [
      { line: 2, cells: ['ethanol', 'CCO', '64-17-5', '99.8', '2026-12-01'] },
      { line: 4, cells: ['benzene', 'c1ccccc1', '71-43-2', '99.5', ''] },
    ],
  });
});

test('an old .xls workbook is refused with what to do', async () => {
  const file = new File([new Uint8Array([0xd0, 0xcf])], 'old.xls');

  await expect(readMoleculeFile(file)).rejects.toThrow(
    'This is an old .xls workbook, so nothing was read. Save it as .xlsx and open it again.',
  );
});

test('a text file is read by its content, whatever its extension', async () => {
  const file = new File(['SMILES;Name\nCCO;ethanol\n'], 'list.txt');

  await expect(readMoleculeFile(file)).resolves.toStrictEqual({
    format: 'delimited',
    delimiter: ';',
    columns: ['SMILES', 'Name'],
    header: true,
    structureColumn: 0,
    labelColumn: 1,
    rows: [{ line: 2, cells: ['CCO', 'ethanol'] }],
  });
});

test('a blob with no name is read as text', async () => {
  const table = await readMoleculeFile(new Blob(['CCO ethanol\n']));

  expect(table.format).toBe('lines');
  expect(table.rows).toStrictEqual([{ line: 1, cells: ['CCO', 'ethanol'] }]);
});

test('a text file is decoded from its bytes, latin1 included', async () => {
  const bytes = readFileSync(join(import.meta.dirname, 'data/latin1.smi'));
  const table = await readMoleculeFile(new File([bytes], 'list.smi'));

  expect(table.format).toBe('lines');
  expect(table.rows).toStrictEqual([
    { line: 1, cells: ['CCO', 'café'] },
    { line: 2, cells: ['c1ccccc1', 'benzène'] },
  ]);
});

test('the separator a caller names is used, and a workbook ignores it', async () => {
  const csv = await readMoleculeFile(new File(['CCO\nCCC'], 'list.csv'), {
    delimiter: ',',
  });
  const bytes = readFileSync(join(import.meta.dirname, 'data/molecules.xlsx'));
  const workbook = await readMoleculeFile(new File([bytes], 'molecules.xlsx'), {
    delimiter: ';',
  });

  expect(csv.format).toBe('delimited');
  expect(csv.delimiter).toBe(',');
  expect(workbook.format).toBe('xlsx');
  expect('delimiter' in workbook).toBe(false);
});
