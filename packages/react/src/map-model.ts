import {
  type ChosenModules,
  type ConstellationMap,
  type Link,
  oneScreenPerView,
  type Screen,
} from "@codual/constellation-core";
import { screenAreas } from "./areas.js";
import { launchLink, startScreen } from "./map-facts.js";
import { indexMap, inVisitOrder, type MapIndex } from "./map-index.js";
import { type MapPaths, mapPaths } from "./paths.js";

/**
 * The map with what the page works out from it once: where it starts, the screens' order, areas and modules, the
 * paths.
 */
export interface MapModel extends MapIndex, MapPaths {
  /** The screen the app shows as it launches, before its first screen, when exploring saw one. */
  launch: { screen: Screen; link: Link } | undefined;
  /** The app's first screen: where the paths start, and what the launch screen leads to. */
  start: Screen | undefined;
  /** Every screen, in the order a visitor meets them from the launch screen or else the first screen. */
  order: Screen[];
  areas: ReadonlyMap<string, string>;
  /** Each screen's module, by its id: the one a person chose, else its area; a screen in neither has none. */
  modules: ReadonlyMap<string, string>;
  /** Every module a screen is in, in alphabetical order. */
  moduleNames: string[];
}

/** The map as the page shows it: the screens one code view draws joined as one, with what it works out from them. */
export function mapModel(file: ConstellationMap, chosen: ChosenModules = {}): MapModel {
  const map = oneScreenPerView(file);
  const index = indexMap(map);
  const link = launchLink(map);
  const launchScreen = link === undefined ? undefined : index.byId.get(link.from);
  const launch =
    link === undefined || launchScreen === undefined ? undefined : { screen: launchScreen, link };
  const start = (link === undefined ? undefined : index.byId.get(link.to)) ?? startScreen(map);
  const areas = screenAreas(index, start, launch?.screen);
  const modules = screenModules(map.screens, chosen, areas);
  return {
    ...index,
    launch,
    start,
    order: inVisitOrder(index, launch?.screen ?? start),
    areas,
    modules,
    moduleNames: [...new Set(modules.values())].sort((a, b) => a.localeCompare(b)),
    ...mapPaths(index, start),
  };
}

/** Each screen's module, by its id: the one a person chose, else its area; a screen in neither has none. */
function screenModules(
  screens: readonly Screen[],
  chosen: ChosenModules,
  areas: ReadonlyMap<string, string>,
): Map<string, string> {
  const modules = new Map<string, string>();
  for (const screen of screens) {
    const module = (Object.hasOwn(chosen, screen.id) ? chosen[screen.id] : undefined) ?? areas.get(screen.id);
    if (module !== undefined) modules.set(screen.id, module);
  }
  return modules;
}

/** The screen the map begins with: the launch screen, or else the first screen. */
export const firstShown = (model: MapModel) => model.launch?.screen ?? model.start;
