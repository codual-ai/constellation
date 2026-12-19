// Constellation's map views for React apps that show a project's map themselves, such as the Codual desktop app:
// the gallery of screens, the paths, the map and a screen's panel. Wrap them in a `MapSetupProvider`, which says
// where pictures load from and starts the map's layout engine (from the `elkjs` package, best in a worker). Import
// "@codual/constellation/react/styles.css" from a Tailwind CSS v4 stylesheet too; that file lists the theme
// variables the views use.

export { type ConstellationMap, type Screen, screenLabel } from "@codual/constellation-core";
export {
  Gallery,
  type MapChoices,
  type MapModel,
  type MapSetup,
  MapSetupProvider,
  mapModel,
  PathList,
  PathMap,
  type ScreenAction,
  ScreenPanel,
} from "@codual/constellation-react";
