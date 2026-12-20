import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { PERIODIC_ELEMENTS } from '../src/periodic/core/elements.ts';

import {
  PNG_HEIGHT_AT,
  PNG_SIGNATURE,
  PNG_WIDTH_AT,
  openFigurePanel,
  save,
} from './figurePanel.ts';
import { openStory } from './story.ts';

// The property map with its strips, its corner and its key, and a bar above
// it carrying the save glyph.
const STORY = 'periodic-periodictable--download';

test('the table is saved as an SVG holding every cell, its strips and its key', async ({
  page,
}) => {
  await openStory(page, STORY);
  await openFigurePanel(page);
  await expect(
    page.getByRole('radio', { name: 'SVG', exact: true }),
  ).toBeChecked();

  const download = await save(page);
  expect(download.suggestedFilename()).toBe('electronegativity.svg');
  const file = readFileSync(await download.path(), 'utf8');

  expect(file.match(/<g data-figure="html"/gu)).toHaveLength(1);
  for (const { symbol } of PERIODIC_ELEMENTS) {
    expect(file).toContain(`>${symbol}</text>`);
  }
  // The value the map is coloured by, the numbers of the strips and the key.
  expect(file).toContain('>3.44</text>');
  expect(file).toContain('>18</text>');
  expect(file).toContain('>Halogen</text>');
  // The line the f block goes back in at, and its arrowhead, over the cells.
  const lastCell = file.lastIndexOf('>Yb</text>');
  expect(file.indexOf('fill="rgb(91, 104, 117)"/>')).toBeGreaterThan(lastCell);
  expect(file.indexOf('<path d="M5 0 10 8H0Z"')).toBeGreaterThan(lastCell);
  // The tokens are written out, since the file has left the site.
  expect(file).not.toContain('var(--');
  // The corner and the glyph are controls, and stay behind.
  expect(file).not.toContain('◢');
  expect(file).not.toContain('Save this figure');
});

test('the table is saved as a PNG of the size it has on screen, at 300 dpi', async ({
  page,
}) => {
  await openStory(page, STORY);
  const box = await page.locator('#periodic-figure').boundingBox();
  expect(box).not.toBeNull();

  await openFigurePanel(page);
  await page.getByRole('radio', { name: 'PNG', exact: true }).click();
  await expect(
    page.getByRole('radio', { name: '300 dpi', exact: true }),
  ).toBeChecked();
  const download = await save(page);
  const file = readFileSync(await download.path());

  // 300 dpi paints each CSS pixel, a 96th of an inch, as 300 / 96 pixels.
  expect(file.subarray(0, 8).toString('hex')).toBe(PNG_SIGNATURE);
  expect({
    width: file.readUInt32BE(PNG_WIDTH_AT),
    height: file.readUInt32BE(PNG_HEIGHT_AT),
  }).toStrictEqual({
    width: Math.round((Math.round(box?.width ?? 0) * 300) / 96),
    height: Math.round((Math.round(box?.height ?? 0) * 300) / 96),
  });
});

test('a print keeps the table and its numbers, and drops its two controls', async ({
  page,
}) => {
  await openStory(page, STORY);
  await expect(page.getByTestId('save-table')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'All elements' }),
  ).toBeAttached();

  await page.emulateMedia({ media: 'print' });

  await expect(page.getByTestId('save-table')).toBeHidden();
  await expect(page.getByRole('button', { name: 'All elements' })).toBeHidden();
  await expect(page.getByTestId('element-Fe')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Group 18' })).toBeVisible();
  await expect(page.getByText('Halogen', { exact: true })).toBeVisible();
});

test('the corner shows itself when pointed at, and takes the whole table', async ({
  page,
}) => {
  await openStory(page, STORY);
  const corner = page.getByRole('button', { name: 'All elements' });
  await expect(corner).toHaveCSS('opacity', '0');

  await corner.hover();
  await expect(corner).toHaveCSS('opacity', '1');
  await corner.click();
  await expect(page.getByText('Last header clicked: all')).toBeVisible();

  await page.getByTestId('element-Fe').hover();
  await expect(corner).toHaveCSS('opacity', '0');
});

test('the corner shows itself when the keyboard reaches it', async ({
  page,
}) => {
  await openStory(page, STORY);
  const corner = page.getByRole('button', { name: 'All elements' });
  await page.getByTestId('save-table').focus();

  await page.keyboard.press('Tab');

  await expect(corner).toBeFocused();
  await expect(corner).toHaveCSS('opacity', '1');
});
