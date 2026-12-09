// @vitest-environment jsdom
/**
 * The box of the captions selected: a background and a border offered on
 * every caption, the rest once every caption has them, every change handed
 * to the site as a patch worked out from each caption.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { DrawText, TextPatch } from '../../core/captions.ts';
import type { Patching } from '../../core/shared.ts';
import { patchOf } from '../../core/shared.ts';
import { STYLE as DRAWING } from '../../render/__tests__/drawingStyle.ts';
import { captionPrimitive } from '../../render/captions.ts';
import { CaptionBoxFields } from '../CaptionBoxFields.tsx';
import { CaptionText } from '../CaptionText.tsx';

const STYLE = { lineWidth: 0.6, captionSize: 10 };

const PLAIN: DrawText = { type: 'text', id: 't1', x: 0, y: 0, text: 'NaOH' };

const BOXED: DrawText = {
  type: 'text',
  id: 't2',
  x: 0,
  y: 20,
  text: 'reflux',
  size: 12,
  box: { fill: '#f0e44280', border: '#0072b2' },
};

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
  vi.unstubAllGlobals();
});

const NUMBERS = 'input:not([type="checkbox"])';

function numberLabels(): Array<string | null> {
  const labels: Array<string | null> = [];
  for (const input of host.querySelectorAll(NUMBERS)) {
    labels.push(input.getAttribute('aria-label'));
  }
  return labels;
}

function numberValues(): string[] {
  const values: string[] = [];
  for (const input of host.querySelectorAll<HTMLInputElement>(NUMBERS)) {
    values.push(input.value);
  }
  return values;
}

function button(label: string): HTMLButtonElement {
  const found = host.querySelector<HTMLButtonElement>(
    `button[aria-label="${CSS.escape(label)}"]`,
  );
  if (!found) throw new Error(`No button "${label}"`);
  return found;
}

function type(label: string, text: string): void {
  const input = host.querySelector<HTMLInputElement>(
    `input[aria-label="${CSS.escape(label)}"]`,
  );
  if (!input) throw new Error(`No box "${label}"`);
  act(() => {
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set?.bind(input);
    setValue?.(text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function render(
  texts: readonly DrawText[],
  patches: Array<Patching<TextPatch, DrawText>>,
): void {
  act(() => {
    root.render(
      <CaptionBoxFields
        texts={texts}
        style={STYLE}
        onChange={(patch) => {
          patches.push(patch);
        }}
      />,
    );
  });
}

test('a caption without a box offers a background and a border, and a swatch gives it one', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];
  render([PLAIN], patches);

  expect(numberLabels()).toStrictEqual([]);
  expect(button('No background').classList.contains('bp6-active')).toBe(true);
  expect(button('No border').classList.contains('bp6-active')).toBe(true);

  act(() => {
    button('Background in yellow').click();
  });
  act(() => {
    button('Border in blue').click();
  });

  expect(patchOf(patches[0] ?? {}, PLAIN)).toStrictEqual({
    box: { fill: '#f0e442' },
  });
  expect(patchOf(patches[1] ?? {}, PLAIN)).toStrictEqual({
    box: { border: '#0072b2' },
  });
});

test('boxed captions offer the border, corners and padding, and differ on what they differ on', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];
  const second: DrawText = {
    ...BOXED,
    id: 't3',
    size: 10,
    box: { fill: '#f0e442', border: '#0072b2', borderWidth: 1 },
  };
  render([BOXED, second], patches);

  expect(numberLabels()).toStrictEqual([
    'Opacity of the background, in percent',
    'Opacity of the border, in percent',
    'Width of the border, in points',
    "Radius of the box's corners, in points",
    'Side padding, in points',
    'Top/bottom padding, in points',
  ]);
  // The background's opacity, the border width and the padding, which follows
  // the size, differ; the border's opacity and the corners agree.
  expect(numberValues()).toStrictEqual(['', '100', '', '0', '', '']);

  act(() => {
    button('No background').click();
  });

  expect(patchOf(patches[0] ?? {}, BOXED)).toStrictEqual({
    box: { border: '#0072b2' },
  });

  // A palette colour keeps the opacity each caption's background had.
  act(() => {
    button('Background in orange').click();
  });

  expect(patchOf(patches[1] ?? {}, BOXED)).toStrictEqual({
    box: { fill: '#e69f0080', border: '#0072b2' },
  });
  expect(patchOf(patches[1] ?? {}, second)).toStrictEqual({
    box: { fill: '#e69f00', border: '#0072b2', borderWidth: 1 },
  });
});

test('the border takes an opacity of its own, which a palette colour keeps', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];
  render([BOXED], patches);
  type('Opacity of the border, in percent', '40');

  expect(patchOf(patches[0] ?? {}, BOXED)).toStrictEqual({
    box: { fill: '#f0e44280', border: '#0072b266' },
  });

  const faint: DrawText = {
    ...BOXED,
    box: { border: '#0072b266' },
  };
  render([faint], patches);
  act(() => {
    button('Border in vermilion').click();
  });

  expect(patchOf(patches[1] ?? {}, faint)).toStrictEqual({
    box: { border: '#d55e0066' },
  });
});

test('the padding is set on the sides, or on each side once the switch is on', () => {
  const patches: Array<Patching<TextPatch, DrawText>> = [];
  render([BOXED], patches);

  // 0.3 and 0.15 of the caption's 12 pt.
  expect(numberValues().slice(-2)).toStrictEqual(['3.6', '1.8']);

  const toggle = host.querySelector<HTMLInputElement>('input[type="checkbox"]');
  act(() => {
    toggle?.click();
  });

  expect(numberLabels().slice(-4)).toStrictEqual([
    'Top padding, in points',
    'Right padding, in points',
    'Bottom padding, in points',
    'Left padding, in points',
  ]);
});

test('a boxed caption is drawn over its box on the canvas', () => {
  const caption = captionPrimitive(BOXED, DRAWING);
  act(() => {
    root.render(
      <svg>
        <CaptionText caption={caption} ink="#000000" />
      </svg>,
    );
  });
  const rect = host.querySelector('rect');

  expect(rect?.nextElementSibling?.tagName).toBe('text');
  expect(rect?.getAttribute('fill')).toBe('#f0e442');
  expect(rect?.getAttribute('fill-opacity')).toBe('0.5');
  expect(rect?.getAttribute('stroke')).toBe('#0072b2');
  expect(rect?.getAttribute('stroke-width')).toBe('0.6');
});
