/**
 * The place a hints panel shows: what the pointer is on when that is the place
 * it rested on, so the card says what that place offers now, and otherwise
 * the place it rested on last.
 * @param place - What the pointer is on, or null off the work.
 * @param rested - The place the pointer last rested on.
 * @returns The place to show.
 */
export function shownPlace<Place extends { id: string }>(
  place: Place | null,
  rested: Place,
): Place {
  return place?.id === rested.id ? place : rested;
}
