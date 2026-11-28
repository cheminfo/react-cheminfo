// @vitest-environment jsdom
/**
 * Whose key it is, asked of one module by every listener: a page's
 * shortcuts (`isTypingTarget`), a row's activation and a list's navigation
 * (`ownsKey`, `isInteractiveTarget`, `ownsNavigationKeys`) and the fields a
 * paste or a shortcut leaves alone (`isEditingField`, `isTextEntryTarget`).
 */

import { afterEach, expect, test } from 'vitest';

import {
  isEditingField,
  isInteractiveTarget,
  isTextEntryTarget,
  isTypingTarget,
  ownsKey,
  ownsNavigationKeys,
} from '../keyTargets.ts';

afterEach(() => {
  document.body.replaceChildren();
});

/**
 * The element a key is aimed at, in some markup put in the document.
 * @param markup - The markup.
 * @param selector - The element the key is aimed at.
 * @returns It.
 */
function aimedAt(markup: string, selector: string): HTMLElement {
  document.body.innerHTML = markup;
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`no ${selector}`);
  return element;
}

test('a field is the same field for every listener: a canvas holding the focus is one, a checkbox is not', () => {
  const cases = {
    text: aimedAt('<input type="text" />', 'input'),
    canvas: aimedAt('<canvas tabindex="0"></canvas>', 'canvas'),
    textbox: aimedAt('<div role="textbox" tabindex="0"></div>', 'div'),
    checkbox: aimedAt('<input type="checkbox" />', 'input'),
    radio: aimedAt('<input type="radio" />', 'input'),
    readOnly: aimedAt('<input type="text" readonly />', 'input'),
    readOnlyArea: aimedAt('<textarea readonly></textarea>', 'textarea'),
    button: aimedAt('<button>Run</button>', 'button'),
  };
  const answers: Record<string, [boolean, boolean]> = {};
  for (const [name, target] of Object.entries(cases)) {
    answers[name] = [isEditingField(target), isTextEntryTarget(target)];
  }

  expect(answers).toStrictEqual({
    text: [true, true],
    canvas: [true, true],
    textbox: [true, true],
    checkbox: [false, false],
    radio: [false, false],
    readOnly: [false, false],
    readOnlyArea: [false, false],
    button: [false, false],
  });
});

test('a read-only field leaves Delete and the letters to the page, and keeps its caret’s keys', () => {
  const field = aimedAt(
    '<input type="text" readonly value="0.2688" />',
    'input',
  );

  expect(
    ['Delete', 'f', ' ', 'ArrowLeft', 'Home', 'End'].map((key) =>
      ownsKey(field, key),
    ),
  ).toStrictEqual([false, false, false, true, true, true]);
  expect(isTypingTarget(field, 'Delete')).toBe(false);
  expect(isTypingTarget(field, 'End')).toBe(true);
});

test('a radio button keeps Space until it is chosen, and the arrows that move its group', () => {
  const free = aimedAt('<input type="radio" name="speed" />', 'input');

  expect(ownsKey(free, ' ')).toBe(true);
  expect(ownsKey(free, 'ArrowDown')).toBe(true);
  expect(ownsKey(free, 'Delete')).toBe(false);

  const chosen = aimedAt(
    '<input type="radio" name="speed" checked />',
    'input',
  );

  expect(ownsKey(chosen, ' ')).toBe(false);
  expect(ownsNavigationKeys(chosen)).toBe(true);
});

test('Space and Enter on a link, a checkbox and the words of a button get one answer from every predicate', () => {
  const link = aimedAt('<a href="/about">About</a>', 'a');
  const checkbox = aimedAt('<input type="checkbox" />', 'input');
  const inButton = aimedAt('<button><span>Run</span></button>', 'span');
  const answers = [link, checkbox, inButton].map((target) =>
    [' ', 'Enter'].map((key) => [
      isInteractiveTarget(target, key),
      ownsKey(target, key),
      isTypingTarget(target, key),
    ]),
  );

  expect(answers).toStrictEqual([
    [
      [false, false, false],
      [true, true, true],
    ],
    [
      [true, true, true],
      [true, true, true],
    ],
    [
      [true, true, true],
      [true, true, true],
    ],
  ]);
});

test('a slider keeps the arrows, and leaves Space to the page', () => {
  const slider = aimedAt(
    '<div role="slider" tabindex="0" aria-valuenow="3"></div>',
    'div',
  );

  expect(isTypingTarget(slider, 'ArrowRight')).toBe(true);
  expect(isTypingTarget(slider, 'PageUp')).toBe(true);
  expect(isTypingTarget(slider, ' ')).toBe(false);
});

test('the element listening is no control nested in itself', () => {
  const row = aimedAt(
    '<div role="button" tabindex="0"><span>Row</span><button>Edit</button></div>',
    '[role="button"]',
  );
  const words = row.querySelector('span');
  const nested = row.querySelector('button');

  expect(ownsKey(row, 'Enter', row)).toBe(false);
  expect(ownsKey(words, 'Enter', row)).toBe(false);
  expect(ownsKey(nested, 'Enter', row)).toBe(true);
  // Asked with no listener, the row is a control of its own.
  expect(ownsKey(words, 'Enter')).toBe(true);
});

test('every key in a dialog is the dialog’s, for the page’s shortcuts only', () => {
  const inDialog = aimedAt(
    '<div role="dialog"><svg><circle /></svg></div>',
    'circle',
  );

  expect(isTypingTarget(inDialog, 'f')).toBe(true);
  expect(ownsKey(inDialog, 'f')).toBe(false);
});
