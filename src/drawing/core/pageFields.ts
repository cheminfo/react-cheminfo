/**
 * The page number and the number of pages, written as fields in text repeated
 * on every page — a running footer, the number under a slide — and filled in
 * on each page as it is drawn.
 */

/** Written in text repeated on every page, it is the number of that page. */
export const PAGE_NUMBER_FIELD = '{page}';

/** Written in text repeated on every page, it is the number of pages. */
export const PAGE_COUNT_FIELD = '{pages}';

// Both fields, as one pattern.
const PAGE_FIELDS = /\{pages?\}/g;

/**
 * Text as one page shows it, its fields filled in.
 * @param text - The text, holding `{page}` or `{pages}` where the numbers go.
 * @param page - The page's number, from 1.
 * @param pages - The number of pages.
 * @returns The text, its numbers filled in.
 */
export function fillPageFields(
  text: string,
  page: number,
  pages: number,
): string {
  return text.replaceAll(PAGE_FIELDS, (field) =>
    String(field === PAGE_COUNT_FIELD ? pages : page),
  );
}

/**
 * Whether text holds a page field, so it differs from one page to the next.
 * @param text - The text.
 * @returns True when it holds `{page}` or `{pages}`.
 */
export function hasPageFields(text: string): boolean {
  return text.includes(PAGE_NUMBER_FIELD) || text.includes(PAGE_COUNT_FIELD);
}
