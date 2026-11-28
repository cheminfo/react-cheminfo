// @vitest-environment jsdom
import { expect, test } from 'vitest';

import { pressedOutside } from '../usePressOutside.ts';

test('a press is outside an element unless it lands on it or inside it, however deep', () => {
  document.body.innerHTML =
    '<dialog open><label><input /></label></dialog><button>Run</button>';
  const card = document.querySelector('dialog');
  const field = document.querySelector('input');
  const button = document.querySelector('button');

  expect([
    pressedOutside(card, field),
    pressedOutside(card, card),
    pressedOutside(card, button),
    pressedOutside(card, globalThis),
    pressedOutside(null, field),
  ]).toStrictEqual([false, false, true, true, true]);
});
