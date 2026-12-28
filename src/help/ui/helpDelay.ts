/**
 * How long the pointer rests on a control before its help opens, in
 * milliseconds: long enough that sweeping the pointer across a row of
 * controls opens nothing. Every help of the family waits as long — a help
 * card on a toolbar item as a help tooltip does.
 */
export const HELP_OPEN_DELAY = 250;

/**
 * How long help carrying a link stays open after the pointer leaves its
 * target, in milliseconds: long enough for the pointer to reach the link.
 */
export const HELP_LINK_CLOSE_DELAY = 300;
