// @vitest-environment jsdom
/**
 * The border of the captions' box, on its own tab: its opacity on a slider,
 * one undo step a drag, and the tab a caption with only a border opens on.
 */

import { act } from 'react';
import { expect, test } from 'vitest';

import type { DrawText, TextPatch } from '../../core/captions.ts';
import type { Patching } from '../../core/shared.ts';
import { patchOf } from '../../core/shared.ts';

import { BOXED, mountFieldsHarness } from './captionBoxHarness.tsx';

const fields = mountFieldsHarness();

test('the border takes an opacity of its own on a slider, one undo step a drag', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];
  const continued: boolean[] = [];
  fields.render([BOXED], patches, continued);

  expect(fields.opacities()).toStrictEqual(['50 %']);

  fields.open('Border');

  expect(fields.opacities()).toStrictEqual(['100 %']);

  fields.press('Opacity of the border', 'ArrowLeft');
  fields.press('Opacity of the border', 'ArrowLeft');
  fields.press('Opacity of the border', 'ArrowLeft', 'keyup');
  fields.press('Opacity of the border', 'ArrowLeft');

  expect(patchOf(patches[0] ?? {}, BOXED)).toStrictEqual({
    box: { fill: '#f0e44280', border: '#0072b2f2' },
  });
  // A key held is one change going on; released, the next one starts anew.
  expect(continued).toStrictEqual([false, true, false]);
});

test('a caption with only a border opens on it, and a palette colour keeps its opacity', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];

  const faint: DrawText = {
    ...BOXED,
    box: { border: '#0072b266' },
  };
  fields.render([faint], patches);

  expect(fields.tab('Border').getAttribute('aria-selected')).toBe('true');

  act(() => {
    fields.button('Border in vermilion').click();
  });

  expect(patchOf(patches[0] ?? {}, faint)).toStrictEqual({
    box: { border: '#d55e0066' },
  });
});
