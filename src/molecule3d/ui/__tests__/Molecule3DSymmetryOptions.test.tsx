// @vitest-environment jsdom
/**
 * What the symmetry section of the options panel hands back: the elements
 * switched on, one layer flipped by its chip, and the tolerance moved.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { Molecule3DSettings } from '../../core/settings.ts';
import { DEFAULT_MOLECULE_3D_SETTINGS } from '../../core/settings.ts';
import { Molecule3DOptions } from '../Molecule3DOptions.tsx';

const SHOWN: Molecule3DSettings = {
  ...DEFAULT_MOLECULE_3D_SETTINGS,
  showSymmetry: true,
};

let host: HTMLDivElement;
let root: Root;
let changes: Molecule3DSettings[];

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  changes = [];
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
  vi.unstubAllGlobals();
});

test('the section is offered only to a scene that draws the elements', () => {
  render(SHOWN, false);

  expect(symmetrySection()).toBeNull();

  render(SHOWN);

  expect(symmetrySection()).not.toBeNull();
});

test('hidden elements are shown from the panel, their chips greyed until then', () => {
  render(DEFAULT_MOLECULE_3D_SETTINGS);

  expect(buttonNamed('Labels').disabled).toBe(true);
  expect(
    host.querySelector('[data-testid="molecule3d-symmetry-off"]')?.textContent,
  ).toBe('The symmetry elements are hidden.Show them');

  click(buttonNamed('Show them'));

  expect(changes).toStrictEqual([SHOWN]);
});

test('each chip flips its own layer', () => {
  render(SHOWN);

  expect(buttonNamed('Mirrors').getAttribute('aria-pressed')).toBe('true');
  expect(buttonNamed('Improper axes').getAttribute('aria-pressed')).toBe(
    'false',
  );

  click(buttonNamed('Axes'));
  click(buttonNamed('Improper axes'));
  click(buttonNamed('Labels'));

  expect(changes).toStrictEqual([
    { ...SHOWN, symmetryAxes: false },
    { ...SHOWN, symmetryImproper: true },
    { ...SHOWN, symmetryLabels: false },
  ]);
});

test('the tolerance moves by a hundredth of an ångström', () => {
  render(SHOWN);
  const handle = toleranceHandle();
  act(() => {
    handle.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
  });

  expect(changes).toStrictEqual([{ ...SHOWN, symmetryTolerance: 0.11 }]);
  expect(
    host.querySelector('[data-testid="molecule3d-symmetry-tolerance-value"]')
      ?.textContent,
  ).toBe('0.10');
});

function render(settings: Molecule3DSettings, symmetry = true): void {
  act(() => {
    root.render(
      <Molecule3DOptions
        settings={settings}
        defaults={DEFAULT_MOLECULE_3D_SETTINGS}
        format="mol"
        polarSurfaceArea={null}
        symmetry={symmetry}
        onChange={(next) => {
          changes.push(next);
        }}
      />,
    );
  });
}

function symmetrySection(): Element | null {
  return host.querySelector('[data-testid="molecule3d-symmetry-options"]');
}

function toleranceHandle(): Element {
  const handle = symmetrySection()?.querySelector('.bp6-slider-handle');
  if (handle === null || handle === undefined) {
    throw new Error('no tolerance slider');
  }
  return handle;
}

function buttonNamed(name: string): HTMLButtonElement {
  for (const button of host.querySelectorAll('button')) {
    if (button.textContent === name) return button;
  }
  throw new Error(`no button named ${name}`);
}

function click(element: HTMLElement): void {
  act(() => {
    element.click();
  });
}
