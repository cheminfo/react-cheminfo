/**
 * The banded 18-column table: group 3 gives way, from period 6 down, to a band
 * that says where the two rows underneath come from.
 */

import { readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { openFigurePanel, save } from './figurePanel.ts';
import { openStory } from './story.ts';

const STORY = 'periodic-periodictable--band';

async function edges(page: Page, testId: string) {
  const box = await page.getByTestId(testId).boundingBox();
  if (box === null) throw new Error(`nothing drawn for ${testId}`);
  return {
    left: box.x,
    right: box.x + box.width,
    top: box.y,
    bottom: box.y + box.height,
  };
}

test('the band fills group 3 from period 6 to the last actinoid', async ({
  page,
}) => {
  await openStory(page, STORY);
  await expect(page.locator('[data-measured]')).toHaveCount(1);

  const band = await edges(page, 'f-block-insertion');
  const yttrium = await edges(page, 'element-Y');
  const hafnium = await edges(page, 'element-Hf');
  const lanthanum = await edges(page, 'element-La');
  const actinium = await edges(page, 'element-Ac');
  const lutetium = await edges(page, 'element-Lu');
  const oganesson = await edges(page, 'element-Og');

  expect(band.left).toBeCloseTo(yttrium.left, 0);
  expect(band.right).toBeCloseTo(yttrium.right, 0);
  expect(band.top).toBeCloseTo(hafnium.top, 0);
  expect(band.bottom).toBeCloseTo(actinium.bottom, 0);
  expect(lanthanum.left).toBeCloseTo(hafnium.left, 0);
  expect(lutetium.right).toBeCloseTo(oganesson.right, 0);
});

for (const width of [1100, 360]) {
  test(`the numbers of the series stay on the band in a ${String(width)}px window`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openStory(page, STORY);
    await expect(page.locator('[data-measured]')).toHaveCount(1);

    const band = await edges(page, 'f-block-insertion');
    // The words, not the cells holding them: they may be wider than those.
    const words = await page
      .getByText(/^(?:57–71|89–103)$/u)
      .evaluateAll((elements) =>
        elements.map((element) => {
          const run = document.createRange();
          run.selectNodeContents(element);
          const { left, right } = run.getBoundingClientRect();
          return { left, right };
        }),
      );

    expect(words).toHaveLength(2);
    for (const { left, right } of words) {
      expect(left).toBeGreaterThanOrEqual(band.left);
      expect(right).toBeLessThanOrEqual(band.right);
    }
  });
}

test('a saved table keeps the band, with its numbers over it', async ({
  page,
}) => {
  await openStory(page, STORY);
  await openFigurePanel(page);
  const download = await save(page);
  const file = readFileSync(await download.path(), 'utf8');

  const band = file.indexOf('fill="rgb(91, 104, 117)"/>');
  expect(band).toBeGreaterThan(0);
  expect(file.indexOf('>57–71</text>')).toBeGreaterThan(band);
  expect(file.indexOf('>89–103</text>')).toBeGreaterThan(band);
});
