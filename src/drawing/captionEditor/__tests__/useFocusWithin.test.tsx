// @vitest-environment jsdom
/**
 * The keys leaving an element, a portal it renders counting as inside.
 */

import type { ReactElement } from 'react';
import { act } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import { useFocusWithin } from '../useFocusWithin.ts';

let outside: HTMLInputElement;

beforeEach(() => {
  mountRoot();
  vi.useFakeTimers();
  outside = document.createElement('input');
  document.body.append(outside);
});

afterEach(() => {
  unmountRoot();
  outside.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function Frame(props: { onLeave: () => void }): ReactElement {
  const focus = useFocusWithin(props.onLeave);
  return (
    <div {...focus}>
      <input aria-label="text" />
      {createPortal(<input aria-label="menu" />, document.body)}
    </div>
  );
}

function focus(element: HTMLElement | null): void {
  act(() => {
    element?.focus();
  });
}

test('moving into a portal keeps the element, leaving it is heard once', () => {
  let left = 0;
  act(() => {
    root.render(
      <Frame
        onLeave={() => {
          left++;
        }}
      />,
    );
  });
  focus(host.querySelector('input'));
  focus(document.querySelector<HTMLElement>('input[aria-label="menu"]'));
  act(() => {
    vi.runAllTimers();
  });

  expect(left).toBe(0);

  focus(outside);
  act(() => {
    vi.runAllTimers();
  });

  expect(left).toBe(1);
});
