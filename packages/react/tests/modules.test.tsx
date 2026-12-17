import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Gallery } from "../src/gallery.js";
import { mapModel } from "../src/map-model.js";
import { ScreenPanel } from "../src/screen-panel.js";
import { sampleMap } from "./helpers/maps.js";
import { testSetup, withSetup } from "./helpers/setup.js";

describe("modules", () => {
  it("takes a person's choice over the area the map works out, and lists every module once", () => {
    const worked = mapModel(sampleMap());
    const chosen = mapModel(sampleMap(), { detail: "Reading" });
    expect(worked.modules.get("detail")).toBe("List");
    expect(chosen.modules.get("detail")).toBe("Reading");
    expect(chosen.moduleNames).toContain("Reading");
    expect(new Set(chosen.moduleNames).size).toBe(chosen.moduleNames.length);
  });

  it("shows only one module's screens in the gallery, and no paths", () => {
    const model = mapModel(sampleMap());
    render(
      <Gallery model={model} selectedId={undefined} onShowPath={vi.fn()} onSelect={vi.fn()} module="List" />,
      {
        wrapper: withSetup(),
      },
    );
    const tiles = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(tiles.length).toBe([...model.modules.values()].filter((module) => module === "List").length);
    expect(screen.queryByRole("heading", { name: "Paths" })).toBeNull();
  });

  it("lets a person choose a screen's module, or name a new one, when the app can save it", async () => {
    const setModule = vi.fn();
    const onClose = vi.fn();
    const map = sampleMap();
    const shown = map.screens.find((each) => each.id === "detail")!;
    render(<ScreenPanel model={mapModel(map)} screen={shown} onSelect={vi.fn()} onClose={onClose} />, {
      wrapper: withSetup({ ...testSetup(), setModule }),
    });
    await userEvent.click(screen.getByRole("button", { name: "Module: List" }));
    expect(screen.queryByRole("menuitem", { name: "Unknown" })).toBeNull();
    await userEvent.click(screen.getByRole("menuitem", { name: "Home" }));
    expect(setModule).toHaveBeenLastCalledWith("detail", "Home");
    expect(screen.queryByRole("menu")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Module: List" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Module: List" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "New module…" }));
    await userEvent.type(screen.getByRole("textbox", { name: "New module's name" }), "Reading{Enter}");
    expect(setModule).toHaveBeenLastCalledWith("detail", "Reading");
  });
});
