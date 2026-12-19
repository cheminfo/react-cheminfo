import { expect, test } from 'vitest';

import { FIGURE_LONGEST_SIDE, figureFrame } from '../figureFrame.ts';

test('a molecule larger than a figure is rendered in a smaller frame, keeping the viewer’s shape', () => {
  expect(
    figureFrame(
      { width: 5120, height: 2602 },
      { x: 0.3, y: 0.09, width: 0.4, height: 0.75 },
      FIGURE_LONGEST_SIDE,
    ),
  ).toStrictEqual({
    width: 4800,
    height: 2439,
    viewport: { x: 1440, y: 219, width: 1920, height: 1829 },
  });
});

test('a molecule smaller than a figure is rendered in a larger frame, keeping the viewer’s shape', () => {
  expect(
    figureFrame(
      { width: 1218, height: 1218 },
      { x: 0.1, y: 0.1, width: 0.8, height: 0.8 },
      FIGURE_LONGEST_SIDE,
    ),
  ).toStrictEqual({
    width: 2400,
    height: 2400,
    viewport: { x: 240, y: 240, width: 1920, height: 1920 },
  });
});

test('a crop with no area keeps the whole frame, held to the longest side', () => {
  expect(
    figureFrame(
      { width: 4000, height: 2000 },
      { x: 0, y: 0, width: 0, height: 0 },
      FIGURE_LONGEST_SIDE,
    ),
  ).toStrictEqual({
    width: 1920,
    height: 960,
    viewport: { x: 0, y: 0, width: 1920, height: 960 },
  });
});

test('a crop running past the frame stops at its edge', () => {
  expect(
    figureFrame(
      { width: 1000, height: 1000 },
      { x: 0.9, y: 0.95, width: 0.3, height: 0.3 },
      FIGURE_LONGEST_SIDE,
    ),
  ).toStrictEqual({
    width: 4096,
    height: 4096,
    viewport: { x: 3686, y: 3891, width: 410, height: 205 },
  });
});

test('enlarging stops where the whole frame reaches the limit', () => {
  expect(
    figureFrame(
      { width: 2000, height: 1000 },
      { x: 0.45, y: 0.4, width: 0.1, height: 0.2 },
      FIGURE_LONGEST_SIDE,
    ),
  ).toStrictEqual({
    width: 4096,
    height: 2048,
    viewport: { x: 1843, y: 819, width: 410, height: 410 },
  });
});

test('a frame asked larger than the limit is never enlarged, however small the molecule in it', () => {
  expect(
    figureFrame(
      { width: 5000, height: 2500 },
      { x: 0.45, y: 0.4, width: 0.1, height: 0.2 },
      FIGURE_LONGEST_SIDE,
    ),
  ).toStrictEqual({
    width: 5000,
    height: 2500,
    viewport: { x: 2250, y: 1000, width: 500, height: 500 },
  });
});

test('a limit below the frame asked leaves the shrinking to the molecule', () => {
  expect(
    figureFrame(
      { width: 5120, height: 2602 },
      { x: 0.3, y: 0.09, width: 0.4, height: 0.75 },
      FIGURE_LONGEST_SIDE,
      1000,
    ),
  ).toStrictEqual({
    width: 4800,
    height: 2439,
    viewport: { x: 1440, y: 219, width: 1920, height: 1829 },
  });
});

test('a limit below the frame asked stops it from growing, without making it smaller', () => {
  expect(
    figureFrame(
      { width: 3000, height: 1500 },
      { x: 0.25, y: 0.1, width: 0.5, height: 0.8 },
      FIGURE_LONGEST_SIDE,
      2048,
    ),
  ).toStrictEqual({
    width: 3000,
    height: 1500,
    viewport: { x: 750, y: 150, width: 1500, height: 1200 },
  });
});

test('a frame of no pixels is left a single pixel, never scaled', () => {
  expect(
    figureFrame(
      { width: 0, height: 0 },
      { x: 0, y: 0, width: 0, height: 0 },
      FIGURE_LONGEST_SIDE,
    ),
  ).toStrictEqual({
    width: 1,
    height: 1,
    viewport: { x: 0, y: 0, width: 1, height: 1 },
  });
});
