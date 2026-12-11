// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { NoResizeObserver } from '../../../__tests__/dom.ts';
import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import { FigureMenuButton } from '../FigureMenuButton.tsx';

const FIGURE = {
  markup: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="48"/>',
  width: 96,
  height: 48,
};

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', NoResizeObserver);
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  vi.unstubAllGlobals();
});

test('the button of a file bar: Figure, small, named for the pointer and the tests', () => {
  act(() => {
    root.render(
      <FigureMenuButton
        size="small"
        fileName="plate"
        testId="plate-save"
        writeFigure={() => Promise.resolve(FIGURE)}
      />,
    );
  });
  const button = host.querySelector('[data-testid="plate-save"]');

  expect(button?.textContent).toBe('Figure');
  expect(button?.getAttribute('title')).toBe('Save this figure');
  expect(button?.classList.contains('bp6-small')).toBe(true);
  expect(button?.classList.contains('bp6-minimal')).toBe(true);
  expect(button?.hasAttribute('disabled')).toBe(false);
});

test('a wrapped button leaves the pointer to its wrapper', () => {
  act(() => {
    root.render(
      <FigureMenuButton
        label="Save the drawing"
        writeFigure={() => Promise.resolve(FIGURE)}
        wrapButton={(button) => <span className="hint">{button}</span>}
      />,
    );
  });
  const button = host.querySelector('.hint > button');

  expect(button?.textContent).toBe('Figure');
  expect(button?.hasAttribute('title')).toBe(false);
});
