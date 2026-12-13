/**
 * A grid of buttons sharing one tooltip, which opens beside the grid rather
 * than over it, so the tooltip of one button never hides the row under it.
 */

import type { Placement } from '@blueprintjs/core';
import { Tooltip } from '@blueprintjs/core';
import type { ReactElement, ReactNode } from 'react';
import { createContext, use, useEffect, useId, useMemo, useState } from 'react';

import { useDebouncedValue } from '../../hooks/ui/useDebouncedValue.ts';

// Each hint names itself, so a button leaving the grid closes the tooltip
// only when it is that button's.
interface HintTarget {
  show: (owner: string, content: ReactElement) => void;
  hide: (owner: string) => void;
  forget: (owner: string) => void;
}

interface HintState {
  owner: string | null;
  content: ReactElement | null;
  hovered: boolean;
}

const NO_HINT: HintState = { owner: null, content: null, hovered: false };

const HintContext = createContext<HintTarget | null>(null);

// The toolbar's own tooltips wait as long before they open and close.
const HOVER_DELAY = 300;

/** Props of {@link HintGroup}. */
export interface HintGroupProps {
  /** The side of the grid the tooltip opens on. */
  placement: Placement;
  /** The grid, holding its buttons in `<Hint>`s. */
  children: ReactNode;
}

/**
 * A grid of buttons whose tooltips open beside the grid. One tooltip serves
 * the whole grid: it opens once the pointer has rested on a button, then
 * follows the pointer from button to button without waiting again.
 * @param props - See {@link HintGroupProps}.
 * @returns The grid, with its tooltip.
 */
export function HintGroup(props: HintGroupProps): ReactElement {
  const { placement, children } = props;
  const [hint, setHint] = useState<HintState>(NO_HINT);
  const open = useDebouncedValue(hint.hovered, HOVER_DELAY);
  const target = useMemo<HintTarget>(
    () => ({
      show: (owner, content) => {
        setHint({ owner, content, hovered: true });
      },
      hide: (owner) => {
        setHint((previous) =>
          previous.owner === owner ? { ...previous, hovered: false } : previous,
        );
      },
      forget: (owner) => {
        setHint((previous) => (previous.owner === owner ? NO_HINT : previous));
      },
    }),
    [],
  );
  return (
    <HintContext value={target}>
      <Tooltip
        isOpen={open && hint.content !== null}
        content={hint.content ?? undefined}
        placement={placement}
        minimal
        openOnTargetFocus={false}
        targetTagName="div"
      >
        {children}
      </Tooltip>
    </HintContext>
  );
}

/** Props of {@link Hint}. */
export interface HintProps {
  /** What the tooltip says. */
  content: ReactElement;
  /** The button. */
  children: ReactNode;
}

/**
 * One button of a `<HintGroup>`, and what its tooltip says. A button leaving
 * the grid, as a search hides it, takes its open tooltip with it.
 * @param props - See {@link HintProps}.
 * @returns The button, telling the group when it is hovered or focused.
 */
export function Hint(props: HintProps): ReactElement {
  const { content, children } = props;
  const owner = useId();
  const target = use(HintContext);
  useEffect(
    () => () => {
      target?.forget(owner);
    },
    [target, owner],
  );
  if (!target) throw new Error('A <Hint> must be inside a <HintGroup>');
  const show = () => {
    target.show(owner, content);
  };
  const hide = () => {
    target.hide(owner);
  };
  return (
    <span onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
    </span>
  );
}
