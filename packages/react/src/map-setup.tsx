import type { Screen } from "@codual/constellation-core";
import type { ELK } from "elkjs/lib/elk-api.js";
import { createContext, type ReactNode, useContext } from "react";
import type { ScreenAction } from "./screen-actions.js";

/** What the views need from the app that shows them. */
export interface MapSetup {
  /** The address to load a picture of the map from, given its path in the map, such as `images/<sha-256>.webp`. */
  pictureUrl(image: string): string;
  /**
   * A new layout engine for the map, best in a worker of its own so a large map never freezes the page. Each layout
   * starts one and stops it when done or no longer wanted. Keep it the same function between renders, such as one in
   * a constant: a new one lays the map out again.
   */
  startLayoutEngine(): ELK;
  /** What the app can do with a screen, shown on its gallery tile and in its panel; nothing when left out. */
  screenActions?(screen: Screen): readonly ScreenAction[];
  /** Saves the module a person chose for a screen; left out, modules can't be chosen. */
  setModule?(screenId: string, module: string): void;
  /** Saves a module's new name, for every screen in it, from the menu `setModule` adds; left out, they can't be renamed. */
  renameModule?(module: string, name: string): void;
  /** Saves the name a person gave a screen, or takes it away when undefined; left out, screens can't be renamed. */
  renameScreen?(screenId: string, name: string | undefined): void;
}

const MapSetupContext = createContext<MapSetup | undefined>(undefined);

/** Gives the views inside it what they need from the app showing them. */
export function MapSetupProvider({ setup, children }: { setup: MapSetup; children: ReactNode }) {
  return <MapSetupContext value={setup}>{children}</MapSetupContext>;
}

export function useMapSetup(): MapSetup {
  const setup = useContext(MapSetupContext);
  if (setup === undefined) throw new Error("Constellation's map views need a MapSetupProvider around them.");
  return setup;
}
