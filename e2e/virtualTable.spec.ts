import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { openStory } from './story.ts';

/*
 * The long table draws only the rows in view, under a header that sticks to
 * the top of its box, and brings a row in when asked — read where the browser
 * lays them out, which no markup test can say.
 */

const STORY = 'panels-virtualtable--bringing-a-row-in';

test('a row asked for comes to the middle of the rows, under a header that stays put', async ({
  page,
}) => {
  await openStory(page, STORY);
  await expect(
    page.getByRole('cell', { name: '1', exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Object 500', exact: true }).click();
  await expect
    .poll(async () => {
      const place = await placeOf(page, 499);
      return place === null ? null : [place.header, place.fromMiddle];
    })
    .toStrictEqual([0, 0]);

  await page.getByRole('button', { name: 'Object 1', exact: true }).click();
  await expect
    .poll(async () => {
      const place = await placeOf(page, 0);
      return place === null
        ? null
        : [place.header, place.underHeader, place.scrolled];
    })
    .toStrictEqual([0, 0, 0]);
});

/** Where a drawn row stands in its table, CSS pixels rounded. */
interface RowPlace {
  /** The header's top, below the top of the box the rows scroll in. */
  header: number;
  /** The row's top, below the header's bottom. */
  underHeader: number;
  /** The row's middle, below the middle of the rows' view under the header. */
  fromMiddle: number;
  /** How far the box is scrolled. */
  scrolled: number;
}

/**
 * Where a row of the story's table stands.
 * @param page - The page showing the story.
 * @param row - The row, in the table's order.
 * @returns Its place, or `null` while it is not drawn.
 */
async function placeOf(page: Page, row: number): Promise<RowPlace | null> {
  return page.evaluate((index) => {
    const table = document.querySelector('table.bp6-html-table');
    const region = table?.parentElement;
    const head = table?.querySelector('thead');
    const line = table?.querySelector(
      `tr[data-index="${CSS.escape(String(index))}"]`,
    );
    if (!region || !head || !line) return null;
    const top = region.getBoundingClientRect().top + region.clientTop;
    const header = head.getBoundingClientRect();
    const drawn = line.getBoundingClientRect();
    const middle = (header.bottom + top + region.clientHeight) / 2;
    return {
      header: Math.round(header.top - top) + 0,
      underHeader: Math.round(drawn.top - header.bottom) + 0,
      fromMiddle: Math.round((drawn.top + drawn.bottom) / 2 - middle) + 0,
      scrolled: Math.round(region.scrollTop),
    };
  }, row);
}
