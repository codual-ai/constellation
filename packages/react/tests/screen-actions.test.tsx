import type { Screen } from "@codual/constellation-core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Gallery } from "../src/gallery.js";
import { mapModel } from "../src/map-model.js";
import type { ScreenAction } from "../src/screen-actions.js";
import { ScreenPanel } from "../src/screen-panel.js";
import { sampleMap } from "./helpers/maps.js";
import { testSetup, withSetup } from "./helpers/setup.js";

/** An app's two actions: opening a screen's code, which only Settings has, and showing it live. */
function appActions(run: (what: string) => void) {
  return (shown: Screen): ScreenAction[] => [
    shown.id === "settings"
      ? { label: "Open in code", icon: null, run: () => run(`code ${shown.id}`) }
      : { label: "Open in code", icon: null, unavailable: "Not found in code" },
    { label: "Open in live app", icon: null, run: () => run(`live ${shown.id}`) },
  ];
}

describe("ScreenActions", () => {
  it("puts the app's actions on each gallery tile, and runs only those that can be done", async () => {
    const run = vi.fn();
    const model = mapModel(sampleMap());
    const onSelect = vi.fn();
    render(<Gallery model={model} selectedId={undefined} onShowPath={vi.fn()} onSelect={onSelect} />, {
      wrapper: withSetup({ ...testSetup(), screenActions: appActions(run) }),
    });
    expect(screen.getAllByRole("button", { name: "Open in live app" })).toHaveLength(model.order.length);
    await userEvent.click(screen.getByRole("button", { name: "Open in code" }));
    expect(run).toHaveBeenCalledWith("code settings");
    await userEvent.click(screen.getAllByRole("button", { name: "Not found in code" })[0]!);
    expect(run).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows them as labeled buttons in a screen's panel, saying why one can't be done", () => {
    const map = sampleMap();
    const shown = map.screens.find((each) => each.id === "home")!;
    render(<ScreenPanel model={mapModel(map)} screen={shown} onSelect={vi.fn()} onClose={vi.fn()} />, {
      wrapper: withSetup({ ...testSetup(), screenActions: appActions(vi.fn()) }),
    });
    expect(screen.getByRole("button", { name: "Open in code" })).toHaveAttribute(
      "title",
      "Not found in code",
    );
    expect(screen.getByRole("button", { name: "Open in live app" })).toBeEnabled();
  });

  it("shows nothing when the app has no actions", () => {
    const model = mapModel(sampleMap());
    render(<Gallery model={model} selectedId={undefined} onShowPath={vi.fn()} onSelect={vi.fn()} />, {
      wrapper: withSetup(),
    });
    expect(screen.queryByRole("button", { name: "Open in live app" })).toBeNull();
  });
});
