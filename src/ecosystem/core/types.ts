import type { SiteGroupId } from './groups.ts';

/** The sites of the family, whether the menu links to them yet or not. */
export type SiteId =
  | 'learn'
  | 'inchi'
  | 'vcl'
  | 'smiles'
  | 'iupac-name'
  | 'openbabel'
  | 'chemcalc'
  | 'dbe'
  | 'metabo'
  | 'derepflow'
  | 'isomers'
  | 'tex'
  | 'lcao'
  | 'regexp'
  | 'pdb'
  | 'elucidation'
  | 'spectroscopy'
  | 'equilibrium'
  | 'polycarp'
  | '3d'
  | 'periodic-table'
  | 'database'
  | 'molecules'
  | 'fair'
  | 'store'
  | 'symmetry'
  | 'osiris'
  | 'atoms'
  | 'moles'
  | 'inorganic'
  | 'slides'
  | 'chembio'
  | 'wikidata'
  | 'mz'
  | 'plot'
  | 'ml'
  | 'vibrations'
  | 'uv-vis'
  | 'xps'
  | 'cell'
  | 'diagram'
  | 'peptide'
  | 'optics'
  | 'circuits'
  | 'mechanics'
  | 'draw'
  | 'plate'
  | 'glassware'
  | 'write'
  | 'nmr'
  | 'electrochemistry'
  | 'image'
  | 'functions'
  | 'stereochemistry';

/** A site's name, split the way its own wordmark splits it. */
export interface SiteName {
  /**
   * First half of the name, set in the site's leading colour unless `ink`
   * names it.
   */
  lead: string;
  /** Second half, set in the site's answering colour. */
  alt: string;
  /**
   * Whether a faint dot separates the two halves, as an address-shaped name
   * takes and a product-shaped one does not.
   * @default false
   */
  dot?: boolean;
  /**
   * The half a site's own wordmark sets in the family's ink rather than in a
   * colour. The other half then carries `brand`, so a site whose logo spends
   * its one colour on the second half is written the way it is drawn.
   * @default undefined
   */
  ink?: 'lead' | 'alt';
}

/**
 * What the chrome draws a site from: its name, address and two colours. A site
 * that is deliberately not one of the family writes its own, and passes it
 * wherever a family site passes its id.
 */
export interface SiteRecord {
  /** The identifier the site is named by. */
  id: string;
  /** The name, split the way the site's own wordmark splits it. */
  name: SiteName;
  /** Where the site lives, written the way it is typed. */
  host: string;
  /**
   * The identifiers the site was known by before, which figures, documents and
   * workspaces saved then still carry: each is read as this site's.
   * @default undefined — it was never renamed
   */
  formerIds?: readonly string[];
  /**
   * The hosts it was served from before, which links and decks handed out then
   * still name, and which now redirect here.
   * @default undefined — it never moved
   */
  formerHosts?: readonly string[];
  /** One line on what the site does. */
  tagline: string;
  /**
   * The colour the name is written in — the first half, or the second when
   * `name.ink` leaves the first in the family's ink.
   */
  brand: string;
  /**
   * The colour the second half is set in. It is the site's answering colour
   * darkened until it is readable on white, because several of those are
   * yellows and ambers that sit around 2:1 there.
   */
  brandAlt: string;
  /** The plate of the site's mark, and the colour one element of it carries. */
  mark: SiteMarkColors;
}

/** One site of the family: its record, and the topic it is listed under. */
export interface EcosystemSite extends SiteRecord {
  /** The identifier every component and helper names the site by. */
  id: SiteId;
  /**
   * The topic the site is written under, which is what decides where it sits
   * in the menu and in the footer.
   */
  group: SiteGroupId;
  /**
   * What the site takes from another site of the family, which is what a Send
   * menu offers to send it.
   * @default undefined — no site sends it anything
   */
  receives?: readonly SiteReceiver[];
}

/**
 * One way a site takes data from another: the kinds its tool's input accepts,
 * and what it does with them. It mirrors one input the site's own `TOOL`
 * announces in its `hello`, which a sender cannot read before opening it.
 */
export interface SiteReceiver {
  /** The kinds it accepts, in order of preference, as its input names them. */
  kinds: readonly string[];
  /** What it does with them, in a few words, as the Send menu says it. */
  does: string;
  /**
   * The page it is opened on.
   * @default '/'
   */
  page?: string;
}

/** The colours a site's mark is drawn in. */
export interface SiteMarkColors {
  /** The rounded square the mark is drawn on. */
  plate: string;
  /** The colour exactly one element of the mark takes. */
  accent: string;
  /**
   * The hairline a plate as light as the tile behind it needs, so it still
   * reads as a plate rather than as a drawing floating on the row.
   * @default undefined
   */
  edge?: string;
}
