import { expect, test } from 'vitest';

import { edgesOverlap } from '../geometry.ts';
import { edgesOverlapArea, keepInside } from '../overlap.ts';

const CARD = { left: 10, top: 20, right: 50, bottom: 40 };

test('two rectangles share the area of their intersection, none when apart or touching', () => {
  const crossing = { left: 30, top: 30, right: 70, bottom: 60 };
  const inside = { left: 20, top: 25, right: 30, bottom: 35 };
  const touching = { left: 50, top: 20, right: 60, bottom: 40 };
  const apart = { left: 60, top: 0, right: 70, bottom: 10 };

  expect(
    [crossing, inside, touching, apart].map((other) => [
      edgesOverlapArea(CARD, other),
      edgesOverlap(CARD, other),
    ]),
  ).toStrictEqual([
    [200, true],
    [100, true],
    [0, false],
    [0, false],
  ]);
});

test('a rectangle is moved as little as it takes to lie inside a room, a margin from its sides', () => {
  const room = { width: 200, height: 100 };
  const size = { width: 40, height: 30 };

  expect([
    keepInside({ left: 50, top: 20 }, size, room, 8),
    keepInside({ left: -5, top: 90 }, size, room, 8),
    keepInside({ left: 190, top: 2 }, size, room),
    keepInside({ left: 50, top: 20 }, { width: 300, height: 30 }, room, 8),
  ]).toStrictEqual([
    { left: 50, top: 20 },
    { left: 8, top: 62 },
    { left: 160, top: 2 },
    // Wider than the room: its left side stays at the margin.
    { left: 8, top: 20 },
  ]);
});
