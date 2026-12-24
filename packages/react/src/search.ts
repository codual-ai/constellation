import { type Screen, screenLabel, type UnreachedView, viewTitles } from "@codual/constellation-core";
import type { MapModel } from "./map-model.js";
import type { MapPath } from "./paths.js";

/** Whether `query` searches for anything; an empty or blank one shows everything. */
export const isSearch = (query: string) => query.trim() !== "";

/** Whether `text` has every one of `words`, which are in lowercase, in any case. */
function hasEveryWord(text: string, words: readonly string[]): boolean {
  const lowercase = text.toLowerCase();
  return words.every((word) => lowercase.includes(word));
}

/** Whether a screen's name or module has every one of `words`. */
const screenMatches = (model: MapModel, screen: Screen, words: readonly string[]) =>
  hasEveryWord(`${screenLabel(screen)} ${model.modules.get(screen.id) ?? ""}`, words);

/** The words of a search, in lowercase: each must be found for a screen to match. */
const wordsOf = (query: string) => query.toLowerCase().split(/\s+/).filter(Boolean);

/** The screens in `module`, or in every module when it's undefined, that `query` matches, in the map's order. */
export function shownScreens(model: MapModel, module: string | undefined, query: string): Screen[] {
  const words = wordsOf(query);
  return model.order.filter(
    (screen) =>
      (module === undefined || model.modules.get(screen.id) === module) &&
      screenMatches(model, screen, words),
  );
}

/** A screen the code declares that the map hasn't found yet, with the name people read for it. */
export interface UnreachedMatch {
  title: string;
  view: UnreachedView;
}

/**
 * The screens not found yet that `query` matches, by name, view or file, in the code's order; none when it searches
 * for nothing. Names come from the whole list, so they read as they do where the missing screens are listed.
 */
export function shownUnreached(unreached: readonly UnreachedView[], query: string): UnreachedMatch[] {
  if (!isSearch(query)) return [];
  const words = wordsOf(query);
  const titles = viewTitles(unreached.map((view) => view.view));
  return unreached
    .map((view, index) => ({ title: titles[index] ?? view.view, view }))
    .filter(({ title, view }) => hasEveryWord(`${title} ${view.view} ${view.source.file}`, words));
}

/** The listed paths through a screen `query` matches; paths past the listed ones aren't searched. */
export function shownPaths(model: MapModel, query: string): MapPath[] {
  if (!isSearch(query)) return model.paths;
  const words = wordsOf(query);
  return model.paths.filter((path) => path.screens.some((screen) => screenMatches(model, screen, words)));
}

/** What's said when no path goes through a screen `query` matches. */
export const noMatchingPaths = (query: string) => `No paths go through a screen matching “${query.trim()}”.`;
