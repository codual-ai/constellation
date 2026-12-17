import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Gallery } from "../src/gallery.js";
import { mapModel } from "../src/map-model.js";
import { sampleMap } from "./helpers/maps.js";
import { testSetup, withSetup } from "./helpers/setup.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Gallery", () => {
  it("opens a screen from its picture or a path's step, and scrolls to it even when it's already open", async () => {
    const scrolled = vi.fn();
    Element.prototype.scrollIntoView = scrolled;
    const model = mapModel(sampleMap());
    const first = model.order[0]!;
    const onSelect = vi.fn();
    render(<Gallery model={model} selectedId={first.id} onShowPath={vi.fn()} onSelect={onSelect} />, {
      wrapper: withSetup(),
    });
    scrolled.mockClear();
    const path = screen.getAllByRole("article")[0]!;
    const step = within(path).getAllByRole("button")[0]!;
    await userEvent.click(step);
    expect(onSelect).toHaveBeenLastCalledWith(model.paths[0]!.screens[0]!.id);
    expect(scrolled).toHaveBeenCalled();
  });

  it("asks the app's setup for each picture, even a setup that's a class", () => {
    class Pictures {
      readonly base = "app://map/";
      pictureUrl(image: string) {
        return `${this.base}${image}`;
      }
      startLayoutEngine = testSetup().startLayoutEngine;
    }
    const model = mapModel(sampleMap());
    render(<Gallery model={model} selectedId={undefined} onShowPath={vi.fn()} onSelect={vi.fn()} />, {
      wrapper: withSetup(new Pictures()),
    });
    expect(screen.getAllByRole("img")[0]?.getAttribute("src")).toMatch(/^app:\/\/map\/images\//);
  });
});
