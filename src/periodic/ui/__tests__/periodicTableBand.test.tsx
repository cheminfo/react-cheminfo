import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { PeriodicTable } from '../PeriodicTable.tsx';

/** A period number on the band, in the cell beside La or Ac. */
const PERIOD_ON_BAND = /grid-column:4;grid-row:1[01]">(?<period>[67])</gu;

/** The same number in the strip down the left of the table. */
const PERIOD_IN_STRIP = /grid-column:1;grid-row:1[01]">(?<period>[67])</gu;

test('the band runs down group 3 and reads the numbers of each series', () => {
  const html = renderToStaticMarkup(<PeriodicTable fBlock="band" />);
  const band = html.split('data-testid="f-block-insertion"', 2)[1];

  expect(band).toContain('grid-column:3;grid-row:6 / 11');
  expect(html).toContain('grid-column:3;grid-row:6">57–71</div>');
  expect(html).toContain('grid-column:3;grid-row:7">89–103</div>');
  // The arrowhead is the rail's.
  expect(html).not.toContain('<path');
});

test('with headers, the periods of the two rows are written on the band', () => {
  const banded = renderToStaticMarkup(<PeriodicTable headers fBlock="band" />);
  const railed = renderToStaticMarkup(<PeriodicTable headers />);

  expect(banded).toContain('grid-column:4;grid-row:7 / 12');
  expect(periods(banded, PERIOD_ON_BAND)).toStrictEqual(['6', '7']);
  expect(periods(banded, PERIOD_IN_STRIP)).toStrictEqual([]);
  expect(periods(railed, PERIOD_ON_BAND)).toStrictEqual([]);
  expect(periods(railed, PERIOD_IN_STRIP)).toStrictEqual(['6', '7']);
});

test('a banded table with its mark waived numbers the two rows in the strip', () => {
  const html = renderToStaticMarkup(
    <PeriodicTable headers fBlock="band" markers={false} />,
  );

  expect(html).not.toContain('f-block-insertion');
  expect(html).not.toContain('57–71');
  expect(periods(html, PERIOD_IN_STRIP)).toStrictEqual(['6', '7']);
});

test('a 32-column table ignores the form', () => {
  expect(
    renderToStaticMarkup(<PeriodicTable columns={32} fBlock="band" />),
  ).toBe(renderToStaticMarkup(<PeriodicTable columns={32} />));
});

function periods(html: string, pattern: RegExp): string[] {
  const found: string[] = [];
  for (const match of html.matchAll(pattern)) {
    found.push(match.groups?.period ?? '');
  }
  return found;
}
