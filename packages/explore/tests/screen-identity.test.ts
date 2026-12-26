import type { ScreenElement } from "@codual/runner";
import { describe, expect, it } from "vitest";
import { screenFingerprint } from "../src/fingerprint.js";
import { fixedTitle, isPanelOver, screenId } from "../src/screen-identity.js";
import { element } from "./helpers/elements.js";
import { READER_CODE, READER_SCREENS, type ReaderScreen } from "./helpers/reader-app.js";

const idOf = (name: ReaderScreen) => screenId(READER_SCREENS[name], READER_CODE[name]);
const look = (name: ReaderScreen) => ({ elements: READER_SCREENS[name], code: READER_CODE[name] });
const beneath = (name: ReaderScreen) => ({ code: READER_CODE[name], hasBars: true });

describe("screenId", () => {
  it("is one screen for one code and title, whatever its rows, results or search mode", () => {
    expect(idOf("search-typing")).toBe(idOf("search"));
    expect(idOf("search-results")).toBe(idOf("search"));
  });

  it("is one screen for every article one code draws, since a title the content repeats is content", () => {
    expect(idOf("article-moons")).toBe(idOf("article-penguin"));
  });

  it("is one screen for every article even when the bar's id names it, since the bar doesn't show it", () => {
    expect(idOf("article-loading")).toBe(idOf("article-penguin"));
  });

  it("reads the title a bar shows even under an id the app gave the bar, and not from a button's text", () => {
    const [root] = READER_SCREENS["help-page"];
    if (root === undefined) throw new Error("The help page has a root.");
    const withId = (bar: ScreenElement): ScreenElement =>
      bar.role === "navigationBar"
        ? { ...bar, id: "help-bar" }
        : { ...bar, children: bar.children.map(withId) };
    const helpButton = element("button", "Help", { children: [element("text", "Help")] });
    const relabeled = [{ ...withId(root), children: [...withId(root).children, helpButton] }];
    expect(screenId(relabeled, READER_CODE["help-page"])).not.toBe(idOf("file-page"));
    expect(fixedTitle(relabeled)).toBe("Help");
  });

  it("is one screen whatever a title that is a date says, or whichever thing someone made a title names", () => {
    expect(idOf("daily-game-new-year")).toBe(idOf("daily-game"));
    expect(idOf("list-holiday")).toBe(idOf("list-groceries"));
  });

  it("keeps the title fixed when only a row in a list reads like it", () => {
    const [root] = READER_SCREENS.search;
    if (root === undefined) throw new Error("The search screen has a root.");
    const row = element("cell", undefined, { children: [element("text", "Search")] });
    const withRow = [{ ...root, children: [...root.children, row] }];
    expect(screenId(withRow, READER_CODE.search)).toBe(idOf("search"));
  });

  it("is another screen for the same code with another title, such as one web view's two pages", () => {
    expect(idOf("file-page")).not.toBe(idOf("help-page"));
  });

  it("is another screen for other code with the same title", () => {
    expect(idOf("search-settings")).not.toBe(idOf("search"));
  });

  it("goes by the screen's skeleton when the code isn't known", () => {
    expect(screenId(READER_SCREENS.search, undefined)).toBe(screenFingerprint(READER_SCREENS.search));
  });
});

describe("isPanelOver", () => {
  it("is a panel when the same code shows it without bars over a screen with them", () => {
    expect(isPanelOver(beneath("places"), look("places-filter"))).toBe(true);
  });

  it("is no panel from other code, over a screen without bars, with bars of its own, or without known code", () => {
    expect(isPanelOver(beneath("search"), look("places-filter"))).toBe(false);
    expect(isPanelOver({ ...beneath("places"), hasBars: false }, look("places-filter"))).toBe(false);
    expect(isPanelOver(beneath("search"), look("search-typing"))).toBe(false);
    expect(
      isPanelOver({ code: undefined, hasBars: true }, { ...look("places-filter"), code: undefined }),
    ).toBe(false);
  });
});
