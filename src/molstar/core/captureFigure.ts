/**
 * A figure of the scene: the part of it holding the molecule — or the whole
 * pane as the viewer shows it — rendered at the size a figure needs, larger or
 * smaller than on screen, and encoded to travel.
 */

import type { GLRenderingContext } from 'molstar/lib/mol-gl/webgl/compat.js';
import type { PluginContext } from 'molstar/lib/mol-plugin/context.js';
import { Task } from 'molstar/lib/mol-task/index.js';

import type { ImageSize } from '../../download/core/croppedMarkup.ts';
import type { RenderedFigure } from '../../molecule3d/core/figureFrame.ts';
import {
  FIGURE_FRAME_LIMIT,
  FIGURE_IMAGE_QUALITY,
  FIGURE_IMAGE_TYPE,
  figureFrame,
} from '../../molecule3d/core/figureFrame.ts';

import { FIGURE_SAMPLE_LEVEL, pictureHelper } from './captureScene.ts';

/** The longest side of the quick render that finds the molecule, in pixels. */
const PREVIEW_SIDE = 512;

/** The margin left around the molecule, as a fraction of its own size. */
const FIGURE_PADDING = 0.04;

/** The whole frame, as a crop. */
const WHOLE_FRAME = { x: 0, y: 0, width: 1, height: 1 };

/** How {@link captureFigure} frames the figure. */
export interface CaptureFigureOptions {
  /**
   * Keep the whole frame, background included, exactly as the viewer shows
   * it, rather than the part holding the molecule.
   * @default false
   */
  wholeFrame?: boolean;
}

/**
 * Render the part of the scene holding the molecule, as the viewer frames it,
 * brought to `longest` on its longer side as far as the frame limit allows, as
 * a JPEG.
 *
 * A quick render finds where the molecule stands; the frame is then rendered
 * at the size that brings that part to `longest`, and only that part is read
 * back and encoded. A large part is made smaller than asked; a small one is
 * made larger, but its frame never past `FIGURE_FRAME_LIMIT` nor what the GPU
 * renders, and a frame asked at that limit or beyond is never enlarged. Nor is
 * one painted in software, without a GPU, where a frame of print size takes
 * minutes. With `wholeFrame`, nothing is looked for and the whole frame is
 * kept.
 * @param plugin - The molstar context.
 * @param size - The frame asked for, in pixels: the viewer times a scale.
 * @param longest - The longest side the figure is brought to, in pixels.
 * @param options - See {@link CaptureFigureOptions}.
 * @returns The figure.
 * @throws {Error} When the plugin has no screenshot helper.
 */
export async function captureFigure(
  plugin: PluginContext,
  size: ImageSize,
  longest: number,
  options: CaptureFigureOptions = {},
): Promise<RenderedFigure> {
  const { wholeFrame = false } = options;
  const helper = pictureHelper(plugin, size);
  const cropParams = helper.cropParams;
  helper.behaviors.cropParams.next({
    auto: !wholeFrame,
    relativePadding: FIGURE_PADDING,
  });
  try {
    return await plugin.runTask(
      Task.create('Render a figure', async (runtime) => {
        let crop = WHOLE_FRAME;
        if (!wholeFrame) {
          await helper.getPreview(runtime, PREVIEW_SIDE);
          crop = helper.relativeCrop;
        }
        const frame = figureFrame(size, crop, longest, frameLimit(plugin));
        const pass = helper.imagePass;
        const { multiSample } = pass.props;
        pass.setProps({
          multiSample: { ...multiSample, sampleLevel: FIGURE_SAMPLE_LEVEL },
        });
        const loop = plugin.animationLoop;
        loop.stop({ noDraw: true });
        try {
          await pass.updateBackground();
          const image = await pass.getImageData(
            runtime,
            frame.width,
            frame.height,
            frame.viewport,
          );
          return {
            dataUri: encoded(image),
            width: image.width,
            height: image.height,
          };
        } finally {
          loop.start({ immediate: true });
          pass.setProps({ multiSample });
        }
      }),
    );
  } finally {
    // Every other picture of the scene is the whole frame.
    helper.behaviors.cropParams.next(cropParams);
    helper.resetCrop();
  }
}

/**
 * The longest side the whole frame may be enlarged to: `FIGURE_FRAME_LIMIT`,
 * or the largest render buffer or texture the GPU takes when that is smaller.
 * A context giving no usable size, or painted in software, never has the frame
 * enlarged; a part larger than the figure's longest side is still made
 * smaller. A plugin with no canvas to ask is held to `FIGURE_FRAME_LIMIT`.
 * @param plugin - The molstar context.
 * @returns The limit, in pixels.
 */
function frameLimit(plugin: PluginContext): number {
  const webgl = plugin.canvas3d?.webgl;
  if (webgl === undefined) return FIGURE_FRAME_LIMIT;
  if (paintsInSoftware(webgl.gl)) return 0;
  const limit = Math.min(
    FIGURE_FRAME_LIMIT,
    webgl.maxRenderbufferSize,
    webgl.maxTextureSize,
  );
  // NaN would carry into every side of the frame, where 0 enlarges nothing.
  return Number.isNaN(limit) ? 0 : limit;
}

/**
 * Whether WebGL is painted by the processor rather than a GPU: SwiftShader,
 * llvmpipe and the other renderers a browser falls back to without one.
 * Chromium and Safari name the renderer only through the debug extension.
 * @param gl - The context; none in a stand-in.
 * @returns Whether the renderer is a software one.
 */
function paintsInSoftware(gl: GLRenderingContext | undefined): boolean {
  if (gl === undefined) return false;
  const named: unknown = gl.getParameter(gl.RENDERER);
  if (typeof named === 'string' && named !== MASKED_RENDERER) {
    return SOFTWARE_RENDERER.test(named);
  }
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  if (info === null) return false;
  const unmasked: unknown = gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  return typeof unmasked === 'string' && SOFTWARE_RENDERER.test(unmasked);
}

/** The renderer Chromium and Safari report until the extension is asked. */
const MASKED_RENDERER = 'WebKit WebGL';

const SOFTWARE_RENDERER =
  /swiftshader|llvmpipe|softpipe|software|basic render driver/i;

function encoded(image: ImageData): string {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('This browser cannot encode the picture.');
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL(FIGURE_IMAGE_TYPE, FIGURE_IMAGE_QUALITY);
}
