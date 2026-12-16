// @vitest-environment jsdom
/**
 * Fingers on a canvas, the way a tablet is held: one finger is the tools'
 * until a pen is used, two fingers pan and pinch, and a palm under the pen
 * does nothing. The tool listens on an element inside the canvas, as a
 * site's own handlers do.
 *
 * The canvas sits at (100, 50), 400 pixels wide and 200 tall, so its centre
 * is at (300, 150). Each test loads the module afresh, as a page would: a pen
 * once used changes what one finger does for the rest of the page.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { Camera } from '../../core/camera.ts';

let canvas: HTMLDivElement;
let tool: HTMLDivElement;
let camera: Camera;
let cameras: Camera[];
let heard: string[];
let stop: () => void;

beforeEach(async () => {
  vi.resetModules();
  const { followTouches } = await import('../touchNavigation.ts');
  // Capturing a pointer is not something jsdom does.
  const held = new Set<number>();
  Element.prototype.setPointerCapture = (id: number) => {
    held.add(id);
  };
  Element.prototype.hasPointerCapture = (id: number) => held.has(id);
  Element.prototype.releasePointerCapture = (id: number) => {
    held.delete(id);
  };
  canvas = document.createElement('div');
  tool = document.createElement('div');
  canvas.append(tool);
  document.body.append(canvas);
  canvas.getBoundingClientRect = () => new DOMRect(100, 50, 400, 200);
  heard = [];
  for (const type of [
    'pointerdown',
    'pointermove',
    'pointerup',
    'pointercancel',
  ]) {
    tool.addEventListener(type, hear);
  }
  camera = { x: 0, y: 0, zoom: 2 };
  cameras = [];
  stop = followTouches(canvas, () => ({
    camera,
    onCamera: (next) => {
      cameras.push(next);
      camera = next;
    },
  }));
});

afterEach(() => {
  stop();
  canvas.remove();
});

function hear(event: Event): void {
  heard.push(`${event.type} ${(event as PointerEvent).pointerId}`);
}

function send(
  type: string,
  pointerId: number,
  pointerType: 'touch' | 'pen',
  x: number,
  y: number,
): void {
  tool.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId,
      pointerType,
      clientX: x,
      clientY: y,
    }),
  );
}

test('one finger is left to the tools', () => {
  send('pointerdown', 1, 'touch', 200, 150);
  send('pointermove', 1, 'touch', 240, 150);
  send('pointerup', 1, 'touch', 240, 150);

  expect(heard).toStrictEqual([
    'pointerdown 1',
    'pointermove 1',
    'pointerup 1',
  ]);
  expect(cameras).toStrictEqual([]);
});

test('a second finger cancels the first one’s stroke and the two pinch', () => {
  send('pointerdown', 1, 'touch', 200, 150);
  send('pointermove', 1, 'touch', 210, 150);
  send('pointerdown', 2, 'touch', 300, 150);
  send('pointermove', 2, 'touch', 400, 150);
  send('pointerup', 2, 'touch', 400, 150);
  send('pointerup', 1, 'touch', 210, 150);

  expect(heard).toStrictEqual([
    'pointerdown 1',
    'pointermove 1',
    'pointercancel 1',
  ]);
  expect(cameras).toHaveLength(1);

  const [pinched] = cameras as [Camera];

  // Spread from 90 to 190 pixels. The drawing under their midpoint, 45 px
  // left of the centre, follows it to 5 px right of the centre.
  expect(pinched.zoom).toBeCloseTo((2 * 190) / 90, 12);
  expect(pinched.x + 5 / pinched.zoom).toBeCloseTo(-45 / 2, 12);
  expect(pinched.y).toBeCloseTo(0, 12);
});

test('once a pen has drawn, one finger pans', () => {
  send('pointerdown', 9, 'pen', 200, 100);
  send('pointermove', 9, 'pen', 220, 100);
  send('pointerup', 9, 'pen', 220, 100);
  send('pointerdown', 1, 'touch', 200, 150);
  send('pointermove', 1, 'touch', 220, 160);
  send('pointerup', 1, 'touch', 220, 160);

  expect(heard).toStrictEqual([
    'pointerdown 9',
    'pointermove 9',
    'pointerup 9',
  ]);
  expect(cameras).toStrictEqual([{ x: -10, y: -5, zoom: 2 }]);
});

test('a palm under the pen does nothing', () => {
  send('pointerdown', 9, 'pen', 200, 100);
  send('pointerdown', 3, 'touch', 260, 180);
  send('pointermove', 3, 'touch', 280, 190);
  send('pointermove', 9, 'pen', 220, 100);
  send('pointerup', 3, 'touch', 280, 190);
  send('pointerup', 9, 'pen', 220, 100);

  expect(heard).toStrictEqual([
    'pointerdown 9',
    'pointermove 9',
    'pointerup 9',
  ]);
  expect(cameras).toStrictEqual([]);
});

test('a palm that landed before the pen has its stroke cancelled', () => {
  send('pointerdown', 3, 'touch', 260, 180);
  send('pointerdown', 9, 'pen', 200, 100);
  send('pointermove', 3, 'touch', 280, 190);
  send('pointerup', 3, 'touch', 280, 190);
  send('pointerup', 9, 'pen', 200, 100);

  expect(heard).toStrictEqual([
    'pointerdown 3',
    'pointercancel 3',
    'pointerdown 9',
    'pointerup 9',
  ]);
  expect(cameras).toStrictEqual([]);
});

test('a text field keeps its own touches', () => {
  const field = document.createElement('input');
  canvas.append(field);
  const pressed: string[] = [];
  field.addEventListener('pointerdown', () => {
    pressed.push('field');
  });
  send('pointerdown', 9, 'pen', 200, 100);
  send('pointerup', 9, 'pen', 200, 100);
  field.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      pointerId: 4,
      pointerType: 'touch',
    }),
  );

  expect(pressed).toStrictEqual(['field']);
});

test('once stopped, the fingers are the tools’ again', () => {
  stop();
  send('pointerdown', 1, 'touch', 200, 150);
  send('pointerdown', 2, 'touch', 300, 150);
  send('pointermove', 2, 'touch', 400, 150);

  expect(heard).toStrictEqual([
    'pointerdown 1',
    'pointerdown 2',
    'pointermove 2',
  ]);
  expect(cameras).toStrictEqual([]);
});
