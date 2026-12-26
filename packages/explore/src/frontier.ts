import type { Link, Tappable } from "@codual/constellation-core";
import { isTextLink, untried } from "./tappables.js";

/** The nearest other screen with untried elements, and the link triggers that lead there. */
export interface Frontier {
  screen: string;
  untried: number;
  steps: string[];
}

/**
 * A shortest way, over the links seen so far, from `start` to a screen with something untried; undefined when none
 * is reachable. A screen with untried controls wins over a nearer one with only untried links in its text, which
 * mostly lead to more of the same screen. Ties go to the trigger first in text order, so the hint is the same on
 * every run.
 */
export function nearestFrontier(
  start: string,
  tappablesByScreen: ReadonlyMap<string, readonly Tappable[]>,
  links: readonly Link[],
): Frontier | undefined {
  const linksFrom = new Map<string, Link[]>();
  for (const link of [...links].sort(byTrigger)) {
    const fromHere = linksFrom.get(link.from) ?? [];
    fromHere.push(link);
    linksFrom.set(link.from, fromHere);
  }
  const cameFrom = new Map<string, Link | undefined>([[start, undefined]]);
  const queue = [start];
  let nearestWithLinksOnly: { screen: string; untried: number } | undefined;
  for (let screen = queue.shift(); screen !== undefined; screen = queue.shift()) {
    const left = untried(tappablesByScreen.get(screen) ?? []);
    if (screen !== start && left.length > 0) {
      if (!left.every(isTextLink)) return { screen, untried: left.length, steps: stepsTo(screen, cameFrom) };
      nearestWithLinksOnly ??= { screen, untried: left.length };
    }
    for (const link of linksFrom.get(screen) ?? []) {
      if (cameFrom.has(link.to)) continue;
      cameFrom.set(link.to, link);
      queue.push(link.to);
    }
  }
  if (nearestWithLinksOnly === undefined) return undefined;
  return { ...nearestWithLinksOnly, steps: stepsTo(nearestWithLinksOnly.screen, cameFrom) };
}

/** The triggers that lead to `screen`, from the link each screen was first reached by. */
function stepsTo(screen: string, cameFrom: ReadonlyMap<string, Link | undefined>): string[] {
  const steps: string[] = [];
  for (let link = cameFrom.get(screen); link !== undefined; link = cameFrom.get(link.from))
    steps.push(link.trigger);
  return steps.reverse();
}

// By UTF-16 code unit rather than locale, so every machine picks the same way.
const byTrigger = (a: Link, b: Link) => (a.trigger < b.trigger ? -1 : a.trigger > b.trigger ? 1 : 0);

/** Whether every element on every screen seen has been tried or skipped. */
export const nothingUntried = (tappablesByScreen: ReadonlyMap<string, readonly Tappable[]>) =>
  [...tappablesByScreen.values()].every((tappables) => untried(tappables).length === 0);
