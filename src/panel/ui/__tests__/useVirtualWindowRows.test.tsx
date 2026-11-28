// @vitest-environment jsdom
/**
 * A list the window scrolls, laid out down the page: jsdom lays nothing out,
 * so the list's place on the page is stood in for.
 */

import type { ReactElement } from 'react';
import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { useVirtualWindowRows } from '../useVirtualWindowRows.ts';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // jsdom scrolls nothing, and says so on every call the virtualiser makes.
  vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * A table of a thousand rows 30 px tall, as the hook draws it.
 * @returns The table.
 */
function List(): ReactElement {
  const { indices, before, after, measureList } = useVirtualWindowRows(
    1000,
    30,
  );
  return (
    <table>
      <tbody ref={measureList}>
        <tr data-spacer style={{ height: before }} />
        {indices.map((index) => (
          <tr key={index} data-index={index} />
        ))}
        <tr data-spacer style={{ height: after }} />
      </tbody>
    </table>
  );
}

/**
 * The heights the table's two spacers were given.
 * @returns The one above the drawn rows, then the one below, CSS pixels.
 */
function spacers(): number[] {
  const rows = host.querySelectorAll<HTMLElement>('[data-spacer]');
  return Array.from(rows, (row) => Number.parseFloat(row.style.height));
}

test('a list starting down the page draws its first rows right at its top, the margin left out of its spacers', () => {
  vi.spyOn(
    HTMLTableSectionElement.prototype,
    'getBoundingClientRect',
  ).mockReturnValue(DOMRect.fromRect({ y: 600 }));
  act(() => root.render(<List />));

  // The window (768 px tall) shows the list's first 168 px: rows 0 to 5,
  // and twelve more below them.
  const drawn = host.querySelectorAll<HTMLElement>('[data-index]');

  expect(Array.from(drawn, (row) => Number(row.dataset.index))).toStrictEqual([
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17,
  ]);
  expect(spacers()).toStrictEqual([0, 29_460]);
});
