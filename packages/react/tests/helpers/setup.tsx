import type { ELK } from "elkjs/lib/elk-api.js";
import type { ReactNode } from "react";
import { vi } from "vitest";
import { type MapSetup, MapSetupProvider } from "../../src/map-setup.js";

/**
 * A layout engine whose layouts never finish, as with a large map. It has only the two calls the canvas makes, so
 * it stands in for the whole engine.
 */
export const slowLayoutEngine = () =>
  ({ layout: () => new Promise(() => undefined), terminateWorker: vi.fn() }) as unknown as ELK;

/** A setup for tests: pictures under `/map/`, laid out by `startLayoutEngine`. */
export const testSetup = (startLayoutEngine: () => ELK = slowLayoutEngine): MapSetup => ({
  pictureUrl: (image) => `/map/${image}`,
  startLayoutEngine,
});

/** `render`'s wrapper that gives the views `setup`. */
export const withSetup =
  (setup: MapSetup = testSetup()) =>
  ({ children }: { children: ReactNode }) => <MapSetupProvider setup={setup}>{children}</MapSetupProvider>;
