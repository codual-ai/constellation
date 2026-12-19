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
    const chosen = mapModel(sampleMap(), { modules: { modules: { detail: "Reading" }, renamed: {} } });
    expect(worked.modules.get("detail")).toBe("List");
    expect(chosen.modules.get("detail")).toBe("Reading");
    expect(chosen.moduleNames).toContain("Reading");
    expect(new Set(chosen.moduleNames).size).toBe(chosen.moduleNames.length);
  });

  it("shows a renamed module for every screen in it", () => {
    const model = mapModel(sampleMap(), { modules: { modules: {}, renamed: { List: "Reading" } } });
    expect(model.modules.get("list")).toBe("Reading");
    expect(model.modules.get("detail")).toBe("Reading");
    expect(model.moduleNames).not.toContain("List");
  });

  it("still offers a module once its only screen has moved out, under its new name if it has one", () => {
    const moved = { modules: { settings: "Home" }, renamed: {} };
    expect(mapModel(sampleMap(), { modules: moved }).moduleNames).not.toContain("Settings");
    expect(mapModel(sampleMap(), { modules: moved }).moduleChoices).toContain("Settings");
    const renamed = mapModel(sampleMap(), { modules: { ...moved, renamed: { Settings: "Options" } } });
    expect(renamed.moduleChoices).toContain("Options");
    expect(renamed.moduleChoices).not.toContain("Settings");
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

  it("renames the screen's module from its menu, when the app can save it", async () => {
    const renameModule = vi.fn();
    const map = sampleMap();
    const shown = map.screens.find((each) => each.id === "detail")!;
    render(<ScreenPanel model={mapModel(map)} screen={shown} onSelect={vi.fn()} onClose={vi.fn()} />, {
      wrapper: withSetup({ ...testSetup(), setModule: vi.fn(), renameModule }),
    });
    await userEvent.click(screen.getByRole("button", { name: "Module: List" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Rename “List”…" }));
    expect(screen.getByRole("textbox", { name: "Module's name" })).toHaveValue("List");
    await userEvent.keyboard("Reading{Enter}");
    expect(renameModule).toHaveBeenCalledExactlyOnceWith("List", "Reading");
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Module: List" })).toHaveFocus();
  });

  it("renames the module it was asked to, even if the screen moves to another meanwhile", async () => {
    const renameModule = vi.fn();
    const panel = (modules: Record<string, string>) => {
      const model = mapModel(sampleMap(), { modules: { modules, renamed: {} } });
      return (
        <ScreenPanel model={model} screen={model.byId.get("detail")!} onSelect={vi.fn()} onClose={vi.fn()} />
      );
    };
    const { rerender } = render(panel({}), {
      wrapper: withSetup({ ...testSetup(), setModule: vi.fn(), renameModule }),
    });
    const startRenaming = async (module: string) => {
      await userEvent.click(screen.getByRole("button", { name: `Module: ${module}` }));
      await userEvent.click(screen.getByRole("menuitem", { name: `Rename “${module}”…` }));
    };
    await startRenaming("List");
    rerender(panel({ detail: "Home" }));
    await userEvent.tab();
    expect(renameModule).not.toHaveBeenCalled();
    rerender(panel({}));
    await startRenaming("List");
    rerender(panel({ detail: "Home" }));
    await userEvent.keyboard("Reading{Enter}");
    expect(renameModule).toHaveBeenCalledExactlyOnceWith("List", "Reading");
  });
});
