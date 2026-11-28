// @vitest-environment jsdom
import { expect, test } from 'vitest';

import {
  CLICK_SLOP,
  followPointer,
  inGesture,
  pastClickSlop,
  tryCapturePointer,
} from '../followPointer.ts';

import { pointer, surface } from './captureSurface.ts';

test('a drag follows its own pointer, ends once on its release, and lets the pointer go', () => {
  const { element, held } = surface([1, 2]);
  const moves: number[] = [];
  let ends = 0;
  followPointer(element, 1, {
    move: (event) => moves.push(event.clientX),
    end: () => {
      ends += 1;
    },
  });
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
  followPointer(element, 1, {
    move: () => undefined,
    end: () => ended.push('cancel'),
  });
  element.dispatchEvent(pointer('pointercancel', 1));
  followPointer(element, 1, {
    move: () => undefined,
    end: () => ended.push('lost'),
  });
  element.dispatchEvent(pointer('lostpointercapture', 1));
  followPointer(element, 7, {
    move: () => undefined,
    end: () => ended.push('gone'),
  });

  expect(ended).toStrictEqual(['cancel', 'lost', 'gone']);
});

test('a drag says how it ended: released when let go, cancelled when the browser ended it; one ended at once hands back nothing to stop', () => {
  const { element } = surface([1]);
  const ended: string[] = [];
  const follow = () =>
    followPointer(element, 1, {
      move: () => undefined,
      end: (_event, how) => ended.push(how),
    });
  follow();
  element.dispatchEvent(pointer('pointerup', 1));
  follow();
  element.dispatchEvent(pointer('pointercancel', 1));
  follow();
  element.dispatchEvent(pointer('lostpointercapture', 1));
  const gone = followPointer(element, 9, {
    move: () => undefined,
    end: (_event, how) => ended.push(how),
  });

  expect([ended, gone]).toStrictEqual([
    ['released', 'cancelled', 'cancelled', 'cancelled'],
    null,
  ]);
});

test('a drag hands on the event that ended it: its release, its cancel, its lost capture; none when it ended at once', () => {
  const { element } = surface([1]);
  const ended: Array<[string, string | null, number | null]> = [];
  const follow = (pointerId: number) =>
    followPointer(element, pointerId, {
      move: () => undefined,
      end: (event, how) =>
        ended.push([how, event?.type ?? null, event?.clientX ?? null]),
    });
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

test('a drag holds the canvas until it ends, and ends once however it ends', () => {
  const { element, held } = surface([7]);
  const seen: string[] = [];
  followPointer(element, 7, {
    move: (event) => {
      seen.push(event.type);
    },
    end: (event) => {
      seen.push(`end ${event?.type}`);
    },
  });

  expect([...held]).toStrictEqual([7]);
  expect(inGesture()).toBe(true);

  element.dispatchEvent(pointer('pointermove', 7));
  element.dispatchEvent(pointer('pointercancel', 7));
  element.dispatchEvent(pointer('pointerup', 7));
  element.dispatchEvent(pointer('pointermove', 7));

  expect(seen).toStrictEqual(['pointermove', 'end pointercancel']);
  expect(inGesture()).toBe(false);
});

test('a press becomes a drag once the pointer has gone 3 pixels', () => {
  const at = { clientX: 10, clientY: 10 };

  expect(CLICK_SLOP).toBe(3);
  expect(pastClickSlop(at, { clientX: 12, clientY: 12 })).toBe(false);
  expect(pastClickSlop(at, { clientX: 13, clientY: 10 })).toBe(true);
  expect(pastClickSlop(at, { clientX: 13, clientY: 10 }, 4)).toBe(false);
});
