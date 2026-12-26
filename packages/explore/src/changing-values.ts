/** A count of what a screen shows: `4 tabs`, `12 items`. */
const COUNT = /^\d+ \p{L}+$/u;
/** Nothing but numbers and the marks between them: `42`, `3/4`, `1,250.00`, `-5%`. */
const NUMBERS_ONLY = /^[\p{N}\s.,:/%+\-–—]+$/u;
/** A time of day, standing alone: `9:41`, `at 21:30`, not part of a code such as `A12:34B`. */
const TIME = /(^|[^\p{L}\p{N}])\d{1,2}:\d{2}([^\p{L}\p{N}]|$)/u;
/** A date in numbers: `12/25/2026`, `2026-12-25`, `25.12.26`. */
const NUMERIC_DATE = /(^|[^\p{L}\p{N}])\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}([^\p{L}\p{N}]|$)/u;
const DIGIT = /\p{N}/u;
/** The words and numbers of a text, in order. */
const PART = /[\p{L}\p{N}]+/gu;
const NUMBER = /^\p{N}+$/u;
const MONTHS = 12;
/** Read in English and the machine's own language, which apps most often show dates in. */
const DATE_LOCALES = ["en", new Intl.DateTimeFormat().resolvedOptions().locale];

const MONTH_NAMES: ReadonlySet<string> = new Set(
  DATE_LOCALES.flatMap((locale) =>
    (["long", "short"] as const).flatMap((month) => {
      const format = new Intl.DateTimeFormat(locale, { month, timeZone: "UTC" });
      return Array.from({ length: MONTHS }, (_, index) =>
        format
          .format(new Date(Date.UTC(2000, index, 15)))
          .toLowerCase()
          .replace(".", ""),
      );
    }),
  ),
);

/**
 * Whether a text is a value that changes rather than a name: a count, a number, a time, or a date, a named month
 * beside a number (`December 25, 2026`, `25 déc. 2026`). Such a text, shown as a title, names the moment, not the
 * screen.
 */
export function isChangingValue(text: string): boolean {
  const trimmed = text.trim();
  if (!DIGIT.test(trimmed)) return false;
  if ([COUNT, NUMBERS_ONLY, TIME, NUMERIC_DATE].some((pattern) => pattern.test(trimmed))) return true;
  const parts = trimmed.toLowerCase().match(PART) ?? [];
  return parts.some(
    (part, index) =>
      MONTH_NAMES.has(part) && [parts[index - 1], parts[index + 1]].some((next) => isNumber(next)),
  );
}

const isNumber = (part: string | undefined) => part !== undefined && NUMBER.test(part);
