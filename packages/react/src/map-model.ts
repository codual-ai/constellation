import {
  type ChosenModules,
  type ConstellationMap,
  type Link,
  NO_CHOSEN_MODULES,
  oneScreenPerView,
  type Screen,
  type ScreenNames,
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
  /** Each screen's module, by its id, as a person chose or renamed it; a screen in none has none. */
  modules: ReadonlyMap<string, string>;
  /** Every module a screen is in, in alphabetical order. */
  moduleNames: string[];
  /** Every module a screen can be moved to: those, and the map's own ones its screens have all been moved out of. */
  moduleChoices: string[];
}

/** What a person chose for the map's screens, kept in files beside it. */
export interface MapChoices {
  modules?: ChosenModules;
  names?: ScreenNames;
}

/** The map as the page shows it: the screens one code view draws joined as one, with what it works out from them. */
export function mapModel(
  file: ConstellationMap,
  { modules: chosen = NO_CHOSEN_MODULES, names = {} }: MapChoices = {},
): MapModel {
  const unnamed = oneScreenPerView(file);
  const map = { ...unnamed, screens: unnamed.screens.map((screen) => named(screen, names)) };
  const index = indexMap(map);
  const link = launchLink(map);
  const launchScreen = link === undefined ? undefined : index.byId.get(link.from);
  const launch =
    link === undefined || launchScreen === undefined ? undefined : { screen: launchScreen, link };
  const start = (link === undefined ? undefined : index.byId.get(link.to)) ?? startScreen(map);
  // By the screens' own names, so a module keeps its name when the screen it's called after is renamed.
  const areas = screenAreas(indexMap(unnamed), start, launch?.screen);
  const modules = screenModules(map.screens, chosen, areas);
  return {
    ...index,
    launch,
    start,
    order: inVisitOrder(index, launch?.screen ?? start),
    areas,
    modules,
    moduleNames: uniqueSorted(modules.values()),
    moduleChoices: uniqueSorted([
      ...modules.values(),
      ...[...areas.values()].map((area) => areaName(area, chosen)),
    ]),
    ...mapPaths(index, start),
  };
}

/** The screen under the name a person gave it, which stands in for the one the exploring agent did. */
function named(screen: Screen, names: ScreenNames): Screen {
  const name = ownValue(names, screen.id);
  return name === undefined ? screen : { ...screen, purpose: name };
}

/** Each screen's module, by its id: the one a person chose, else its area, by the name a person gave that. */
function screenModules(
  screens: readonly Screen[],
  chosen: ChosenModules,
  areas: ReadonlyMap<string, string>,
): Map<string, string> {
  const modules = new Map<string, string>();
  for (const { id } of screens) {
    const area = areas.get(id);
    const module = ownValue(chosen.modules, id) ?? (area === undefined ? undefined : areaName(area, chosen));
    if (module !== undefined) modules.set(id, module);
  }
  return modules;
}

/** An area's name as a module: the one a person gave it, else its own. */
const areaName = (area: string, { renamed }: ChosenModules): string => ownValue(renamed, area) ?? area;

const uniqueSorted = (names: Iterable<string>): string[] =>
  [...new Set(names)].sort((a, b) => a.localeCompare(b));

/** The value under `key`, and never one every object has, such as `constructor`. */
const ownValue = (values: Readonly<Record<string, string>>, key: string): string | undefined =>
  Object.hasOwn(values, key) ? values[key] : undefined;

/** The screen the map begins with: the launch screen, or else the first screen. */
export const firstShown = (model: MapModel) => model.launch?.screen ?? model.start;
