// @vitest-environment jsdom
/**
 * How large `captureFigure` lets a frame grow, by the renderer painting it: a
 * GPU takes a frame of print size in a moment, a renderer painting in software
 * takes minutes, so only a GPU's frame is enlarged.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { captureFigure } from '../captureFigure.ts';

import { standInPlugin } from './screenshotStandIn.ts';

const SWIFTSHADER =
  'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';
const APPLE_GPU =
  'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)';

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        putImageData: () => undefined,
      }) as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
    'data:image/jpeg;base64,',
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('a renderer painting in software never enlarges the frame, however the browser names it', async () => {
  const chromium = standInPlugin({
    maxRenderbufferSize: 16_384,
    renderer: { named: 'WebKit WebGL', unmasked: SWIFTSHADER },
  });
  const firefox = standInPlugin({
    maxRenderbufferSize: 16_384,
    renderer: { named: 'llvmpipe (LLVM 17.0.6, 256 bits)' },
  });

  await captureFigure(chromium.plugin, { width: 300, height: 200 }, 1920);
  await captureFigure(firefox.plugin, { width: 300, height: 200 }, 1920);
  await captureFigure(chromium.plugin, { width: 5120, height: 2602 }, 1920);

  expect(chromium.log).toContain('read 300x200 at 75,20 150x160');
  expect(firefox.log).toContain('read 300x200 at 75,20 150x160');
  // A part larger than the side asked for is still made smaller.
  expect(chromium.log).toContain('read 3840x1952 at 960,195 1920x1562');
});

test('a GPU, or a renderer the browser keeps to itself, still enlarges the frame', async () => {
  const gpu = standInPlugin({
    maxRenderbufferSize: 16_384,
    renderer: { named: 'WebKit WebGL', unmasked: APPLE_GPU },
  });
  const masked = standInPlugin({
    maxRenderbufferSize: 16_384,
    renderer: { named: 'WebKit WebGL' },
  });

  await captureFigure(gpu.plugin, { width: 300, height: 200 }, 1920);
  await captureFigure(masked.plugin, { width: 300, height: 200 }, 1920);

  expect(gpu.log).toContain('read 3600x2400 at 900,240 1800x1920');
  expect(masked.log).toContain('read 3600x2400 at 900,240 1800x1920');
});
