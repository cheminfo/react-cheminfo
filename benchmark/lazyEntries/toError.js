// toError of src/error/core/toError.ts, which the readers of lazyEntries/
// call when an archive cannot be read: types stripped (node:module
// stripTypeScriptTypes) and written into the doc comments. No archive the
// suites read fails, so none of them runs it.

const UNPRINTABLE = 'an unprintable value was thrown';

/**
 * Turn whatever was thrown into an `Error`.
 * @param {unknown} thrown - The value that was thrown or rejected with.
 * @returns {Error} The value itself when it is an error, otherwise one describing it.
 */
export function toError(thrown) {
  if (thrown instanceof Error) return thrown;
  if (typeof thrown === 'string' && thrown !== '') return new Error(thrown);
  return new Error(describe(thrown));
}

function describe(thrown) {
  if (thrown === null) return 'null was thrown';
  if (thrown === undefined) return 'undefined was thrown';
  if (
    typeof thrown === 'number' ||
    typeof thrown === 'boolean' ||
    typeof thrown === 'bigint'
  ) {
    return String(thrown);
  }
  try {
    return JSON.stringify(thrown) ?? UNPRINTABLE;
  } catch {
    return UNPRINTABLE;
  }
}
