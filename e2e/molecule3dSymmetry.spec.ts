import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { changedPixels } from './sceneChanges.ts';
import { largestDifference, settledScene } from './sceneInk.ts';
import { openStory } from './story.ts';

// molstar needs a real WebGL2 context, which headless Chromium only gets from
// the software renderer.
test.use({
  launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader'] },
});

/** An open panel, never the tooltip of the button that opened it. */
const PANEL = '.bp6-popover:not(.bp6-tooltip)';

/** The largest difference, over red, green and blue, still one same pixel. */
const SAME_PIXEL = 32;

/** Hides the corner naming the group, so a picture compares the scene alone. */
const NO_BADGE =
  '[data-testid="molecule3d-symmetry-badge"] { visibility: hidden !important; }';

test('the Symmetry button draws the elements of benzene, and takes them away again', async ({
  page,
}) => {
  // molstar's lazy chunk and a software-rendered scene outlast 30 s cold.
  test.setTimeout(120_000);
  await openStory(page, 'molecule3d-symmetry--hidden');
  const canvas = page.getByTestId('molecule3d').locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 60_000 });
  await leaveToolbar(page, canvas);
  const plain = await settledScene(page, canvas);

  const toggle = page.getByRole('button', { name: 'Symmetry', exact: true });
  await toggle.click();
  await leaveToolbar(page, canvas);
  const badge = page.getByTestId('molecule3d-symmetry-badge');
  await expect(page.getByTestId('molecule3d-point-group')).toHaveText('D6h');
  await expect(badge).toContainText('at 0.10 Å');
  await expect(
    badge.getByRole('link', { name: 'Open in SymmeTry' }),
  ).toHaveAttribute(
    'href',
    /^https:\/\/symmetry\.cheminfo\.org\/\?xyz=[\w-]+&tolerance=0\.1$/,
  );
  await settledScene(page, canvas, 'test-results/molecule3d-symmetry.png');

  // The corner stays hidden from here on: it is gone once the elements are.
  await page.addStyleTag({ content: NO_BADGE });
  const drawn = await settledScene(page, canvas);
  // Six twofold axes, the sixfold one and seven mirrors cover the model.
  const changed = await changedPixels(page, plain, drawn, SAME_PIXEL);
  expect(changed.pixels.size).toBeGreaterThan(2000);

  await toggle.click();
  await leaveToolbar(page, canvas);
  await expect(badge).toHaveCount(0);
  const hidden = await settledScene(page, canvas);
  expect(await largestDifference(page, plain, hidden)).toBeLessThan(SAME_PIXEL);
});

test('the options show the elements, choose them, and say the tolerance', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openStory(page, 'molecule3d-symmetry--hidden');
  await expect(page.getByTestId('molecule3d').locator('canvas')).toBeVisible({
    timeout: 60_000,
  });

  await page.getByRole('button', { name: 'Display options' }).click();
  const options = page.locator(PANEL);
  const note = options.getByTestId('molecule3d-symmetry-off');
  await expect(note).toContainText('The symmetry elements are hidden.');
  const labels = options.getByRole('button', { name: 'Labels', exact: true });
  await expect(labels).toBeDisabled();

  await note.getByRole('button', { name: 'Show them' }).click();
  await expect(note).toHaveCount(0);
  await expect(labels).toBeEnabled();
  await expect(labels).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('molecule3d-point-group')).toHaveText('D6h');
  await expect(
    options.getByTestId('molecule3d-symmetry-tolerance-value'),
  ).toHaveText('0.10');

  await labels.click();
  await expect(labels).toHaveAttribute('aria-pressed', 'false');
  await expect(
    options.getByRole('button', { name: 'Improper axes', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await options.screenshot({
    path: 'test-results/molecule3d-symmetry-options.png',
  });
});

/**
 * Leaves the pointer in the scene's far corner, off the toolbar, whose tooltip
 * would otherwise sit over the pictures being compared.
 * @param page - The page showing the viewer.
 * @param canvas - molstar's canvas.
 */
async function leaveToolbar(page: Page, canvas: Locator): Promise<void> {
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the viewer drew no canvas');
  await page.mouse.move(box.x + box.width - 4, box.y + box.height - 4);
  await expect(page.locator('.bp6-tooltip')).toHaveCount(0);
}
