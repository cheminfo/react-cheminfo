import { readFile } from 'node:fs/promises';

import type { Locator } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { readClipboardText } from '../src/host/testing/chatFrame.ts';
import type { Molecule3DCamera } from '../src/molecule3d/core/camera.ts';
import { parseMolecule3DCamera } from '../src/molecule3d/core/camera.ts';

import { drawnPixels } from './sceneChanges.ts';
import { settledScene } from './sceneInk.ts';
import { openStory } from './story.ts';

// molstar needs a real WebGL2 context, which headless Chromium only gets from
// the software renderer.
test.use({
  launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader'] },
});

/** An open panel, never the tooltip of the button that opened it. */
const PANEL = '.bp6-popover:not(.bp6-tooltip)';

test('the surface is coloured by polarity and states its TPSA', async ({
  page,
}) => {
  // molstar's lazy chunk and a software-rendered surface outlast 30 s cold.
  test.setTimeout(120_000);
  const problems: string[] = [];
  page.on('console', (message) => {
    const text = message.text();
    if (text.includes('GL Driver Message')) return;
    if (message.type() === 'error') problems.push(text);
  });
  page.on('pageerror', (error) => {
    problems.push(error.message);
  });

  await openStory(page, 'molecule3d-moleculeviewer3d--polar-surface');

  await page.getByRole('button', { name: 'Mouse and keyboard' }).click();
  const help = page.getByTestId('molecule3d-help');
  await expect(
    help.getByText('Rotate in the plane of the screen', { exact: true }),
  ).toBeVisible();
  await help.screenshot({ path: 'test-results/molecule3d-help.png' });
  await page.keyboard.press('Escape');
  await expect(help).toHaveCount(0);

  await page.getByRole('button', { name: 'Display options' }).click();
  const options = page.locator(PANEL);

  await expect(options.getByTestId('molecule3d-tpsa-value')).toHaveText(
    'TPSA: 20.2 Å²',
  );
  await expect(options.getByTestId('molecule3d-polarity-legend')).toHaveText(
    'δ+δ−neutral',
  );
  await expect(options.getByTestId('molecule3d-surface-color')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/molecule3d-polarity.png' });

  await options.getByText('Element', { exact: true }).click();
  await expect(options.getByTestId('molecule3d-tpsa-value')).toHaveCount(0);
  await expect(options.getByTestId('molecule3d-polarity-legend')).toHaveCount(
    0,
  );

  await options.getByText('Uniform', { exact: true }).click();

  // The picker is a popover inside the options popover: choosing a colour
  // must leave both open and reach the settings.
  await page
    .getByTestId('molecule3d-surface-color')
    .getByRole('button')
    .click();
  // A preset keeps the surface's opacity, which the picker's alpha shows.
  await page.getByTitle('#332288').click();
  await expect(page.locator('input[value="33228880"]')).toHaveCount(1);
  await expect(page.locator('input[value="50"]')).toHaveCount(1);
  await expect(page.getByText('Surface colour', { exact: true })).toBeVisible();

  expect(problems).toStrictEqual([]);
});

test('the options return to the defaults, the surface left on', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openStory(page, 'molecule3d-moleculeviewer3d--surface-and-spin');

  await page.getByRole('button', { name: 'Display options' }).click();
  const options = page.locator(PANEL);
  const reset = options.getByTestId('molecule3d-reset-settings');
  await expect(reset).toBeDisabled();

  await options.getByText('Spacefill', { exact: true }).click();
  await options.getByText('Polarity', { exact: true }).click();
  await expect(reset).toBeEnabled();
  await options.screenshot({ path: 'test-results/molecule3d-reset.png' });

  await reset.click();
  await expect(reset).toBeDisabled();
  await expect(
    options.getByRole('radio', { name: 'Ball and stick' }),
  ).toHaveAttribute('aria-checked', 'true');
  // The surface is still drawn, so its controls stay live.
  await expect(options.getByRole('radio', { name: 'Uniform' })).toBeEnabled();
});

