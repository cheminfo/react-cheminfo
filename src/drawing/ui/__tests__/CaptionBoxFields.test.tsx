// @vitest-environment jsdom
/**
 * The box of the captions selected, on two tabs: the fill and the border,
 * offered on every caption, the rest once every caption has a box, every
 * change handed to the site as a patch worked out from each caption.
 */

import { act } from 'react';
import { expect, test } from 'vitest';

import type { DrawText, TextPatch } from '../../core/captions.ts';
import type { Patching } from '../../core/shared.ts';
import { patchOf } from '../../core/shared.ts';

import { BOXED, PLAIN, mountFieldsHarness } from './captionBoxHarness.tsx';

const fields = mountFieldsHarness();

test('a caption without a box opens on the fill, its fields greyed, and a swatch on either tab gives it one', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];
  fields.render([PLAIN], patches);

  expect(fields.tab('Fill').getAttribute('aria-selected')).toBe('true');
  expect(fields.numberLabels()).toStrictEqual([
    'Side padding, in points',
    'Top/bottom padding, in points',
  ]);
  expect(fields.numbersDisabled()).toStrictEqual([true, true]);
  expect(fields.button('No fill').classList.contains('bp6-active')).toBe(true);

  act(() => {
    fields.button('Fill in yellow').click();
  });
  fields.open('Border');

  expect(fields.numbersDisabled()).toStrictEqual([true, true]);
  expect(fields.button('No border').classList.contains('bp6-active')).toBe(
    true,
  );

  act(() => {
    fields.button('Border in blue').click();
  });

  expect(patchOf(patches[0] ?? {}, PLAIN)).toStrictEqual({
    box: { fill: '#f0e442' },
  });
  expect(patchOf(patches[1] ?? {}, PLAIN)).toStrictEqual({
    box: { border: '#0072b2' },
  });
});

test('boxed captions offer the padding with the fill, the line and corners with the border', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];
  const second: DrawText = {
    ...BOXED,
    id: 't3',
    size: 10,
    box: { fill: '#f0e442', border: '#0072b2', borderWidth: 1 },
  };
  fields.render([BOXED, second], patches);

  expect(fields.numberLabels()).toStrictEqual([
    'Side padding, in points',
    'Top/bottom padding, in points',
  ]);
  // The fill's opacity and the padding, which follows the size, differ.
  expect(fields.opacities()).toStrictEqual(['Mixed']);
  expect(fields.numberValues()).toStrictEqual(['', '']);

  act(() => {
    fields.button('No fill').click();
  });

  expect(patchOf(patches[0] ?? {}, BOXED)).toStrictEqual({
    box: { border: '#0072b2' },
  });

  // A palette colour keeps the opacity each caption's fill had.
  act(() => {
    fields.button('Fill in orange').click();
  });

  expect(patchOf(patches[1] ?? {}, BOXED)).toStrictEqual({
    box: { fill: '#e69f0080', border: '#0072b2' },
  });
  expect(patchOf(patches[1] ?? {}, second)).toStrictEqual({
    box: { fill: '#e69f00', border: '#0072b2', borderWidth: 1 },
  });

  fields.open('Border');

  expect(fields.numberLabels()).toStrictEqual([
    'Width of the border, in points',
    "Radius of the box's corners, in points",
  ]);
  // The border width differs; the border's opacity and the corners agree.
  expect(fields.opacities()).toStrictEqual(['100 %']);
  expect(fields.numberValues()).toStrictEqual(['', '0']);
});

test('the padding is set in pairs, or on each side once the chain is broken', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];
  fields.render([BOXED], patches);

  // 0.3 and 0.15 of the caption's 12 pt.
  expect(fields.numberValues().slice(-2)).toStrictEqual(['3.6', '1.8']);

  const perSide = fields.button('Padding of each side apart');
  act(() => {
    perSide.click();
  });

  expect(perSide.getAttribute('aria-pressed')).toBe('true');

  expect(fields.numberLabels().slice(-4)).toStrictEqual([
    'Left padding, in points',
    'Top padding, in points',
    'Right padding, in points',
    'Bottom padding, in points',
  ]);
});
