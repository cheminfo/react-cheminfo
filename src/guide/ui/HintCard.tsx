import type { ReactElement, ReactNode } from 'react';

import type { ShortcutRow } from './ShortcutList.tsx';
import { ShortcutKeys, ShortcutList } from './ShortcutList.tsx';

/** What a card of a hints panel says about one thing. */
export interface HintCardContent {
  /** What it names: "An atom", "Cyclohexane". */
  title: ReactNode;
  /**
   * A picture of it, before the title: the tool's glyph.
   * @default undefined — none
   */
  icon?: ReactNode;
  /**
   * The keys that take it, drawn as caps after the title.
   * @default undefined — none
   */
  keys?: readonly string[];
  /**
   * How it is used, in one line.
   * @default undefined — no line
   */
  hint?: ReactNode;
  /** The keys and clicks that act on it. */
  rows: readonly ShortcutRow[];
}

/** Props of {@link HintCard}. */
export interface HintCardProps {
  /** What the card is about, in small capitals: "Under the pointer". */
  label: string;
  /** What it says. */
  card: HintCardContent;
  /**
   * Whether the card follows the pointer, edged in the site's colour.
   * @default false
   */
  live?: boolean;
}

/**
 * One card of a hints panel: what it is about, what it names, how that is
 * used, and the keys and clicks that act on it, the caps in a column.
 * @param props - See {@link HintCardProps}.
 * @returns The card.
 */
export function HintCard(props: HintCardProps): ReactElement {
  const { label, card, live = false } = props;
  const { title, icon, keys, hint, rows } = card;
  return (
    <section className={live ? 'hint-card hint-card--live' : 'hint-card'}>
      <p className="hint-card__label">{label}</p>
      <h3 className="hint-card__title">
        {icon}
        <strong>{title}</strong>
        {keys && keys.length > 0 ? <ShortcutKeys keys={keys} /> : null}
      </h3>
      {hint ? <p className="hint-card__hint">{hint}</p> : null}
      {rows.length > 0 ? <ShortcutList rows={rows} /> : null}
    </section>
  );
}
