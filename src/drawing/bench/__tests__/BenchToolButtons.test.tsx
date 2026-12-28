// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { NoResizeObserver } from '../../../__tests__/dom.ts';
import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import { BenchToolButtons, BenchToolTooltip } from '../BenchToolButtons.tsx';
import type { BenchTool, BenchToolId } from '../tools.ts';

type Tools = Record<BenchToolId | 'wire', BenchTool>;

const TOOLS: Tools = {
  select: {
    title: 'Select',
    description: 'Pick pieces up.',
    key: 'escape',
    keyLabel: 'Esc',
    gestures: [{ title: 'Group', shortcuts: ['Ctrl', 'G'] }],
  },
  lasso: { title: 'Lasso', description: 'Draw a loop.', key: 'l' },
  erase: { title: 'Erase', description: 'Take away.', key: 'e' },
  wire: { title: 'Wire', description: 'Join two pins.', key: 'w' },
  text: { title: 'Text', description: 'Write a caption.', key: 't' },
};

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', NoResizeObserver);
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  vi.unstubAllGlobals();
});

// Blueprint draws an icon by name once its paths have loaded.
async function show(node: ReactNode): Promise<HTMLButtonElement[]> {
  await act(async () => {
    root.render(node);
  });
  return [...host.querySelectorAll<HTMLButtonElement>('button')];
}

function click(button: HTMLElement): void {
  act(() => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

test('the tools come in palette order, named with their keys, the one in hand lit', async () => {
  const buttons = await show(
    <BenchToolButtons tools={TOOLS} tool="lasso" onChoose={() => undefined} />,
  );

  expect(
    buttons.map((button) => button.getAttribute('aria-label')),
  ).toStrictEqual(['Select (Esc)', 'Lasso (l)', 'Erase (e)', 'Text (t)']);
  expect(
    buttons.map((button) => button.className.includes('bp6-active')),
  ).toStrictEqual([false, true, false, false]);
});

test('a click takes the tool in hand, and Text first starts the caption editor arriving', async () => {
  const calls: string[] = [];
  const buttons = await show(
    <BenchToolButtons
      tools={TOOLS}
      tool="select"
      onChoose={(tool) => calls.push(`choose:${tool}`)}
      onText={() => calls.push('preload')}
    />,
  );

  click(buttons[2] as HTMLButtonElement);
  click(buttons[3] as HTMLButtonElement);

  expect(calls).toStrictEqual(['choose:erase', 'preload', 'choose:text']);
});

test('a tool a bench adds stands between Erase and Text', async () => {
  const chosen: string[] = [];
  const buttons = await show(
    <BenchToolButtons
      tools={TOOLS}
      tool="wire"
      onChoose={(tool) => chosen.push(tool)}
      more={[{ id: 'wire', icon: <svg data-icon="wire" /> }]}
      describe={false}
    />,
  );

  expect(
    buttons.map((button) => button.getAttribute('aria-label')),
  ).toStrictEqual([
    'Select (Esc)',
    'Lasso (l)',
    'Erase (e)',
    'Wire (w)',
    'Text (t)',
  ]);
  expect(buttons[3]?.className).toContain('bp6-active');
  expect(buttons[3]?.querySelector('[data-icon="wire"]')).not.toBeNull();

  click(buttons[3] as HTMLButtonElement);

  expect(chosen).toStrictEqual(['wire']);
});

test('a tooltip names the tool and its key, says what it does, and lists its other keys', () => {
  const html = renderToStaticMarkup(<BenchToolTooltip tool={TOOLS.select} />);

  expect(html).toContain('Select');
  expect(html).toContain('Esc');
  expect(html).toContain('Pick pieces up.');
  expect(html).toContain('Group');
  expect(html).toContain('Ctrl');
});

test('a bench that says what a tool does in its status line leaves it out of the tooltip', () => {
  const html = renderToStaticMarkup(
    <BenchToolTooltip tool={TOOLS.select} describe={false} />,
  );

  expect(html).toContain('Select');
  expect(html).not.toContain('Pick pieces up.');
});
