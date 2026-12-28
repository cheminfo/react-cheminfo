// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { FigureSvg } from '../../core/figureSvg.ts';
import { figureSvg } from '../../core/figureSvg.ts';
import { drawOffScreen } from '../drawOffScreen.tsx';

vi.mock('../../core/figureSvg.ts', () => ({ figureSvg: vi.fn() }));

const READ: FigureSvg = { markup: '<svg></svg>', width: 40, height: 20 };

interface Seen {
  html: string;
  left: string;
  top: string;
  position: string;
  background: string;
  hidden: string | null;
  attached: boolean;
}

let seen: Seen | undefined;

beforeEach(() => {
  seen = undefined;
  vi.mocked(figureSvg).mockImplementation((target) => {
    const box = target as HTMLElement;
    seen = {
      html: box.innerHTML,
      left: box.style.left,
      top: box.style.top,
      position: box.style.position,
      background: box.style.background,
      hidden: box.getAttribute('aria-hidden'),
      attached: document.body.contains(box),
    };
    return READ;
  });
});

afterEach(() => {
  vi.mocked(figureSvg).mockReset();
});

test('the figure is drawn in a hidden box off screen while it is read, and nothing is left behind', () => {
  const figure = drawOffScreen(
    <svg width="40" height="20">
      <rect width="40" height="20" />
    </svg>,
  );

  expect(figure).toBe(READ);
  expect(seen).toStrictEqual({
    html: '<svg width="40" height="20"><rect width="40" height="20"></rect></svg>',
    left: '-100000px',
    top: '0px',
    position: 'fixed',
    background: '',
    hidden: 'true',
    attached: true,
  });
  expect(document.body.children).toHaveLength(0);
});

test('a figure is painted on the ground it is read on when the page says which', () => {
  drawOffScreen(<svg />, { ground: 'rgb(1, 2, 3)' });

  expect(seen?.background).toBe('rgb(1, 2, 3)');
});

test('a figure that draws nothing to save throws, and the box is gone all the same', () => {
  vi.mocked(figureSvg).mockImplementation(() => {
    throw new Error('That part of the page holds no figure to save.');
  });

  expect(() => drawOffScreen(<svg />)).toThrow(
    'That part of the page holds no figure to save.',
  );
  expect(document.body.children).toHaveLength(0);
});
