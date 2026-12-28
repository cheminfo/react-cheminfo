/**
 * The bench a figure is set up on: pieces standing where they are put, each
 * turned by an angle and holding the settings its kind declares. What a piece
 * is and what it does belongs to the site's model; the bench only keeps where
 * it is and what it is set to, in points on a canvas with no edge. Captions
 * written over the pieces are kept beside them, and the paper they are laid
 * out on.
 */

import type { DrawText } from '../core/captions.ts';
import type { DrawGroup } from '../core/groups.ts';
import type { DrawPage } from '../core/types.ts';

/** A piece on the bench. */
export interface Piece<K extends string = string> {
  /** What names it in the figure, unique on the bench. */
  id: string;
  /** What it is: a key of the site's catalog. */
  kind: K;
  /** Where its centre stands, in points from the left of the canvas. */
  x: number;
  /** Where its centre stands, in points from the top of the canvas. */
  y: number;
  /** How far it is turned, clockwise, in degrees from 0 to 360. */
  angle: number;
  /** Its settings, by the keys its kind declares: a focal length, a mass. */
  values: Record<string, number>;
  /**
   * The real part it stands for, picked from a catalogue.
   * @default none — an ideal piece of its kind
   */
  part?: PiecePart;
}

/** A real part a piece stands for: a BC547, a 1N4148. */
export interface PiecePart {
  /** Its reference, as its maker writes it. */
  reference: string;
  /**
   * Who makes it.
   * @default none
   */
  maker?: string;
  /**
   * The case it comes in: `TO-92`, `SOT-23`.
   * @default none
   */
  package?: string;
  /**
   * What it is rated for, in volts, amperes and watts.
   * @default none — the limits of its kind apply
   */
  ratings?: PartRatings;
}

/** The absolute maximum ratings of a real part. */
export interface PartRatings {
  /**
   * The most voltage its main path stands, in volts: VCEO, VDS, VR.
   * @default none
   */
  voltage?: number;
  /**
   * The most current its main path carries, in amperes: IC, ID, IF.
   * @default none
   */
  current?: number;
  /**
   * The most power it dissipates, in watts.
   * @default none
   */
  power?: number;
}

/** Everything on the bench. */
export interface Bench<K extends string = string> {
  /** The pieces, in the order they were put down, the last on top. */
  pieces: Array<Piece<K>>;
  /**
   * The captions written on the figure, over the pieces: words, which no
   * simulation reads.
   * @default []
   */
  texts?: DrawText[];
  /**
   * The paper the bench is laid out on, and where its grid of sheets lies.
   * @default the paper last chosen, its grid laid over what is on the bench
   */
  page?: DrawPage;
  /**
   * The groups the pieces and captions are gathered in: selected, moved,
   * scaled and turned as one, as on draw.
   * @default [] — nothing is grouped
   */
  groups?: DrawGroup[];
  /**
   * The settings of the whole bench, by the keys the site declares for it: what
   * the simulation does everywhere rather than at one piece.
   * @default every setting at its initial value
   */
  settings?: Record<string, number>;
}

/** What a setting's value is kept to, in any language. */
export interface ParameterBounds {
  /** Its key in a piece's values. */
  key: string;
  /** The value a new piece takes. */
  initial: number;
  /** The smallest value it takes. */
  min: number;
  /** The largest value it takes, whatever the other settings. */
  max: number;
  /**
   * The largest value it takes given the other settings of its piece.
   * @default undefined — `max`
   */
  maxOf?: (values: Readonly<Record<string, number>>) => number;
  /**
   * Whether it is a whole number: a count, a code.
   * @default false
   */
  integer?: boolean;
  /**
   * The values it takes, when it is picked from a list; any other value is
   * kept as the nearest of them.
   * @default undefined — any value between its bounds
   */
  choices?: ReadonlyArray<{ value: number }>;
  /**
   * The value a saved piece takes that does not name this setting, where
   * `initial` would change what its circuit does: a rating, which a circuit
   * saved without any was never limited by.
   * @default `initial`
   */
  whenMissing?: number;
}

