// @vitest-environment jsdom
/**
 * A page opened on a figure by its link: the tool takes it as a host hands one
 * back, and the page says what the link could not carry.
 */

import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import { until } from '../../../__tests__/until.ts';
import type { FigureLinkOptions } from '../../../download/core/figureLink.ts';
import { figureLink } from '../../../download/core/figureLink.ts';
import { withFigureSource } from '../../../download/core/figureSource.ts';
import type { ToolInterface } from '../../core/protocol.ts';
import type { LoadedInput } from '../../core/selectInputs.ts';

import { loadToolPage } from './hostPage.tsx';

const TOOL: ToolInterface = {
  name: 'nmr',
  inputs: [{ key: 'figure', kinds: ['image.svg'], optional: true }],
  outputs: [],
};
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>';

beforeEach(() => {
  vi.resetModules();
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  document.documentElement.lang = '';
  document.body.replaceChildren();
  globalThis.history.replaceState(null, '', '/');
});

/**
 * Open the page on an address, as a click on the link does.
 * @param search - The query string.
 * @param load - How the tool takes a figure.
 * @returns What the page says, once it says something, and the tool's page.
 */
async function openPage(
  search: string,
  load: (inputs: readonly LoadedInput[]) => void,
) {
  // Each address is a page of its own, with no notice left from the last one.
  document.querySelector('.clipboard-notice')?.remove();
  globalThis.history.replaceState(null, '', `/${search}`);
  const page = await loadToolPage(TOOL);
  const linked = await import('../../../share/core/linkedFigure.ts');
  await act(async () => {
    root.render(<page.Tool handlers={{ load }} />);
  });
  const onFigure = await linked.linkedFigureShown();
  const notice = document.querySelector('.clipboard-notice');
  return {
    onFigure,
    notice: notice && {
      text: notice.textContent,
      className: notice.className,
    },
    forget: linked.forgetLinkedFigure,
    figureAddress: page.figureAddress,
  };
}

/**
 * The query string of the link to a figure of the tool.
 * @param value - What the figure carries.
 * @param options - How long the link may be.
 * @returns The query string.
 */
async function linkSearch(value: unknown, options?: FigureLinkOptions) {
  const svg = await withFigureSource(SVG, {
    site: 'nmr',
    href: 'https://nmr.cheminfo.org/?tab=1D',
    data: { version: 4, value },
  });
  const link = await figureLink(svg, options);
  return new URL(link?.href ?? '').search;
}

test('the figure of the link is handed to the tool whole, and nothing is said', async () => {
  const loaded: Array<readonly LoadedInput[]> = [];
  const search = await linkSearch({ smiles: 'CCO' });

  const page = await openPage(search, (inputs) => {
    loaded.push(inputs);
  });

  expect(page.onFigure).toBe(true);
  expect(page.notice).toBeNull();
  expect(loaded).toHaveLength(1);

  const { loadedFigureStates } = await import('../../core/figureDocument.ts');

  await expect(
    loadedFigureStates(loaded[0] ?? [], 'nmr'),
  ).resolves.toStrictEqual({
    site: 'nmr',
    href: `${globalThis.location.origin}/?tab=1D`,
    data: { version: 4, value: { smiles: 'CCO' } },
    edited: false,
  });

  // A figure the page saves next is not named by the one it opened on.
  expect(page.figureAddress(globalThis.location.href)).toBe(
    `${globalThis.location.origin}/?tab=1D`,
  );

  page.forget();

  expect(globalThis.location.search).toBe('?tab=1D');
});

test('a page opened on no figure loads none and waits for none', async () => {
  const load = vi.fn();

  const page = await openPage('?tab=1D', load);

  expect(page.onFigure).toBe(false);
  expect(page.notice).toBeNull();
  expect(load).not.toHaveBeenCalled();
});

test('a rounded spectrum opens, and the page says how far off it may be until it is closed', async () => {
  const x: number[] = [];
  const re: number[] = [];
  for (let i = 0; i < 4000; i++) {
    x.push(i / 4000);
    re.push(Math.sin(i / 40) + Math.cos(i / 7) / 3);
  }
  const load = vi.fn();

  const page = await openPage(await linkSearch({ x, re }), load);

  expect(load).toHaveBeenCalledOnce();
  expect(page.notice).toStrictEqual({
    text: 'This figure was opened from a link, which holds its curves rounded: a value may be off by 0.02% of the full scale. The original figure has the exact values.',
    className: 'clipboard-notice clipboard-notice--warning no-print',
  });
});

test('a missing picture, a figure too large, a cut link and one that does not read are each said', async () => {
  const picture = { type: 'picture', id: 'p1', src: '' };
  const load = vi.fn();

  const missing = await openPage(
    await linkSearch({ objects: [picture] }),
    load,
  );

  expect(missing.notice?.text).toBe(
    'A picture of this figure is missing: a link is too short to carry it.',
  );
  expect(load).toHaveBeenCalledOnce();

  vi.resetModules();
  const large = await openPage('?figure=too-large', load);

  expect(large.notice?.text).toBe(
    'This figure holds more data than a link can carry, so the page opened without it. Only the original figure opens it as it was.',
  );

  vi.resetModules();
  const search = await linkSearch({ smiles: 'CCO' });
  const cut = await openPage(search.slice(0, -5), load);

  expect(cut.notice?.text).toBe(
    'This link was cut short on its way here, so its figure could not be opened. Open the document in a web browser, or in another reader, and click the figure there.',
  );

  vi.resetModules();
  const unreadable = await openPage('?figure=4.AAAA', load);

  expect(unreadable.notice).toStrictEqual({
    text: 'The figure this link carries could not be read, so the page opened without it.',
    className: 'clipboard-notice clipboard-notice--error no-print',
  });
  expect(load).toHaveBeenCalledOnce();
});

test('a figure the tool refuses is said in the language of the page', async () => {
  document.documentElement.lang = 'fr';
  const search = await linkSearch({ smiles: 'CCO' });

  await openPage(search, () => {
    throw new Error('format 4 inconnu');
  });

  await until(
    () =>
      document.querySelector('.clipboard-notice')?.textContent ===
      'La figure portée par ce lien n’a pas pu être ouverte : format 4 inconnu',
  );

  expect(document.querySelector('.clipboard-notice--error')).not.toBeNull();
});
