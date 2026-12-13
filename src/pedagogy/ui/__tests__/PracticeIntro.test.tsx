// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import { PracticePage } from '../PracticePage.tsx';

let entries: Map<string, string>;

beforeEach(() => {
  entries = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },
    removeItem: (key: string) => {
      entries.delete(key);
    },
  });
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  globalThis.history.replaceState(null, '', '/');
});

function render(): void {
  act(() => {
    root.render(
      <PracticePage title="Predict" lead="Tap the spectrum." exercises="x" />,
    );
  });
}

function closeNote(): void {
  const close = document.querySelector<HTMLButtonElement>(
    'button[aria-label="Close; the ? beside the title shows it again"]',
  );
  act(() => {
    close?.click();
  });
}

function helpGlyph(): HTMLElement {
  const glyph = document.querySelector<HTMLElement>('.help-icon');
  if (glyph === null) throw new Error('no help glyph');
  return glyph;
}

test('a first visit is told how the page works, until it closes the note', () => {
  render();

  expect(document.body.textContent).toContain('Tap the spectrum.');

  closeNote();

  expect(document.querySelector('.practice-intro')).toBeNull();
  expect(entries.get('practice-intro:Predict:v1')).toBe('true');
});

test('a click on the help glyph brings a closed note back, until it is closed again', () => {
  render();
  closeNote();

  act(() => {
    helpGlyph().click();
  });

  expect(document.querySelector('.practice-intro')?.textContent).toBe(
    'Tap the spectrum.',
  );
  expect(entries.get('practice-intro:Predict:v1')).toBe('false');

  closeNote();

  expect(document.querySelector('.practice-intro')).toBeNull();
  expect(entries.get('practice-intro:Predict:v1')).toBe('true');
});

test('Enter on the help glyph brings the note back too', () => {
  entries.set('practice-intro:Predict:v1', 'true');
  render();

  act(() => {
    helpGlyph().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
  });

  expect(document.querySelector('.practice-intro')).not.toBeNull();
});

test('a note closed once stays closed on the next visit', () => {
  entries.set('practice-intro:Predict:v1', 'true');
  render();

  expect(document.querySelector('.practice-intro')).toBeNull();
});

test('a framed page leaves the note to the course around it, even on a click', () => {
  globalThis.history.replaceState(null, '', '/?embed=1');
  render();

  expect(document.querySelector('.practice-intro')).toBeNull();

  act(() => {
    helpGlyph().click();
  });

  expect(document.querySelector('.practice-intro')).toBeNull();
});