/** One value of a setting picked from a list. */
export interface ParameterChoice<Audience extends string = string> {
  /** The value kept: never renumbered, since a saved figure holds it. */
  value: number;
  /** What the list says. */
  label: string;
  /**
   * The heading the list shows it under.
   * @default none
   */
  group?: string;
  /**
   * The formula the field shows beside the list while it is picked, drawn by
   * react-mf: the select says "copper(II) sulfate", the formula CuSO₄.
   * @default none
   */
  formula?: string;
  /**
   * What the field says under itself while it is picked: a hazard, a note.
   * @default none
   */
  help?: string;
  /**
   * The audience the list offers it from; once picked it stays listed.
   * @default the site's first audience
   */
  audience?: Audience;
}

/** A setting a kind of piece declares, as the panel lists it. */
export interface ParameterSpec<
  Audience extends string = string,
> extends ParameterBounds {
  /** What it is called, in the panel. */
  label: string;
  /**
   * The unit it is written in, after the box.
   * @default none
   */
  unit?: string;
  /** How far the arrow keys step it. */
  step: number;
  /**
   * Whether it is a switch: 1 on, 0 off, set with a toggle.
   * @default false
   */
  toggle?: boolean;
  /**
   * Whether it grows with the piece when a selection is scaled: a length, as
   * opposed to a mass, a force, an angle, a count or a coefficient of
   * friction.
   * @default false
   */
  scaled?: boolean;
  /**
   * The values it takes, named, when it is picked from a list rather than
   * typed: a glass, a waveform, a metal, a range of a meter.
   * @default none
   */
  choices?: ReadonlyArray<ParameterChoice<Audience>>;
  /**
   * The heading the panel lists it under, with the settings next to it that
   * carry the same one.
   * @default none
   */
  group?: string;
  /**
   * Whether the panel shows it, given the other settings of its piece: the
   * index of a glass is typed in only for a custom one.
   * @default always
   */
  shown?: (values: Readonly<Record<string, number>>) => boolean;
  /**
   * The setting it only applies under, and the values of that setting it is
   * listed for: an FM deviation, under a modulation set to FM.
   * @default always listed
   */
  shownWhen?: { key: string; values: readonly number[] };
  /**
   * What it does, said when the pointer rests on its name.
   * @default none
   */
  help?: string;
  /**
   * What its help card is headed with: what the help is about, never the
   * label again.
   * @default none
   */
  helpTitle?: string;
  /**
   * The audience the panel lists it from.
   * @default the site's first audience
   */
  audience?: Audience;
}

/** A kind of piece, as the palette offers it. */
export interface PieceSpec<Audience extends string = string> {
  /** What it is called, in a sentence: "converging lens". */
  name: string;
  /**
   * The article the palette writes before its name: "Add an ammeter".
   * @default 'a'
   */
  article?: 'a' | 'an';
  /**
   * Its name with the indefinite article: "a salt bridge", "an LED".
   * @default its name
   */
  indefinite?: string;
  /**
   * Its name with the definite article: "the salt bridge".
   * @default its name
   */
  definite?: string;
  /** What a hint says about it once it is in hand. */
  hint: string;
  /** Its settings, in the order the panel lists them. */
  parameters: ReadonlyArray<ParameterSpec<Audience>>;
  /**
   * Other words it is searched by in the library: "transistor", "BJT".
   * @default none
   */
  keywords?: readonly string[];
}

/** Every kind of piece of a site. */
export type Catalog<
  K extends string,
  Audience extends string = string,
> = Readonly<Record<K, PieceSpec<Audience>>>;

/**
 * What each kind's settings are kept to: a catalog in any language satisfies
 * it.
 */
export type KindBounds<K extends string> = Readonly<
  Record<K, { parameters: readonly ParameterBounds[] }>
>;

/** What each kind's settings are kept to and which of them scale. */
export type KindScaling<K extends string> = Readonly<
  Record<
    K,
    {
      parameters: ReadonlyArray<ParameterBounds & { scaled?: boolean }>;
    }
  >
>;
