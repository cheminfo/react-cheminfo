/**
 * A figure opened by the link around its picture, in a PDF, a Word document or
 * a page: the tool takes it as it takes a figure a host hands back, and the
 * page says what the link could not carry, so nobody reads a rounded curve or
 * an empty page for the figure itself.
 */

import { showClipboardNotice } from '../../clipboard/core/showClipboardNotice.ts';
import type { LinkedFigure } from '../../download/core/figureLink.ts';
import { readLinkedFigure } from '../../download/core/figureLink.ts';
import {
  figureAddress,
  linkedFigureSvg,
} from '../../download/core/figureSource.ts';
import type { FigureLinkLoss } from '../../download/core/linkedCurves.ts';
import { errorMessage } from '../../error/core/toError.ts';
import { CHROME_CATALOG } from '../../i18n/core/chromeCatalog.ts';
import type { Language } from '../../i18n/core/languages.ts';
import { pageLanguage } from '../../i18n/core/pageLanguage.ts';

import { FIGURE_INPUT } from './figureDocument.ts';
import type { LoadedInput } from './selectInputs.ts';

// Why the page opened without its figure.
const NOT_OPENED = {
  'too-large': 'figureLink.tooLarge',
  cut: 'figureLink.cut',
  unreadable: 'figureLink.unreadable',
} as const;

/**
 * Open the figure a page's link carries, and say what it lost on the way.
 * @param value - The value of the link's `figure` parameter.
 * @param site - The tool's name, as its figures name it.
 * @param load - How the tool takes a host's document.
 */
export async function openLinkedFigure(
  value: string,
  site: string,
  load: (inputs: readonly LoadedInput[]) => void | Promise<void>,
): Promise<void> {
  const figure = await readLinkedFigure(value);
  let refusal: string | undefined;
  if (figure.status === 'figure') {
    const href = figureAddress(globalThis.location.href);
    const svg = await linkedFigureSvg(figure, { site, href });
    try {
      await load([linkedInput(svg)]);
    } catch (error) {
      refusal = errorMessage(error);
    }
  }
  const language = pageLanguage();
  await CHROME_CATALOG.load(language);
  const closeLabel = CHROME_CATALOG.translate(
    'clipboard.notice.close',
    language,
  );
  if (refusal !== undefined) {
    const text = CHROME_CATALOG.translate('figureLink.refused', language, {
      values: { message: refusal },
    });
    showClipboardNotice(text, { tone: 'error', closeLabel });
    return;
  }
  const text = linkedFigureWarning(figure, language);
  if (text === undefined) return;
  const tone = figure.status === 'unreadable' ? 'error' : 'warning';
  showClipboardNotice(text, { tone, closeLabel });
}

/**
 * What a page opened on a figure by its link has to say about it.
 * @param figure - What the link carried.
 * @param language - The language of the page.
 * @returns The sentences, or `undefined` for a figure that came whole.
 */
export function linkedFigureWarning(
  figure: LinkedFigure,
  language: Language,
): string | undefined {
  if (figure.status === 'figure') {
    return figure.loss && lossWarning(figure.loss, language);
  }
  return CHROME_CATALOG.translate(NOT_OPENED[figure.status], language);
}

function lossWarning(
  loss: FigureLinkLoss,
  language: Language,
): string | undefined {
  const { within, points, pictures } = loss;
  const sentences: string[] = [];
  if (points !== undefined) {
    sentences.push(
      CHROME_CATALOG.translate('figureLink.thinned', language, {
        values: { kept: points.kept, of: points.of },
      }),
    );
  } else if (within !== undefined) {
    const share = new Intl.NumberFormat(language, {
      style: 'percent',
      maximumSignificantDigits: 1,
    }).format(within);
    sentences.push(
      CHROME_CATALOG.translate('figureLink.rounded', language, {
        values: { share },
      }),
    );
  }
  if (pictures !== undefined) {
    sentences.push(
      CHROME_CATALOG.translate('figureLink.pictures', language, {
        values: { count: pictures },
      }),
    );
  }
  return sentences.length === 0 ? undefined : sentences.join(' ');
}

function linkedInput(svg: string): LoadedInput {
  const { key } = FIGURE_INPUT;
  return {
    key,
    item: { key, kind: 'image.svg', value: { svg } },
    checked: { kind: 'image.svg', value: { svg } },
  };
}
