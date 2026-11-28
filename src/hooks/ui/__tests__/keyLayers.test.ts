// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';

import type { KeyLayer } from '../keyLayers.ts';
import { addKeyLayer } from '../keyLayers.ts';

const removals: Array<() => void> = [];

afterEach(() => {
  for (const remove of removals.splice(0)) remove();
  document.body.innerHTML = '';
});

/**
 * A layer that records the keys it is offered, and takes some.
 * @param name - What it records itself as.
 * @param order - Its order.
 * @param takes - The keys it takes.
 * @param heard - Where it records.
 * @param overFocus - It reads keys the focus owns.
 * @returns The layer.
 */
function layer(
  name: string,
  order: number,
  takes: readonly string[],
  heard: string[],
  overFocus = false,
): KeyLayer {
  return {
    order,
    overFocus,
    onKey: (event) => {
      heard.push(`${name} ${event.key}`);
      return takes.includes(event.key);
    },
  };
}

/**
 * An element added to the document.
 * @param markup - Its markup.
 * @param selector - How it is found.
 * @returns It.
 */
function placed(markup: string, selector: string): HTMLElement {
  document.body.insertAdjacentHTML('beforeend', markup);
  const element = document.body.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`no ${selector}`);
  return element;
}

/**
 * Press a key on an element, as the browser hands it to the window.
 * @param target - Where the key is pressed.
 * @param key - The key.
 * @returns Whether its default was prevented.
 */
function press(target: EventTarget, key: string): boolean {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

test('a key goes to the layers in their order until one takes it, its default then prevented', () => {
  const heard: string[] = [];
  removals.push(
    addKeyLayer(layer('page', 1, ['z'], heard)),
    addKeyLayer(layer('stage', 0, ['['], heard)),
    addKeyLayer(layer('palette', 2, ['k'], heard, true)),
  );

  const prevented = [
    press(document.body, '['),
    press(document.body, 'z'),
    press(document.body, 'q'),
  ];

  expect([prevented, heard]).toStrictEqual([
    [true, true, false],
    ['stage [', 'stage z', 'page z', 'stage q', 'page q', 'palette q'],
  ]);
});

test('a key typed in a text field reaches only a layer reading over the focus, and a key already handled none', () => {
  const heard: string[] = [];
  removals.push(
    addKeyLayer(layer('stage', 0, [], heard)),
    addKeyLayer(layer('palette', 2, ['Escape'], heard, true)),
  );
  const field = placed('<input type="search" />', 'input');
  const button = placed('<button>Go</button>', 'button');
  button.addEventListener('keydown', (event) => event.preventDefault());

  const prevented = [press(field, 'Escape'), press(field, 'a')];
  press(button, 'w');

  expect([prevented, heard]).toStrictEqual([
    [true, false],
    ['palette Escape', 'palette a'],
  ]);
});

test('once its last layer is taken away, the page reads no key', () => {
  const heard: string[] = [];
  const remove = addKeyLayer(layer('stage', 0, ['['], heard));
  remove();

  expect([press(document.body, '['), heard]).toStrictEqual([false, []]);
});
