import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import type { VirtualTableColumn } from '../VirtualTable.tsx';
import { VirtualTable } from '../VirtualTable.tsx';

const COLUMNS: VirtualTableColumn[] = [
  { id: 'id', header: 'Id', cell: (row) => row + 1 },
  { id: 'area', header: <b>Area</b>, cell: (row) => (row + 1) * 10 },
];

test('before its region is laid out a table draws its sticky header, ruled, and the room of its rows', () => {
  expect(
    renderToStaticMarkup(
      <VirtualTable rows={136} columns={COLUMNS} rowHeight={36} />,
    ),
  ).toBe(
    '<div style="height:100%;overflow:auto"><table class="bp6-html-table bp6-compact">' +
      '<thead style="position:sticky;top:0;z-index:1;background:var(--surface)">' +
      '<tr style="box-shadow:inset 0 -1px var(--border)"><th>Id</th><th><b>Area</b></th></tr></thead>' +
      '<tbody><tr><td colSpan="2" style="height:4896px;padding:0"></td></tr></tbody></table></div>',
  );
});

test('a table listing no row says so under its header, with no line of its own', () => {
  const markup = renderToStaticMarkup(
    <VirtualTable
      rows={0}
      columns={COLUMNS}
      rowHeight={36}
      empty="No object here."
    />,
  );

  expect(markup.slice(markup.indexOf('<tbody>'))).toBe(
    '<tbody><tr><td colSpan="2" style="box-shadow:none;text-align:center;color:var(--text-muted)">No object here.</td></tr></tbody></table></div>',
  );
});
