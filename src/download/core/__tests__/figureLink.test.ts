import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import type { FigureLink } from '../figureLink.ts';
import {
  MAX_FIGURE_LINK,
  SAFE_FIGURE_LINK,
  figureLink,
  readFigureLink,
  readLinkedFigure,
} from '../figureLink.ts';
import { linkedFigureSvg, withFigureSource } from '../figureSource.ts';
import { readFigureStates, statesOf } from '../figureState.ts';

const FIGURE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20"/></svg>';
const NMR = { site: 'nmr', href: 'https://nmr.cheminfo.org/?tab=1D' };

/**
 * What the link carries, as the page it opens reads it.
 * @param href - The link.
 * @returns The figure.
 */
function carriedBy(href: string) {
  return readLinkedFigure(new URL(href).searchParams.get('figure') ?? '');
}

/**
 * The figure a link carries.
 * @param link - The link.
 * @returns The figure.
 * @throws {Error} When the link carries none.
 */
async function figureOf(link: FigureLink | undefined) {
  const carried = await carriedBy(link?.href ?? '');
  if (carried.status !== 'figure') throw new Error(carried.status);
  return carried;
}

/**
 * A spectrum as a site keeps one, with its axis beside it.
 * @param length - How many points.
 * @param noise - The height of its noise, its highest line being 1000.
 * @returns The spectrum.
 */
function spectrum(length: number, noise: number) {
  const random = new XSadd(11);
  const x: number[] = [];
  const re: number[] = [];
  for (let i = 0; i < length; i++) {
    const ppm = (10 * i) / (length - 1);
    const distance = (ppm - 3.7) / 0.002;
    x.push(ppm);
    re.push(1000 / (1 + distance * distance) + noise * random.getFloat());
  }
  return { x, re };
}

test('a figure states the link that opens it again, whole', async () => {
  const data = { version: 2, value: { mf: 'C6H12O6', atoms: [1, 2.5] } };
  const view = { version: 1, value: { zoom: 3 } };

  const svg = await withFigureSource(FIGURE, { ...NMR, data, view });
  const link = await figureLink(svg);
  const href = link?.href ?? '';

  expect(link).toStrictEqual({ href, carries: 'whole' });
  expect(href).toMatch(
    /^https:\/\/nmr\.cheminfo\.org\/\?tab=1D&figure=[\da-z]+\.[\w-]+$/,
  );
  expect(readFigureLink(svg)).toBe(href);
  await expect(carriedBy(href)).resolves.toStrictEqual({
    status: 'figure',
    states: { data, view },
  });
});

test('a figure made from an example is in its link, which no longer names the example', async () => {
  const svg = await withFigureSource(FIGURE, {
    site: 'cell',
    href: 'https://cell.cheminfo.org/?example=synapse&panel=parts',
    data: { version: 1, value: { objects: [] } },
  });
  const link = await figureLink(svg);

  expect(link?.href).toMatch(
    /^https:\/\/cell\.cheminfo\.org\/\?panel=parts&figure=[\da-z]+\.[\w-]+$/,
  );
  expect(readFigureLink(svg)).toBe(link?.href);
});

test('the figure a link carries reads as the file it was made from', async () => {
  const data = { version: 1, value: { text: 'a < b & "c"', list: [1, 2, 3] } };
  const svg = await withFigureSource(FIGURE, { ...NMR, data });
  const carried = await figureOf(await figureLink(svg));

  const opened = await readFigureStates(
    await linkedFigureSvg(carried, NMR),
    'nmr',
  );

  expect(opened && statesOf(opened)).toStrictEqual({ data });
  expect(opened?.edited).toBe(false);
});