test('a hidden surface says why its options are greyed, and a copy is offered', async ({
  page,
}) => {
  test.setTimeout(300_000);
  await openStory(page, 'molecule3d-moleculeviewer3d--default');
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 60_000 });

  await page.getByRole('button', { name: 'Display options' }).click();
  const options = page.locator(PANEL);
  const note = options.getByTestId('molecule3d-surface-off');
  await expect(note).toContainText('The surface is hidden.');
  await expect(options.getByRole('radio', { name: 'Polarity' })).toBeDisabled();
  await options.screenshot({ path: 'test-results/molecule3d-surface-off.png' });

  await note.getByRole('button', { name: 'Show it' }).click();
  await expect(note).toHaveCount(0);
  await expect(options.getByRole('radio', { name: 'Polarity' })).toBeEnabled();

  await page.getByRole('button', { name: 'Export image' }).click();
  const panel = page.locator(PANEL).filter({ hasText: 'Export image' });
  // Headless Chromium paints WebGL in software: the surface takes 15–30 s at
  // 300 dpi on an idle machine, many times that beside the other 3D specs. The
  // PNG is taken at the lowest resolution offered, but the figure copied beside
  // it is rendered at up to FIGURE_FRAME_LIMIT pixels whatever the resolution,
  // so the copy is given longer.
  await panel.getByRole('radio', { name: '150 dpi', exact: true }).click();
  await panel.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(panel).toContainText('Copied, as a PNG', { timeout: 210_000 });
  await panel.screenshot({ path: 'test-results/molecule3d-copy.png' });
});

test('the model on screen is copied or saved as a molfile of either dialect', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openStory(page, 'molecule3d-moleculeviewer3d--default');
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 60_000 });

  await page.getByRole('button', { name: 'Export image or molfile' }).click();
  const panel = page.locator(PANEL).filter({ hasText: 'Export image' });
  await expect(
    panel.getByRole('radio', { name: '300 dpi', exact: true }),
  ).toBeChecked();

  await panel.getByRole('radio', { name: 'Molfile', exact: true }).click();
  await expect(panel).toContainText(
    'The model on screen, with its 3D coordinates.',
  );
  await panel.getByRole('radio', { name: 'V3000', exact: true }).click();
  await expect(panel).toContainText('As a V3000 molfile, ready to paste.');
  await panel.screenshot({ path: 'test-results/molecule3d-molfile.png' });
  // Copy is held back while the V3000 is being written.
  const copy = panel.getByRole('button', { name: 'Copy', exact: true });
  await expect(copy).not.toHaveAttribute('aria-disabled', 'true');
  await copy.click();
  await expect(panel).toContainText('Copied, as a V3000 molfile.');
  const copied = await readClipboardText(page);
  expect(copied).toContain('V3000');
  expect(copied).toContain('M  V30 BEGIN ATOM');

  const v3000 = await savedMolfile(panel);
  expect(v3000.name).toMatch(/-v3000\.mol$/u);
  expect(v3000.text).toContain('V3000');
  expect(v3000.text).toContain('M  V30 BEGIN ATOM');

  await panel.getByRole('radio', { name: 'V2000', exact: true }).click();
  const v2000 = await savedMolfile(panel);
  expect(v2000.name).toMatch(/-v2000\.mol$/u);
  expect(v2000.text).toContain('V2000');
  expect(v2000.text).not.toContain('M  V30');
});

/**
 * Press Save in the export panel, and read back the molfile the browser wrote.
 * @param panel - The open export panel.
 * @returns The file's name and text.
 */
async function savedMolfile(
  panel: Locator,
): Promise<{ name: string; text: string }> {
  const [download] = await Promise.all([
    panel.page().waitForEvent('download'),
    panel.getByRole('button', { name: 'Save', exact: true }).click(),
  ]);
  return {
    name: download.suggestedFilename(),
    text: await readFile(await download.path(), 'utf8'),
  };
}

test('the canvas fills the screen with its toolbars, their menus included', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openStory(page, 'molecule3d-moleculeviewer3d--default');
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 60_000 });
  const fullScreen = page.getByRole('button', { name: 'Full screen' });
  const options = page.getByRole('button', { name: 'Display options' });

  await fullScreen.click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.fullscreenElement?.querySelector(
            '[data-testid="molecule3d"]',
          ) != null,
      ),
    )
    .toBe(true);
  await expect(fullScreen).toHaveClass(/bp6-active/);

  // A menu portalled to the body would open behind the box filling the screen.
  await options.click();
  await expect(page.locator(PANEL)).toBeVisible();
  expect(
    await page.evaluate(
      (panel) => document.fullscreenElement?.querySelector(panel) != null,
      PANEL,
    ),
  ).toBe(true);
  await page.screenshot({ path: 'test-results/molecule3d-fullscreen.png' });
  await options.click();
  await expect(page.locator(PANEL)).toHaveCount(0);

  await fullScreen.click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === null))
    .toBe(true);
  await expect(fullScreen).not.toHaveClass(/bp6-active/);

  await options.click();
  await expect(page.locator(PANEL)).toBeVisible();
  expect(
    await page.evaluate(
      (panel) =>
        document.querySelector(panel)?.closest('.bp6-portal')?.parentElement ===
        document.body,
      PANEL,
    ),
  ).toBe(true);
});

