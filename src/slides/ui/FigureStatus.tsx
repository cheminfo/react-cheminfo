import type { ReactElement, ReactNode } from 'react';

/** What {@link FigureMessage} says. */
export interface FigureMessageProps {
  /** The message. */
  children: ReactNode;
}

/**
 * What a figure slide shows in place of its figure when the marker asks for
 * something that does not exist: the deck's author reads it while rehearsing
 * and fixes the marker.
 * @param props - See {@link FigureMessageProps}.
 * @returns The message.
 */
export function FigureMessage(props: FigureMessageProps): ReactElement {
  return <p className="chem-figure-message">{props.children}</p>;
}

/**
 * What a figure slide shows while the code drawing its figure loads: an empty
 * box the size of the figure, so the text beside it does not move.
 * @returns The box.
 */
export function FigureLoading(): ReactElement {
  return <div className="chem-figure-loading" aria-busy="true" />;
}
