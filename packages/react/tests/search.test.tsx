import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Gallery } from "../src/gallery.js";
import { mapModel } from "../src/map-model.js";
import { PathList } from "../src/map-view.js";
import { shownPaths, shownScreens } from "../src/search.js";
import { sampleMap } from "./helpers/maps.js";
import { withSetup } from "./helpers/setup.js";

describe("search", () => {
  it("shows only the screens and paths a query matches, by name, in any case", () => {
    const model = mapModel(sampleMap());
    const name = model.order[1]!.name!;
    const { unmount } = render(
      <Gallery
        model={model}
        selectedId={undefined}
        onShowPath={vi.fn()}
        onSelect={vi.fn()}
        query={name.toUpperCase()}
      />,
      { wrapper: withSetup() },
    );
    expect(screen.getByText(new RegExp(`match “${name.toUpperCase()}”`))).toBeInTheDocument();
    const tiles = within(screen.getAllByRole("list")[0]!).getAllByRole("listitem");
    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles.length).toBeLessThan(model.order.length);
    unmount();
    render(
      <PathList model={model} pathId={undefined} onPathChange={vi.fn()} query="nothing matches this" />,
      {
        wrapper: withSetup(),
      },
    );
    expect(
      screen.getByText("No paths go through a screen matching “nothing matches this”."),
    ).toBeInTheDocument();
  });
});

describe("shownScreens and shownPaths", () => {
  it("match by every word of a screen's name or module, and keep only paths through a match", () => {
    const model = mapModel(sampleMap(), { modules: { modules: { detail: "Reading room" }, renamed: {} } });
    expect(shownScreens(model, undefined, "reading ROOM").map((each) => each.id)).toEqual(["detail"]);
    expect(shownScreens(model, undefined, "reading kitchen")).toEqual([]);
    const through = shownPaths(model, "reading room");
    expect(through.length).toBeGreaterThan(0);
    for (const path of through) expect(path.screens.map((each) => each.id)).toContain("detail");
    const without = model.paths.filter((path) => !path.screens.some((each) => each.id === "detail"));
    for (const path of without) expect(through).not.toContain(path);
    expect(shownPaths(model, "  ")).toBe(model.paths);
  });
});
