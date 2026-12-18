/** A count with its noun, such as "1 screen" or "6 screens". */
export const counted = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/** Names as a sentence's list: "A", "A and B", "A, B and C". */
export function listOf(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** Details as one line, "A · B · C", leaving out the ones there aren't. */
export const joinDetails = (details: readonly (string | undefined)[]) => details.filter(Boolean).join(" · ");

// In English, as the words around it are.
const RELATIVE_TIME = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const UNIT_SECONDS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["week", 7 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

/** How long ago `then` was, in the largest unit that fits: "5 days ago", "yesterday", "just now". */
export function timeAgo(then: Date, now: Date = new Date()): string {
  // Negative for the past, which is what makes the words say "ago".
  const secondsFromNow = Math.round((then.getTime() - now.getTime()) / 1000);
  for (const [unit, size] of UNIT_SECONDS) {
    if (Math.abs(secondsFromNow) >= size)
      return RELATIVE_TIME.format(Math.round(secondsFromNow / size), unit);
  }
  return "just now";
}