test('a drawing kept in its own metadata travels too, and the pictures it misses are counted', async () => {
  const drawing = {
    objects: [
      { type: 'text', id: 't1', text: 'A & B' },
      { type: 'picture', id: 'p1', src: '' },
    ],
  };
  const json = JSON.stringify(drawing).replace('&', '&amp;');
  const native = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:cd="https://draw.cheminfo.org/ns/1"><metadata><cd:document cd:generator="draw">${json}</cd:document></metadata><g/></svg>`;
  const svg = await withFigureSource(native, {
    site: 'draw',
    href: 'https://draw.cheminfo.org/',
  });

  const link = await figureLink(svg);

  expect(link?.carries).toBe('reduced');
  expect(link?.loss).toStrictEqual({ pictures: 1 });

  const carried = await figureOf(link);

  expect(carried).toStrictEqual({
    status: 'figure',
    states: {},
    drawing,
    loss: { pictures: 1 },
  });

  const opened = await linkedFigureSvg(carried, {
    site: 'draw',
    href: 'https://draw.cheminfo.org/',
  });

  expect(opened).toContain(`<cd:document>${json}</cd:document>`);
});

test('a spectrum too long for a link is rounded, keeps every point, and says so', async () => {
  const { x, re } = spectrum(32768, 0.01);
  const peaks = [3.7, 1, 0.12345678901234];
  const data = { version: 1, value: { spectra: [{ x, re }], peaks } };
  const svg = await withFigureSource(FIGURE, { ...NMR, data });

  const link = await figureLink(svg);

  expect(link?.href.length).toBeLessThanOrEqual(MAX_FIGURE_LINK);
  expect(link?.carries).toBe('reduced');
  expect(link?.loss).toStrictEqual({ within: 1 / 65536 });

  const carried = await figureOf(link);
  const value = carried.states.data?.value as typeof data.value;
  const [read] = value.spectra;

  expect(value.peaks).toStrictEqual(peaks);
  expect(read?.x).toHaveLength(32768);
  expect(read?.x[32767]).toBe(10);
  expect(read?.x[12124]).toBeCloseTo(x[12124] ?? 0, 9);
  expect(read?.re).toHaveLength(32768);

  let worst = 0;
  for (let i = 0; i < re.length; i++) {
    worst = Math.max(worst, Math.abs((read?.re[i] ?? 0) - (re[i] ?? 0)));
  }

  expect(worst).toBeLessThanOrEqual((1000.01 / 65536) * 1.001);
});

test('a curve missing values where nothing was measured misses the same ones', async () => {
  const { x, re } = spectrum(4000, 1);
  const absorbance: Array<number | null> = [...re];
  for (const index of [0, 1, 1500, 2000, 2001, 2002, 3999]) {
    absorbance[index] = null;
  }
  const data = { version: 1, value: { x, absorbance } };
  const svg = await withFigureSource(FIGURE, { ...NMR, data });

  const link = await figureLink(svg);
  const carried = await figureOf(link);
  const read = carried.states.data?.value as typeof data.value;
  const missing: number[] = [];
  for (const [index, value] of read.absorbance.entries()) {
    if (value === null) missing.push(index);
  }

  expect(link?.carries).toBe('reduced');
  expect(link?.loss?.points).toBeUndefined();
  expect(missing).toStrictEqual([0, 1, 1500, 2000, 2001, 2002, 3999]);
  expect(Math.abs((read.absorbance[1480] ?? 0) - (re[1480] ?? 0))).toBeLessThan(
    1001 * (link?.loss?.within ?? 0),
  );
});

test('a noisy spectrum loses points, a shorter link more of them', async () => {
  const data = { version: 1, value: spectrum(65536, 200) };
  const svg = await withFigureSource(FIGURE, { ...NMR, data });

  const [long, short] = await Promise.all([
    figureLink(svg),
    figureLink(svg, { maxLength: 3000 }),
  ]);

  expect(long?.loss?.points?.of).toBe(65536);
  expect(long?.loss?.points?.kept).toBeGreaterThan(1900);
  expect(short?.href.length).toBeLessThanOrEqual(3000);
  expect(short?.loss?.points?.kept).toBeLessThan(1100);

  const none = await figureLink(svg, { maxLength: 1000 });

  expect(none).toStrictEqual({
    href: 'https://nmr.cheminfo.org/?tab=1D&figure=too-large',
    carries: 'none',
  });
  await expect(carriedBy(none?.href ?? '')).resolves.toStrictEqual({
    status: 'too-large',
  });
});

test('lists that stand along no axis are never rounded: the figure is then too large', async () => {
  const random = new XSadd(5);
  const coordinates: number[] = [];
  for (let i = 0; i < 6000; i++) coordinates.push(random.getFloat());
  const data = { version: 1, value: { coordinates } };
  const svg = await withFigureSource(FIGURE, { ...NMR, data });

  await expect(figureLink(svg)).resolves.toStrictEqual({
    href: 'https://nmr.cheminfo.org/?tab=1D&figure=too-large',
    carries: 'none',
  });
});

test('a link that lost its end, or holds nothing, says so; what follows it is left out', async () => {
  const data = { version: 1, value: { smiles: 'CCO' } };
  const svg = await withFigureSource(FIGURE, { ...NMR, data });
  const link = await figureLink(svg);
  const href = link?.href ?? '';
  const value = href.slice(href.indexOf('figure=') + 7);

  for (const length of [0, 1, 3, 20, value.length - 1]) {
    // eslint-disable-next-line no-await-in-loop -- one length after another
    await expect(
      readLinkedFigure(value.slice(0, length)),
    ).resolves.toStrictEqual({ status: 'cut' });
  }

  await expect(readLinkedFigure(`${value}).`)).resolves.toStrictEqual({
    status: 'figure',
    states: { data },
  });
  await expect(readLinkedFigure('4.AAAA')).resolves.toStrictEqual({
    status: 'unreadable',
  });
  await expect(readLinkedFigure('<svg>')).resolves.toStrictEqual({
    status: 'unreadable',
  });
});

test('a figure its site cannot open again has no link, and a link to another site is not read', async () => {
  const bare = await withFigureSource(FIGURE, NMR);

  expect(readFigureLink(bare)).toBeUndefined();
  await expect(figureLink(bare)).resolves.toBeUndefined();
  await expect(figureLink(FIGURE)).resolves.toBeUndefined();

  const data = { version: 1, value: 1 };
  const svg = await withFigureSource(FIGURE, { ...NMR, data });
  const forged = svg.replace(
    'link="https://nmr.cheminfo.org',
    'link="https://example.org',
  );

  expect(readFigureLink(svg)).toMatch(/^https:\/\/nmr\.cheminfo\.org/);
  expect(readFigureLink(forged)).toBeUndefined();
});

test('every spectrum of a figure fits a short link when it is quiet', async () => {
  const value = [spectrum(4000, 0), spectrum(4000, 0.01)];
  const svg = await withFigureSource(FIGURE, {
    ...NMR,
    data: { version: 1, value },
  });

  const link = await figureLink(svg, { maxLength: SAFE_FIGURE_LINK });

  expect(link?.href.length).toBeLessThanOrEqual(SAFE_FIGURE_LINK);
  expect(link?.carries).toBe('reduced');
});
