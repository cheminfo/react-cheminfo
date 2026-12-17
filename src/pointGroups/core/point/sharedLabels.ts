/**
 * Telling apart the operations of a group that carry one label: by where each
 * acts, by a prime, or by a number within its class.
 */

/** What a class of two or three is told apart by, the first of them bare. */
const PRIMES = ['', '′', '″', '‴'];

/** The largest class a prime is used inside; beyond it, members are numbered. */
const PRIMED_CLASS = 3;

/**
 * Write the names of every operation carrying one label.
 * @param label - The label the operations share.
 * @param buckets - Their indices, one list per class.
 * @param places - Where each operation acts, `''` where no place reaches it.
 * @param names - The names, written in place.
 */
export function nameOneLabel(
  label: string,
  buckets: readonly number[][],
  places: readonly string[],
  names: string[],
): void {
  const only = soleMember(buckets);
  if (only !== -1) {
    names[only] = label;
    return;
  }
  const distinct = distinctPlaces(buckets, places);
  const ambiguous: number[][] = [];
  for (const bucket of buckets) {
    if (isPlaced(bucket, places, distinct)) {
      for (const index of bucket) {
        names[index] = `${label}(${places[index] as string})`;
      }
    } else {
      ambiguous.push(bucket);
    }
  }
  // With one class left to name, the prime is free to tell its members apart;
  // with several, it is spent on the classes themselves and the members are
  // numbered inside each.
  const alone = ambiguous.length === 1;
  const placed = buckets.length - ambiguous.length;
  for (let rank = 0; rank < ambiguous.length; rank++) {
    const bucket = ambiguous[rank] as number[];
    const prime = alone ? '' : primeAt(placed + rank);
    nameOneClass(label, prime, alone, bucket, names);
  }
}

/**
 * Name the members of one class that no place tells apart.
 *
 * With the bare label still free, two or three of them take a prime each, which
 * is what a textbook does; any more, or a class carrying a prime of its own,
 * and the members are numbered inside the class.
 * @param label - The label the members share.
 * @param classPrime - The prime the class itself carries, `''` for none.
 * @param alone - Whether it is the only class of the label left unplaced.
 * @param bucket - The indices of its members.
 * @param names - The names, written in place.
 */
function nameOneClass(
  label: string,
  classPrime: string,
  alone: boolean,
  bucket: readonly number[],
  names: string[],
): void {
  const tag = withPrime(label, classPrime);
  // A prime cannot sit over a power, and a class that carries one has spent the
  // single place a prime goes, so both are numbered instead.
  const primed = alone && bucket.length <= PRIMED_CLASS && !label.includes('^');
  for (let member = 0; member < bucket.length; member++) {
    const index = bucket[member] as number;
    names[index] = primed
      ? withPrime(label, primeAt(member))
      : `${tag}(${member + 1})`;
  }
}

/**
 * The one operation carrying this label, or −1 when the group repeats it.
 * @param buckets - The indices carrying the label, one list per class.
 * @returns The index of that operation, or −1.
 */
function soleMember(buckets: readonly number[][]): number {
  const first = buckets[0];
  if (buckets.length !== 1 || first?.length !== 1) return -1;
  return first[0] as number;
}

/**
 * The places this label uses exactly once, so no two of them can collide.
 * @param buckets - The indices carrying the label, one list per class.
 * @param places - Where each operation acts, `''` where no place reaches it.
 * @returns The places that occur once.
 */
function distinctPlaces(
  buckets: readonly number[][],
  places: readonly string[],
): ReadonlySet<string> {
  const counts = new Map<string, number>();
  for (const bucket of buckets) {
    for (const index of bucket) {
      const place = places[index] as string;
      if (place !== '') counts.set(place, (counts.get(place) ?? 0) + 1);
    }
  }
  const once = new Set<string>();
  for (const [place, count] of counts) if (count === 1) once.add(place);
  return once;
}

/**
 * Whether every member of a class has a place of its own to be named by.
 * @param bucket - The indices of the members of one class.
 * @param places - Where each operation acts, `''` where no place reaches it.
 * @param distinct - The places the label uses once.
 * @returns Whether every member can be named by its place.
 */
function isPlaced(
  bucket: readonly number[],
  places: readonly string[],
  distinct: ReadonlySet<string>,
): boolean {
  for (const index of bucket) {
    if (!distinct.has(places[index] as string)) return false;
  }
  return true;
}

/**
 * The nth prime, falling back to a number where a group runs past three.
 * @param rank - The position, counting from 0.
 * @returns `''`, `′`, `″` or `‴`, and past them the number `rank + 1`.
 */
function primeAt(rank: number): string {
  return PRIMES[rank] ?? String(rank + 1);
}

/**
 * The label with a prime set above it, beside a power when it carries one.
 * @param label - An operation label, with or without a power.
 * @param prime - The prime, `''` for none.
 * @returns The label carrying the prime.
 */
function withPrime(label: string, prime: string): string {
  if (prime === '') return label;
  return label.includes('^') ? `${label}${prime}` : `${label}^${prime}`;
}
