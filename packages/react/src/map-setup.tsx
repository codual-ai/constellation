import type { ELK } from "elkjs/lib/elk-api.js";
import { createContext, type ReactNode, useContext } from "react";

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
