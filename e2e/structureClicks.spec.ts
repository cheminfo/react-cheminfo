import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { openStory } from './story.ts';

// The depiction pulls openchemlib, which a cold Vite dev server compiles before
// it serves it.
test.describe.configure({ timeout: 90_000 });

/**
 * The cursor the browser shows over the first target of one kind.
 * @param page - The story.
 * @param kind - Atoms or bonds.
 * @returns The computed `cursor` of that target.
 */
async function cursorOver(page: Page, kind: 'Atom' | 'Bond'): Promise<string> {
  const target = page.locator(`svg .event[id*=":${kind}:"]`).first();
  await expect(target).toBeAttached();
  return target.evaluate(
    (element) => globalThis.getComputedStyle(element).cursor,
  );
}

test('an atom that takes a click shows the pointer, a bond that does not keeps the arrow', async ({
  page,
}) => {
  await openStory(page, 'structure-structure--clickable-atoms');

  expect(await cursorOver(page, 'Atom')).toBe('pointer');
  expect(await cursorOver(page, 'Bond')).toBe('auto');

  await page.locator('svg .event[id*=":Atom:"]').first().click();
  await expect(page.getByText('atom 0', { exact: true })).toBeVisible();
});

test('a structure nobody clicks keeps the arrow over its atoms', async ({
  page,
}) => {
  await openStory(page, 'structure-structure--default');

  expect(await cursorOver(page, 'Atom')).toBe('auto');
});
