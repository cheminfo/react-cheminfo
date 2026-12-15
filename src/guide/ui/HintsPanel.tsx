import { Button } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useChromeT } from '../../i18n/ui/useT.ts';

import type { HintCardContent } from './HintCard.tsx';
import { HintCard } from './HintCard.tsx';
import { shownPlace } from './shownPlace.ts';

/** A kind of place the pointer can be on, and what acts on it. */
export interface HintsPlace extends HintCardContent {
  /** Which kind of place it is: the card changes only when this does. */
  id: string;
  /**
   * How long the pointer rests on it before the panel names it, in ms. Give
   * empty space a longer rest, so crossing it on the way to the panel never
   * replaces what the pointer was on.
   * @default 150
   */
  rest?: number;
}

/** Props of {@link HintsPanel}. */
export interface HintsPanelProps {
  /** What the pointer is on, or null while it is off the work. */
  place: HintsPlace | null;
  /** What the panel names before the pointer has rested on anything. */
  initial: HintsPlace;
  /**
   * The tool in hand, and how it is used.
   * @default undefined — no card
   */
  tool?: HintCardContent;
  /**
   * Open the site's whole help.
   * @default undefined — no button
   */
  onOpenHelp?: () => void;
}

const DEFAULT_REST = 150;

/**
 * What can be done where the pointer is: the keys and clicks that act on what
 * it is on, then the tool in hand and how it is used, then the way to the
 * whole help. A place is named once the pointer rests on it, and stays named
 * while the pointer leaves the work to come and read it.
 * @param props - See {@link HintsPanelProps}.
 * @returns The panel.
 */
export function HintsPanel(props: HintsPanelProps): ReactElement {
  const { place, initial, tool, onOpenHelp } = props;
  const t = useChromeT();
  const shown = useRestedPlace(place, initial);
  return (
    <div className="hints-panel" data-testid="hints-panel">
      <HintCard key={shown.id} live label={t('hints.place')} card={shown} />
      {tool ? <HintCard label={t('hints.tool')} card={tool} /> : null}
      {onOpenHelp ? (
        <Button
          className="hints-panel__more no-print"
          variant="minimal"
          size="small"
          icon="help"
          text={t('hints.everything')}
          onClick={onOpenHelp}
        />
      ) : null}
    </div>
  );
}

/**
 * The place the pointer last rested on.
 * @param place - What the pointer is on now.
 * @param initial - What to name before it has rested anywhere.
 * @returns The place to show.
 */
function useRestedPlace(
  place: HintsPlace | null,
  initial: HintsPlace,
): HintsPlace {
  const [rested, setRested] = useState(initial);
  const latest = useRef(place);
  useLayoutEffect(() => {
    latest.current = place;
  });
  const id = place?.id;
  useEffect(() => {
    if (id === undefined) return;
    const timer = setTimeout(() => {
      if (latest.current) setRested(latest.current);
    }, latest.current?.rest ?? DEFAULT_REST);
    return () => {
      clearTimeout(timer);
    };
  }, [id]);
  return shownPlace(place, rested);
}
