// @vitest-environment jsdom
import { expect, test } from 'vitest';

import { startPointerDrag, tryCapturePointer } from '../pointerDrag.ts';

import { pointer, surface } from './captureSurface.ts';

test('a drag follows its own pointer, ends once on its release, and lets the pointer go', () => {
  const { element, held } = surface([1, 2]);
  const moves: number[] = [];
  let ends = 0;
  startPointerDrag(
    { currentTarget: element, pointerId: 1 },
    {
      onMove: (event) => moves.push(event.clientX),
      onEnd: () => {
        ends += 1;
      },
    },
  );
  const capturedDuring = held.has(1);
  element.dispatchEvent(pointer('pointermove', 1, 10));
  element.dispatchEvent(pointer('pointermove', 2, 99));
  element.dispatchEvent(pointer('pointerup', 2));
  element.dispatchEvent(pointer('pointerup', 1));
  element.dispatchEvent(pointer('pointercancel', 1));
  element.dispatchEvent(pointer('pointermove', 1, 20));

  expect([moves, ends, capturedDuring, held.has(1)]).toStrictEqual([
    [10],
    1,
    true,
    false,
  ]);
});

test('a cancel or a lost capture ends a drag; a pointer already gone ends it at once', () => {
  const { element } = surface([1]);
  const ended: string[] = [];
  startPointerDrag(
    { currentTarget: element, pointerId: 1 },
    { onMove: () => undefined, onEnd: () => ended.push('cancel') },
  );
  element.dispatchEvent(pointer('pointercancel', 1));
  startPointerDrag(
    { currentTarget: element, pointerId: 1 },
    { onMove: () => undefined, onEnd: () => ended.push('lost') },
  );
  element.dispatchEvent(pointer('lostpointercapture', 1));
  startPointerDrag(
    { currentTarget: element, pointerId: 7 },
    { onMove: () => undefined, onEnd: () => ended.push('gone') },
  );

  expect(ended).toStrictEqual(['cancel', 'lost', 'gone']);
});

test('a drag says how it ended: released when let go, cancelled when the browser ended it; one ended at once hands back nothing to stop', () => {
  const { element } = surface([1]);
  const ended: string[] = [];
  const follow = () =>
    startPointerDrag(
      { currentTarget: element, pointerId: 1 },
      { onMove: () => undefined, onEnd: (how) => ended.push(how) },
    );
  follow();
  element.dispatchEvent(pointer('pointerup', 1));
  follow();
  element.dispatchEvent(pointer('pointercancel', 1));
  follow();
  element.dispatchEvent(pointer('lostpointercapture', 1));
  const gone = startPointerDrag(
    { currentTarget: element, pointerId: 9 },
    { onMove: () => undefined, onEnd: (how) => ended.push(how) },
  );

  expect([ended, gone]).toStrictEqual([
    ['released', 'cancelled', 'cancelled', 'cancelled'],
    null,
  ]);
});

test('a drag hands on the event that ended it: its release, its cancel, its lost capture; none when it ended at once', () => {
  const { element } = surface([1]);
  const ended: Array<[string, string | null, number | null]> = [];
  const follow = (pointerId: number) =>
    startPointerDrag(
      { currentTarget: element, pointerId },
      {
        onMove: () => undefined,
        onEnd: (how, event) =>
          ended.push([how, event?.type ?? null, event?.clientX ?? null]),
      },
    );
  follow(1);
  element.dispatchEvent(pointer('pointerup', 1, 42));
  follow(1);
  element.dispatchEvent(pointer('pointercancel', 1, 7));
  follow(1);
  element.dispatchEvent(pointer('lostpointercapture', 1, 3));
  follow(5);

  expect(ended).toStrictEqual([
    ['released', 'pointerup', 42],
    ['cancelled', 'pointercancel', 7],
    ['cancelled', 'lostpointercapture', 3],
    ['cancelled', null, null],
  ]);
});

test('a pointer the browser no longer tracks is not captured; any other refusal is thrown on', () => {
  const { element } = surface([3]);
  const broken = document.createElement('div');
  Object.assign(broken, {
    setPointerCapture: () => {
      throw new TypeError('a defect');
    },
  });

  expect([
    tryCapturePointer(element, 3),
    tryCapturePointer(element, 4),
  ]).toStrictEqual([true, false]);
  expect(() => tryCapturePointer(broken, 1)).toThrow('a defect');
});
