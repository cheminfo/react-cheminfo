// @vitest-environment jsdom
/**
 * The fields of the values a shape of the catalogue is made of: what is drawn,
 * in whole numbers and percent, and the patch a value typed sends.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { typeInto } from '../../../__tests__/dom.ts';
import type {
  DrawGraphic,
  DrawShapeGraphic,
  GraphicPatch,
} from '../../core/graphics.ts';
import type { Patching } from '../../core/shared.ts';
import { patchOf } from '../../core/shared.ts';
import { ShapeParamFields } from '../ShapeParamFields.tsx';

const STAR: DrawShapeGraphic = {
  type: 'graphic',
  id: 's1',
  kind: 'shape',
  shape: 'star',
  x: 0,
  y: 0,
  width: 20,
  height: 20,
};

const SIX_POINTS: DrawShapeGraphic = {
  ...STAR,
  id: 's2',
  params: { points: 6 },
};

// A head stored longer than its box lets it be, so it is drawn held.
const ARROW: DrawShapeGraphic = {
  type: 'graphic',
  id: 'a1',
  kind: 'shape',
  shape: 'block-arrow',
  x: 0,
  y: 0,
  width: 100,
  height: 60,
  params: { head: 3 },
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

function render(
  graphics: readonly DrawGraphic[],
): Array<Patching<GraphicPatch, DrawGraphic>> {
  const patches: Array<Patching<GraphicPatch, DrawGraphic>> = [];
  act(() => {
    root.render(
      <ShapeParamFields
        graphics={graphics}
        onChange={(patch) => {
          patches.push(patch);
        }}
      />,
    );
  });
  return patches;
}

// Each field: its name, the unit beside its label, its value, its placeholder.
function fields(): Array<[string, string, string, string]> {
  const result: Array<[string, string, string, string]> = [];
  for (const group of host.querySelectorAll('.bp6-form-group')) {
    const input = group.querySelector('input');
    const unit = group.querySelector('label .bp6-text-muted');
    result.push([
      input?.getAttribute('aria-label') ?? '',
      unit?.textContent ?? '',
      input?.value ?? '',
      input?.placeholder ?? '',
    ]);
  }
  return result;
}

function field(label: string): HTMLInputElement {
  const found = host.querySelector<HTMLInputElement>(
    `input[aria-label="${CSS.escape(label)}"]`,
  );
  if (!found) throw new Error(`No field ${label}`);
  return found;
}

test('a star shows its points, and the inner radius they give it, in percent', () => {
  render([STAR]);

  expect(fields()).toStrictEqual([
    ['Points', '', '5', ''],
    ['Inner radius', '%', '38', ''],
  ]);
});

test('stars that differ say Mixed, and a count typed goes to each of them', () => {
  const patches = render([STAR, SIX_POINTS]);

  expect(fields()).toStrictEqual([
    ['Points', '', '', 'Mixed'],
    ['Inner radius', '%', '', 'Mixed'],
  ]);

  typeInto(field('Points'), '6');

  expect(patches).toHaveLength(1);
  expect(patchOf(patches[0] ?? {}, STAR)).toStrictEqual({
    params: { points: 6 },
  });
  expect(patchOf(patches[0] ?? {}, SIX_POINTS)).toStrictEqual({
    params: { points: 6 },
  });
});

test('a head held by its box shows as drawn, and a ratio is typed in percent', () => {
  const patches = render([ARROW]);

  expect(fields()).toStrictEqual([
    ['Shaft width', '%', '50', ''],
    ['Head length', '%', '167', ''],
  ]);

  typeInto(field('Shaft width'), '30');

  // The head is kept as stored: only the box holds it back.
  expect(patchOf(patches[0] ?? {}, ARROW)).toStrictEqual({
    params: { shaft: 0.3, head: 3 },
  });
});

test('nothing is offered unless every graphic is the same shape', () => {
  render([STAR, ARROW]);

  expect(host.innerHTML).toBe('');

  render([
    STAR,
    {
      type: 'graphic',
      id: 'r1',
      kind: 'rectangle',
      x: 0,
      y: 0,
      width: 20,
      height: 20,
    },
  ]);

  expect(host.innerHTML).toBe('');

  render([]);

  expect(host.innerHTML).toBe('');
});
