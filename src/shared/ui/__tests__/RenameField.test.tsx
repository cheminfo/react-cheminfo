// @vitest-environment jsdom
/**
 * A name renamed in place opens with the old name selected, so what is typed
 * replaces it, and tells once how the renaming ended.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { RenameField } from '../RenameField.tsx';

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
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

/**
 * The field, opened on a name; every end of the renaming recorded.
 * @param name - The old name.
 * @returns The input and the ends heard.
 */
function open(name: string) {
  const ends: Array<string | null> = [];
  act(() => {
    root.render(
      <RenameField
        name={name}
        label="Name of the category"
        onDone={(typed) => ends.push(typed)}
      />,
    );
  });
  const input = host.querySelector('input');
  if (input === null) throw new Error('no field');
  return { input, ends };
}

function press(input: HTMLInputElement, key: string) {
  act(() => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  });
}

test('the field opens focused on the old name, all of it selected', () => {
  const { input } = open('Category 1');

  expect({
    value: input.value,
    label: input.getAttribute('aria-label'),
    focused: document.activeElement === input,
    selection: [input.selectionStart, input.selectionEnd],
  }).toStrictEqual({
    value: 'Category 1',
    label: 'Name of the category',
    focused: true,
    selection: [0, 10],
  });
});

test('Enter keeps the text typed, and the blur that follows says nothing more', () => {
  const { input, ends } = open('Red');
  input.value = 'PP cells';
  press(input, 'Enter');
  act(() => {
    input.blur();
  });

  expect(ends).toStrictEqual(['PP cells']);
});

test('leaving the field keeps the text typed, untrimmed', () => {
  const { input, ends } = open('Red');
  input.value = ' ';
  act(() => {
    input.blur();
  });

  expect(ends).toStrictEqual([' ']);
});

test('Escape drops the text typed and goes no further than the field', () => {
  const heard: string[] = [];
  const listen = (event: KeyboardEvent) => heard.push(event.key);
  document.addEventListener('keydown', listen);
  const { input, ends } = open('Category 1');
  input.value = 'Small';
  press(input, 'Escape');
  act(() => {
    input.blur();
  });
  document.removeEventListener('keydown', listen);

  expect({ ends, heard }).toStrictEqual({ ends: [null], heard: [] });
});

test('a name is no prose: the keyboard neither spells, capitalises nor corrects it', () => {
  const { input } = open('Taxine B HCD53');

  expect(
    ['spellcheck', 'autocapitalize', 'autocorrect', 'autocomplete'].map(
      (name) => input.getAttribute(name),
    ),
  ).toStrictEqual(['false', 'off', 'off', 'off']);
});
