import type { Source, UnreachedView } from "@codual/constellation-core";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Gallery } from "../src/gallery.js";
import { mapModel } from "../src/map-model.js";
import { PathList } from "../src/map-view.js";
import { shownPaths, shownScreens, shownUnreached } from "../src/search.js";
import { checkedMap, sampleMap } from "./helpers/maps.js";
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
    expect(
      screen.getByText(new RegExp(`(1 screen matches|screens match) “${name.toUpperCase()}”`)),
    ).toBeInTheDocument();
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

const notReached = (view: string, file: string, line = 12): UnreachedView => ({
  view,
  source: { file, line },
  openedFrom: [],
});

describe("shownUnreached", () => {
  const unreached = [
    notReached("WMFActivityTabView", "App/Activity/WMFActivityTabView.swift"),
    notReached("WMFDonateFormView", "App/Payments/Checkout.swift"),
    notReached("WMFAnalyticsInspector", "App/Debug/WMFAnalyticsInspector.swift"),
  ];
  const matched = (query: string) => shownUnreached(unreached, query).map((each) => each.view.view);

  it("matches by every word of the name people read, the view or the file, in any case", () => {
    expect(matched("activity TAB")).toEqual(["WMFActivityTabView"]);
    expect(matched("wmfdonate")).toEqual(["WMFDonateFormView"]);
    expect(matched("debug/")).toEqual(["WMFAnalyticsInspector"]);
    expect(matched("view")).toEqual(["WMFActivityTabView", "WMFDonateFormView"]);
    expect(matched("donate checkout")).toEqual(["WMFDonateFormView"]);
    expect(matched("checkout")).toEqual(["WMFDonateFormView"]);
    expect(matched("activity donate")).toEqual([]);
  });

  it("names each screen as the whole list does, and finds nothing for an empty search", () => {
    expect(shownUnreached(unreached, "donate").map((each) => each.title)).toEqual(["Donate form"]);
    expect(shownUnreached(unreached, "  ")).toEqual([]);
  });
});

describe("Gallery's screens not found yet", () => {
  const renderSearch = (query: string, onOpenCode?: (source: Source) => void, module?: string) =>
    render(
      <Gallery
        model={mapModel(checkedMap())}
        module={module}
        selectedId={undefined}
        onShowPath={vi.fn()}
        onSelect={vi.fn()}
        query={query}
        onOpenCode={onOpenCode}
      />,
      { wrapper: withSetup() },
    );

  it("lists the ones a search matches, says when only they match, and opens their code", async () => {
    const onOpenCode = vi.fn();
    renderSearch("about", onOpenCode);
    expect(
      screen.getByText("No screens on the map match “about”, but some not found yet do."),
    ).toBeInTheDocument();
    const section = screen.getByRole("region", { name: "Not found yet · 1 match" });
    expect(within(section).getByText("AboutScreen.swift:4")).toBeInTheDocument();
    await userEvent.click(
      within(section).getByRole("button", { name: "Open code for About screen, App/AboutScreen.swift:4" }),
    );
    expect(onOpenCode).toHaveBeenCalledWith({ file: "App/AboutScreen.swift", line: 4 });
  });

  it("has no button to open code when the app can't, and no section when none match", () => {
    const { unmount } = renderSearch("about");
    expect(screen.queryByRole("button", { name: /Open code/ })).not.toBeInTheDocument();
    unmount();
    renderSearch("home");
    expect(screen.getByText("1 screen matches “home”")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /Not found yet/ })).not.toBeInTheDocument();
  });

  it("lists them under screens on the map that match too, and not within a module", () => {
    const { unmount } = renderSearch("s");
    expect(screen.getByText("2 screens match “s”")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Not found yet · 1 match" })).toBeInTheDocument();
    unmount();
    renderSearch("about", undefined, "Settings");
    expect(screen.queryByRole("region", { name: /Not found yet/ })).not.toBeInTheDocument();
  });

  it("keeps each row its own when two screens share a file and line", () => {
    const at = (view: string, line: number) => notReached(view, "App/Main.swift", line);
    const base = checkedMap();
    const model = mapModel({
      ...base,
      code: { views: 3, unreached: [at("HelloView", 1), at("HelpView", 1), at("HomeView", 2)] },
    });
    const gallery = (query: string) => (
      <Gallery model={model} selectedId={undefined} onShowPath={vi.fn()} onSelect={vi.fn()} query={query} />
    );
    const { rerender } = render(gallery("h"), { wrapper: withSetup() });
    rerender(gallery("hom"));
    const section = screen.getByRole("region", { name: "Not found yet · 1 match" });
    expect(
      within(section)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual(["HomeMain.swift:2"]);
  });
});
