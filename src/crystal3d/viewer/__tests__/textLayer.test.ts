/**
 * What a layer of floating text hands to the canvas: one card and one glyph per
 * letter, the letters in bold.
 *
 * molstar rasterises its letters through a 2D canvas, which Node has not got:
 * a stand-in that measures every letter alike is enough to count what is drawn.
 */

import { setCanvasModule } from 'molstar/lib/mol-geo/geometry/text/font-atlas.js';
import type { PluginContext } from 'molstar/lib/mol-plugin/context.js';
import type { Representation } from 'molstar/lib/mol-repr/representation.js';
import type { Task } from 'molstar/lib/mol-task/index.js';
import { beforeAll, expect, test } from 'vitest';

import { renderTextLayer } from '../textLayer.ts';

/** The two triangles of a letter, or of a card, as vertex indices. */
const INDICES_PER_QUAD = 6;

/** Every letter rasterised, with the font it was written in. */
const written: Array<{ letter: string; font: string }> = [];

beforeAll(() => {
  setCanvasModule({
    createCanvas: () => ({
      getContext: () => {
        const context = {
          font: '',
          measureText: () => ({ width: 40 }),
          clearRect: () => undefined,
          fillText: (letter: string) => {
            written.push({ letter, font: context.font });
          },
          getImageData: (
            _x: number,
            _y: number,
            width: number,
            height: number,
          ) => ({
            data: new Uint8ClampedArray(width * height * 4),
          }),
        };
        return context;
      },
    }),
  });
});

test('every text is written on a card of its own, in bold', async () => {
  const { plugin, added } = fakePlugin();

  await renderTextLayer(
    plugin,
    'names',
    'Names',
    [
      { text: 'a', position: [0, 0, 0], size: 0.7 },
      { text: '2₁', position: [1, 2, 3], size: 0.5 },
    ],
    '#1f2937',
  );

  expect(added).toHaveLength(1);

  const [object] = added[0]?.renderObjects ?? [];

  // Three letters and two cards.
  expect(object?.values.drawCount.ref.value).toBe(5 * INDICES_PER_QUAD);

  const boldLetters: string[] = [];
  for (const { letter, font } of written) {
    if (font.includes(' bold ')) boldLetters.push(letter);
  }

  expect(boldLetters).toStrictEqual(['\uFFFD', 'a', '2', '₁']);
});

/**
 * As much of the molstar context as a layer needs.
 * @returns The context, and what was added to its canvas.
 */
function fakePlugin(): { plugin: PluginContext; added: Representation.Any[] } {
  const added: Representation.Any[] = [];
  const plugin = {
    canvas3d: {
      add: (representation: Representation.Any) => added.push(representation),
      remove: () => undefined,
      commit: () => undefined,
    },
    runTask: (task: Task<unknown>) => task.run(),
  };
  return { plugin: plugin as unknown as PluginContext, added };
}
