// @vitest-environment jsdom
import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { SymbolGrid } from '../SymbolGrid.tsx';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
  vi.unstubAllGlobals();
});

test('each key types its character, and names its command', () => {
  const picked: string[] = [];
  act(() => {
    root.render(<SymbolGrid onPick={(symbol) => picked.push(symbol)} />);
  });
  const keys = host.querySelectorAll('button');
  const alpha = host.querySelector<HTMLButtonElement>('[aria-label="alpha"]');
  const plusMinus = host.querySelector<HTMLButtonElement>(
    '[aria-label="plus or minus"]',
  );

  expect(keys).toHaveLength(56);
  expect(alpha?.title).toBe(String.raw`\alpha`);
  expect(plusMinus?.title).toBe(String.raw`\pm`);

  act(() => {
    alpha?.click();
    plusMinus?.click();
  });

  expect(picked).toStrictEqual(['α', '±']);
});

test('the rows are named by kind, and the last line names the shortcut', () => {
  act(() => {
    root.render(<SymbolGrid onPick={() => undefined} />);
  });
  const rows = host.querySelectorAll('.symbol-grid__group');
  const names: Array<string | null> = [];
  for (const row of rows) names.push(row.getAttribute('aria-label'));

  expect(names).toStrictEqual([
    'Greek letters',
    'Greek capitals',
    'Signs',
    'Arrows',
  ]);
  expect(host.querySelector('.symbol-grid__hint')?.textContent).toBe(
    String.raw`Type \alpha in the text and it becomes α. Hover a key for its command.`,
  );
});

test('a press on a key leaves the caret where it is', () => {
  act(() => {
    root.render(<SymbolGrid onPick={() => undefined} />);
  });
  const press = new MouseEvent('mousedown', {
    bubbles: true,
    cancelable: true,
  });
  host.querySelector('button')?.dispatchEvent(press);

  expect(press.defaultPrevented).toBe(true);
});
