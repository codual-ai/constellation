import { screenLabel } from "@codual/constellation-core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Gallery } from "../src/gallery.js";
import { mapModel } from "../src/map-model.js";
import { ScreenPanel } from "../src/screen-panel.js";
import { shownScreens } from "../src/search.js";
import { sampleMap } from "./helpers/maps.js";
import { testSetup, withSetup } from "./helpers/setup.js";

const model = mapModel(sampleMap());
const nameField = () => screen.getByRole("textbox", { name: "Screen's name" });

function showGallery({ canRename = true } = {}) {
  const renameScreen = vi.fn();
  const onSelect = vi.fn();
  render(<Gallery model={model} selectedId={undefined} onShowPath={vi.fn()} onSelect={onSelect} />, {
    wrapper: withSetup({ ...testSetup(), ...(canRename && { renameScreen }) }),
  });
  // The first is its tile; a path through it has a button of the same name further down.
  const [tile] = screen.getAllByRole("button", { name: "Detail" });
  return { renameScreen, onSelect, tile: tile! };
}

const rightClick = (target: HTMLElement) => userEvent.pointer({ keys: "[MouseRight]", target });

async function startRenaming(tile: HTMLElement) {
  await rightClick(tile);
  await userEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
}

describe("a renamed screen", () => {
  const renamed = mapModel(sampleMap(), { names: { list: "Reading list" } });

  it("has its new name wherever it's shown, and is found by it", () => {
    expect(screenLabel(renamed.byId.get("list")!)).toBe("Reading list");
    expect(shownScreens(renamed, undefined, "reading").map((each) => each.id)).toContain("list");
  });

  it("leaves the module called after it as it was", () => {
    expect(renamed.modules.get("detail")).toBe("List");
  });
});

describe("renaming a screen in the gallery", () => {
  it("is in the menu a right-click opens, and saves with Enter", async () => {
    const { renameScreen, onSelect, tile } = showGallery();
    await startRenaming(tile);
    expect(nameField()).toHaveFocus();
    await userEvent.keyboard("Article{Enter}");
    expect(renameScreen).toHaveBeenCalledExactlyOnceWith("detail", "Article");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(tile).toHaveFocus();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("saves when the field is left, and not with Escape or the same name", async () => {
    const { renameScreen, tile } = showGallery();
    await startRenaming(tile);
    await userEvent.keyboard("Article{Escape}");
    await startRenaming(tile);
    await userEvent.keyboard("{Enter}");
    expect(renameScreen).not.toHaveBeenCalled();
    await startRenaming(tile);
    await userEvent.keyboard("Article");
    await userEvent.click(document.body);
    expect(renameScreen).toHaveBeenCalledExactlyOnceWith("detail", "Article");
  });

  it("gives the screen its own name back when left empty", async () => {
    const { renameScreen, tile } = showGallery();
    await startRenaming(tile);
    await userEvent.keyboard("{Delete}{Enter}");
    expect(renameScreen).toHaveBeenCalledExactlyOnceWith("detail", undefined);
  });

  it("closes the menu with Escape, Tab, or a click on the tile", async () => {
    const { onSelect, tile } = showGallery();
    await rightClick(tile);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    await rightClick(tile);
    await userEvent.tab();
    expect(screen.queryByRole("menu")).toBeNull();
    await rightClick(tile);
    await userEvent.click(tile);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it("has no menu when the app can't save a name", async () => {
    const { tile } = showGallery({ canRename: false });
    await rightClick(tile);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("renaming a screen in its panel", () => {
  it("is the pencil beside its name; Escape leaves the panel open", async () => {
    const renameScreen = vi.fn();
    const onClose = vi.fn();
    render(
      <ScreenPanel model={model} screen={model.byId.get("detail")!} onSelect={vi.fn()} onClose={onClose} />,
      { wrapper: withSetup({ ...testSetup(), renameScreen }) },
    );
    await userEvent.click(screen.getByRole("button", { name: "Rename screen" }));
    await userEvent.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Rename screen" }));
    await userEvent.keyboard("Article{Enter}");
    expect(renameScreen).toHaveBeenCalledExactlyOnceWith("detail", "Article");
    expect(screen.getByRole("heading", { name: "Detail" })).toHaveFocus();
  });
});
