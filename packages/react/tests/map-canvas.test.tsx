import { render, screen, waitFor } from "@testing-library/react";
import ELK from "elkjs/lib/elk.bundled.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MapCanvas } from "../src/map-canvas.js";
import { mapModel } from "../src/map-model.js";
import { sampleMap, withLaunchScreen } from "./helpers/maps.js";
import { slowLayoutEngine, testSetup, withSetup } from "./helpers/setup.js";

/** Engines started so far; their layouts never finish, as with a large map. */
const engines: ReturnType<typeof slowLayoutEngine>[] = [];
const wrapper = withSetup(
  testSetup(() => {
    const engine = slowLayoutEngine();
    engines.push(engine);
    return engine;
  }),
);

const canvas = (model = mapModel(sampleMap())) => (
  <MapCanvas model={model} highlight={undefined} selectedId={undefined} onSelect={vi.fn()} />
);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MapCanvas", () => {
  it("stops its layout's worker when it goes away, and an old one when the map's shape changes", () => {
    engines.length = 0;
    const { rerender, unmount } = render(canvas(), { wrapper });
    expect(screen.getByText("Laying out the map…")).toBeInTheDocument();
    const first = engines.at(-1);
    rerender(canvas(mapModel(withLaunchScreen())));
    expect(first?.terminateWorker).toHaveBeenCalled();
    const second = engines.at(-1);
    expect(second).not.toBe(first);
    unmount();
    expect(second?.terminateWorker).toHaveBeenCalled();
  });

  it("lays the screens out on a grid when the layout engine can't start", async () => {
    vi.stubGlobal("ResizeObserver", NoSizes);
    const broken = withSetup(
      testSetup(() => {
        throw new Error("The worker couldn't load.");
      }),
    );
    render(canvas(), { wrapper: broken });
    expect(await screen.findByText(/shown on a grid/)).toBeInTheDocument();
  });

  it("lays the map out with an engine that has no worker to stop, and goes away cleanly", async () => {
    vi.stubGlobal("ResizeObserver", NoSizes);
    const { unmount } = render(canvas(), { wrapper: withSetup(testSetup(() => new ELK())) });
    await waitFor(() => expect(screen.queryByText("Laying out the map…")).not.toBeInTheDocument());
    expect(screen.queryByText(/shown on a grid/)).not.toBeInTheDocument();
    expect(() => unmount()).not.toThrow();
  });
});

/** The canvas watches its size, which the test page can't measure. */
class NoSizes {
  observe() {}
  unobserve() {}
  disconnect() {}
}
