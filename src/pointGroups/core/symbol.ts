/** A symbol split for typesetting: `B1g` is B, then 1g below. */
export interface SymbolParts {
  /** `A`, `B`, `E`, `T`, `C`, `D`. */
  readonly letter: string;
  /** What is set below: `1g`, `u`, `2v`, `∞h`, or nothing. */
  readonly subscript: string;
  /** The primes that stay on the line: `′`, `″`. */
  readonly primes: string;
}

/** The marks that stay on the line rather than dropping to the subscript. */
const PRIME_MARKS = new Set(['′', '″', "'"]);

/**
 * A Mulliken or Schoenflies symbol, split into what is set where. Both are
 * written the same way — one capital, then everything else below it — so
 * `A1′`, `T2g` and `D3h` all go through this.
 * @param symbol - `A1`, `B1g`, `Eu`, `T2g`, `A1′`, `C2v`, `D∞h`.
 * @returns The letter, its subscript and any primes.
 */
export function symbolParts(symbol: string): SymbolParts {
  const letter = symbol.slice(0, 1);
  const rest = symbol.slice(1);
  let subscript = '';
  let primes = '';
  for (const character of rest) {
    if (PRIME_MARKS.has(character)) {
      primes += character;
      continue;
    }
    subscript += character;
  }
  return { letter, subscript, primes };
}
