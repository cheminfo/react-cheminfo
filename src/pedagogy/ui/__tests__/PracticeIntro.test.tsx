// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import { PracticeIntro } from '../PracticeIntro.tsx';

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
    root.render(<PracticeIntro page="Predict" text="Tap the spectrum." />);
  });
}

test('a first visit is told how the page works, until it closes the note', () => {
  render();

  expect(document.body.textContent).toContain('Tap the spectrum.');

  const close = document.querySelector<HTMLButtonElement>(
    'button[aria-label="Close; the ? beside the title shows it again"]',
  );
  act(() => {
    close?.click();
  });

  expect(document.querySelector('.practice-intro')).toBeNull();
  expect(entries.get('practice-intro:Predict:v1')).toBe('true');
});

test('a note closed once stays closed on the next visit', () => {
  entries.set('practice-intro:Predict:v1', 'true');
  render();

  expect(document.querySelector('.practice-intro')).toBeNull();
});

test('a framed page leaves the note to the course around it', () => {
  globalThis.history.replaceState(null, '', '/?embed=1');
  render();

  expect(document.querySelector('.practice-intro')).toBeNull();
});