/** The camera the SharedCamera story opens on: a quarter turn about y. */
const QUARTER_TURN = [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const;

test('a camera a link carries is the one the reopened viewer stands at', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openStory(page, 'molecule3d-moleculeviewer3d--shared-camera');
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible({ timeout: 60_000 });
  const readout = page.getByTestId('molecule3d-camera');
  const box = await canvas.boundingBox();
  if (box === null) throw new Error('the viewer drew no canvas');
  const centreX = box.x + box.width / 2;
  const centreY = box.y + box.height / 2;

  // A view nobody chose is never reported, however the scene settles.
  await expect
    .poll(async () => drawnPixels(page, await settledScene(page, canvas)), {
      timeout: 60_000,
    })
    .toBeGreaterThan(0);
  await expect(readout).toHaveText('—');

  await page.mouse.move(centreX, centreY);
  await page.mouse.down();
  // The trackball turns the model about a degree per pixel, so a short drag.
  await page.mouse.move(centreX + 12, centreY, { steps: 6 });
  await page.mouse.up();
  await expect(readout).not.toHaveText('—', { timeout: 10_000 });
  const left = await settledCamera(readout);
  // The link's quarter turn was applied when the model was framed, and the drag
  // then turned the model a little further. How much further depends on how
  // many of the drag's moves a software-rendered frame took in, so only that
  // it turned is asserted.
  expect(agreement(left.rotation, QUARTER_TURN)).toBeGreaterThan(0.9);
  expect(agreement(left.rotation, QUARTER_TURN)).toBeLessThan(0.999_99);

  await page.getByRole('button', { name: 'Open the link' }).click();
  await expect(readout).toHaveText('—');
  await expect(canvas).toBeVisible({ timeout: 60_000 });

  // A zoom leaves the rotation alone, so the next report shows where the
  // reopened viewer stood: the reader's rotation, not a fresh framing.
  await page.mouse.move(centreX, centreY);
  await page.mouse.wheel(0, -200);
  await expect(readout).not.toHaveText('—', { timeout: 10_000 });
  const reopened = await settledCamera(readout);

  expect(agreement(reopened.rotation, left.rotation)).toBeGreaterThan(0.999);
  expect(reopened.zoom).not.toBe(left.zoom);
});

/**
 * The camera a readout prints once it has stopped moving. The trackball applies
 * a drag, and a wheel its zoom, over the frames that follow it, and a frame of
 * the software renderer can outlast the viewer's settle delay, so the first
 * report after a gesture can be part of it.
 * @param readout - The element printing the camera.
 * @returns The camera, once the readout has held it for a second and a half.
 */
async function settledCamera(readout: Locator): Promise<Molecule3DCamera> {
  let previous = '';
  let since = 0;
  await expect
    .poll(
      async () => {
        const text = (await readout.textContent()) ?? '';
        if (text !== previous || text === '—') {
          previous = text;
          since = Date.now();
        }
        return Date.now() - since >= 1500;
      },
      { intervals: [250], timeout: 15_000 },
    )
    .toBe(true);
  return cameraOf(previous);
}

/**
 * The camera a readout prints.
 * @param text - What the readout shows.
 * @returns The camera.
 */
function cameraOf(text: string): Molecule3DCamera {
  const camera = parseMolecule3DCamera(text);
  if (camera === null) throw new Error(`not a camera: ${text}`);
  return camera;
}

/**
 * How closely two unit quaternions turn the model the same way: 1 when they
 * agree, whatever their sign, since q and -q are the same rotation.
 * @param first - One rotation.
 * @param second - The other.
 * @returns The absolute value of their dot product.
 */
function agreement(
  first: Molecule3DCamera['rotation'],
  second: Molecule3DCamera['rotation'],
): number {
  let dot = 0;
  for (let index = 0; index < 4; index++) {
    dot += (first[index] ?? 0) * (second[index] ?? 0);
  }
  return Math.abs(dot);
}
