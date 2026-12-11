import type { ButtonProps } from '@blueprintjs/core';
import { Button, PopoverNext } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { useChromeT } from '../../i18n/ui/useT.ts';

import type { FigureDownloadOptions } from './useFigureDownload.tsx';
import { useFigureDownload } from './useFigureDownload.tsx';

/** What {@link FigureMenuButton} is given. */
export interface FigureMenuButtonProps extends Omit<
  FigureDownloadOptions,
  'fileName'
> {
  /**
   * The name the figure is saved under, or how to work it out: a function is
   * asked when the panel opens, so a name worked out from the drawing is not
   * worked out on every edit.
   * @default 'figure'
   */
  fileName?: string | (() => string);
  /**
   * Whether there is nothing to save yet.
   * @default false
   */
  disabled?: boolean;
  /**
   * The button's size, `small` in an editor's file bar.
   * @default 'medium'
   */
  size?: ButtonProps['size'];
  /**
   * What the pointer is told, when the button is not wrapped.
   * @default the chrome's `Save this figure`
   */
  label?: string;
  /**
   * Value of the `data-testid` attribute of the button.
   * @default undefined
   */
  testId?: string;
  /**
   * What the button is wrapped in, such as the tooltip naming its command and
   * its key, which then replaces the pointer's `label`.
   * @default the button alone
   */
  wrapButton?: (button: ReactElement) => ReactElement;
}

/**
 * The Figure button of an editor's bar, the same on every editor of the
 * family: it opens the figure panel, where the figure is copied, sent or saved
 * as a PNG or an SVG.
 * @param props - See {@link FigureMenuButtonProps}.
 * @returns The button and its panel.
 */
export function FigureMenuButton(props: FigureMenuButtonProps): ReactElement {
  const {
    fileName = 'figure',
    disabled = false,
    size,
    label,
    testId,
    wrapButton,
    ...options
  } = props;
  const t = useChromeT();
  const [opened, setOpened] = useState('figure');
  const figure = useFigureDownload({
    ...options,
    fileName: typeof fileName === 'string' ? fileName : opened,
  });

  return (
    <>
      <PopoverNext
        isOpen={figure.isOpen}
        placement="bottom-start"
        disabled={disabled}
        onInteraction={(next) => {
          if (next && typeof fileName === 'function') setOpened(fileName());
          figure.setOpen(next);
        }}
        content={figure.panel}
        // The button is the target itself: a wrapping span would stand on a
        // line of text, a fraction of a pixel taller than the bar's buttons.
        renderTarget={({ isOpen: shown, ...target }) => {
          const button = (
            <Button
              {...target}
              size={size}
              variant="minimal"
              icon="media"
              text={t('download.figure')}
              title={
                wrapButton ? undefined : (label ?? t('download.saveThisFigure'))
              }
              disabled={disabled}
              data-testid={testId}
            />
          );
          return wrapButton ? wrapButton(button) : button;
        }}
      />
      {figure.portal}
    </>
  );
}
