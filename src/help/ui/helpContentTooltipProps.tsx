import type { HelpContent } from './HelpBody.tsx';
import { HelpBody } from './HelpBody.tsx';
import { HELP_CARD_TOOLTIP_PROPS } from './helpCardTooltipProps.ts';
import { HELP_LINK_CLOSE_DELAY } from './helpDelay.ts';

/** What {@link helpContentTooltipProps} reads besides the help itself. */
export interface HelpContentTooltipOptions {
  /**
   * How wide the body is allowed to be, in pixels.
   * @default 280
   */
  width?: number;
}

/**
 * The props of a tooltip that opens as the family's help card showing
 * `content`: spread them on a Blueprint `Tooltip`, or pass them as the
 * `tooltipProps` of a react-science `Button`, whose tooltip then also opens
 * while the button is disabled.
 *
 * Help carrying a link stays open long enough for the pointer to reach it.
 * @param content - What the card says.
 * @param options - See {@link HelpContentTooltipOptions}.
 * @returns The tooltip's props.
 */
export function helpContentTooltipProps(
  content: HelpContent,
  options: HelpContentTooltipOptions = {},
) {
  const { width } = options;
  const hasLink = content.link !== undefined;

  return {
    ...HELP_CARD_TOOLTIP_PROPS,
    content: <HelpBody content={content} width={width} />,
    hoverCloseDelay: hasLink ? HELP_LINK_CLOSE_DELAY : 0,
    interactionKind: hasLink ? ('hover' as const) : ('hover-target' as const),
  };
}
