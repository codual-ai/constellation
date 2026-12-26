import { writeFile } from "node:fs/promises";
import type { ControllerName } from "@codual/constellation-core";
import type { ScreenElement } from "@codual/runner";
import type { ExploredApp } from "../../src/exploration.js";
import { element } from "./elements.js";
import { pictureOf } from "./fake-app.js";

// Screens shaped like those a real reading app showed on the simulator: one search screen in several modes, articles
// drawn by one class, a map with a filter panel and a sign-in panel, a web view showing two pages, and one class
// showing a dashboard without bars, an account screen and its sign-in form.

const WIDTH = 400;
const HEIGHT = 800;
const TABS = ["Home", "Places", "Search"];

const app = (...children: ScreenElement[]) => [
  element("application", "Reader", { frame: [0, 0, WIDTH, HEIGHT], children }),
];

/**
 * A navigation bar as the simulator describes it: its title as its id, shown as text unless `isTitleShown` is false
 * (a view stands in its place, or the title is hidden), and a way back titled `backTitle`, by the screen before.
 */
const navigationBar = (
  title: string,
  buttons: readonly string[],
  { backTitle, isTitleShown = true }: { backTitle?: string; isTitleShown?: boolean } = {},
) =>
  element("navigationBar", undefined, {
    id: title,
    frame: [0, 40, WIDTH, 50],
    children: [
      ...(backTitle === undefined ? [] : [backButton(backTitle)]),
      ...(isTitleShown ? [element("text", title, { frame: [150, 50, 100, 30] })] : []),
      ...buttons.map((id, index) =>
        element("button", undefined, { id, frame: [300 + index * 30, 50, 30, 30] }),
      ),
    ],
  });

const backButton = (title: string) =>
  element("button", title, {
    id: "BackButton",
    frame: [8, 50, 60, 30],
    children: [element("text", title, { frame: [30, 50, 40, 30] })],
  });

const tabBar = () =>
  element("tabBar", "Tab Bar", {
    frame: [0, 740, WIDTH, 60],
    children: TABS.map((tab, index) =>
      element("button", tab, { id: `Root Tab ${tab} Button`, frame: [index * 130, 740, 130, 60] }),
    ),
  });

const searchField = (label = "Search") =>
  element("searchField", label, { id: "Search Field", frame: [20, 100, 360, 36] });
const row = (label: string, id?: string) =>
  element("button", label, { ...(id === undefined ? {} : { id }), frame: [20, 160, 360, 44] });
const heading = (label: string) => element("text", label, { frame: [20, 300, 360, 40] });
const link = (label: string) => element("link", label, { frame: [20, 400, 100, 20] });

const dailyGame = (date: string) =>
  app(navigationBar(date, ["Cancel"]), element("button", "Play today's game", { frame: [20, 300, 360, 44] }));

const listDetail = (name: string) =>
  app(
    navigationBar(name, ["Edit"], { backTitle: "Lists" }),
    element("textField", "Title", { value: name, frame: [20, 100, 360, 36] }),
    row("Bread"),
  );

export const READER_SCREENS = {
  search: app(
    navigationBar("Search", ["profile-button", "Tabs Button"]),
    searchField(),
    element("text", "Recently searched", { id: "recent-title", frame: [20, 140, 200, 20] }),
    row("Penguin, Family of aquatic flightless birds"),
    row("Moons of Saturn, Natural satellites of the planet Saturn"),
    tabBar(),
  ),
  "search-typing": app(
    navigationBar("Search", ["Close"]),
    searchField(),
    element("button", "Clear text", { frame: [350, 100, 30, 36] }),
  ),
  // A saved-articles screen, whose title isn't its code's name, and the same while searching.
  saved: app(navigationBar("Saved", ["Edit"]), searchField("Search saved"), row("Penguin")),
  "saved-searching": app(
    navigationBar("Saved", ["Cancel"], { isTitleShown: false }),
    searchField("Search saved"),
  ),
  // A saved article the same code pushes on top, its bar showing no title.
  "saved-item": app(
    navigationBar("Saved", ["Share"], { backTitle: "Saved", isTitleShown: false }),
    heading("Penguin"),
  ),
  // Searching hides the bar's title.
  "search-active": app(
    navigationBar("Search", ["Close"], { isTitleShown: false }),
    searchField(),
    element("text", "Recently searched", { id: "recent-title", frame: [20, 140, 200, 20] }),
  ),
  "search-results": app(
    navigationBar("Search", ["Close"]),
    searchField(),
    row("Keith Moon", "Search Result Keith Moon"),
    row("Moon landing", "Search Result Moon landing"),
  ),
  "search-settings": app(
    navigationBar("Search", [], { backTitle: "Back" }),
    element("switch", "Open app on Search tab", { frame: [20, 160, 360, 44] }),
  ),
  "article-penguin": app(
    navigationBar("Penguin", ["Article Search Button", "Tabs Button"], {
      backTitle: "Back",
      isTitleShown: false,
    }),
    heading("Penguin"),
    link("flightless"),
    link("sea birds"),
  ),
  "article-from-home": app(
    navigationBar("Barred owl", ["Article Home Button", "Article Search Button", "Tabs Button"], {
      isTitleShown: false,
    }),
    element("image", "Reader, return to Home", { frame: [150, 50, 40, 30] }),
    element("text", "Barred owl", { frame: [20, 300, 360, 40] }),
    link("owls"),
  ),
  "article-finding": app(
    navigationBar("Penguin", ["Find Previous Button", "Find Next Button", "Find Clear Button"], {
      backTitle: "Back",
      isTitleShown: false,
    }),
    element("textField", "Find in page", { id: "Find In Page Field", frame: [20, 100, 300, 36] }),
    heading("Penguin"),
    link("flightless"),
  ),
  "article-moons": app(
    // Its title shown in the bar too, which the page's heading repeats.
    navigationBar("Moons of Saturn", ["Article Search Button", "Tabs Button"], { backTitle: "Back" }),
    heading("Moons of Saturn"),
    link("Titan"),
  ),
  places: app(
    navigationBar("Places", ["profile-button", "Tabs Button"]),
    searchField("Search Places"),
    element("button", "Filter", { frame: [340, 140, 40, 30] }),
    tabBar(),
  ),
  "places-filter": app(
    element("text", "Filter articles", { frame: [120, 60, 160, 30] }),
    element("button", "Top read articles", { frame: [100, 100, 200, 44] }),
    element("button", "Saved articles", { frame: [100, 150, 200, 44] }),
  ),
  "places-sign-in": app(
    element("text", "Sign in to save places", { frame: [60, 60, 280, 30] }),
    element("secureTextField", "Password", { frame: [60, 100, 280, 40] }),
  ),
  account: app(navigationBar("Account", []), element("button", "Settings", { frame: [20, 160, 360, 44] })),
  "account-sign-in": app(
    navigationBar("Account", []),
    element("secureTextField", "Password", { frame: [20, 160, 360, 44] }),
  ),
  "account-loading": app(navigationBar("Account", [], { isTitleShown: false })),
  dashboard: app(heading("Dashboard"), element("button", "Account", { frame: [20, 160, 360, 44] })),
  "help-page": app(navigationBar("Help", ["Cancel"]), heading("How insights work")),
  "file-page": app(navigationBar("File", ["Share"], { backTitle: "Back" }), heading("Penguin.jpg")),
  // The bar's id names the article while a view stands in for its title and the page is still loading.
  "article-loading": app(
    navigationBar("Little Rock, Arkansas", ["Article Home Button", "Article Search Button", "Tabs Button"], {
      backTitle: "Home",
      isTitleShown: false,
    }),
  ),
  // A daily game titled by the day's date.
  "daily-game": dailyGame("December 25, 2026"),
  "daily-game-new-year": dailyGame("January 1, 2027"),
  // Lists someone made, each titled by its name, which a field on the screen lets them change.
  "all-lists": app(navigationBar("Lists", ["Add"]), row("Groceries"), row("Holiday")),
  "list-groceries": listDetail("Groceries"),
  "list-holiday": listDetail("Holiday"),
  // A hidden title leaves the bar the way back's title as its id.
  "revision-diff": app(
    navigationBar("Home", ["Next Revision", "Previous Revision"], { backTitle: "Home", isTitleShown: false }),
    element("text", "COMPARE REVISIONS", { frame: [20, 100, 300, 20] }),
    heading("Barred owl"),
  ),
} satisfies Record<string, ScreenElement[]>;

export type ReaderScreen = keyof typeof READER_SCREENS;

const controller = (name: string): ControllerName => ({ kind: "viewController", module: "Reader", name });

/** The code that shows each screen, as the running app names it. */
export const READER_CODE: Readonly<Record<ReaderScreen, ControllerName>> = {
  search: controller("SearchViewController"),
  "search-typing": controller("SearchViewController"),
  "search-results": controller("SearchViewController"),
  "search-active": controller("SearchViewController"),
  saved: controller("BookmarksViewController"),
  "saved-searching": controller("BookmarksViewController"),
  "saved-item": controller("BookmarksViewController"),
  "search-settings": { kind: "swiftUIView", module: "Reader", name: "SearchSettingsView" },
  "article-penguin": controller("ArticleViewController"),
  "article-moons": controller("ArticleViewController"),
  "article-from-home": controller("ArticleViewController"),
  "article-finding": controller("ArticleViewController"),
  places: controller("PlacesViewController"),
  "places-filter": controller("PlacesViewController"),
  "places-sign-in": controller("PlacesViewController"),
  account: controller("AccountViewController"),
  "account-sign-in": controller("AccountViewController"),
  dashboard: controller("AccountViewController"),
  "account-loading": controller("AccountViewController"),
  "help-page": controller("WebViewController"),
  "file-page": controller("WebViewController"),
  "article-loading": controller("ArticleViewController"),
  "revision-diff": controller("DiffContainerViewController"),
  "daily-game": controller("DailyGameViewController"),
  "daily-game-new-year": controller("DailyGameViewController"),
  "all-lists": controller("ListDetailViewController"),
  "list-groceries": controller("ListDetailViewController"),
  "list-holiday": controller("ListDetailViewController"),
};

/** An app that shows whichever reader screen the test sets, and says which code shows it. */
export function readerApp(start: ReaderScreen): ExploredApp & {
  show(name: ReaderScreen): void;
  askController(): Promise<ControllerName>;
} {
  let showing = start;
  return {
    show: (name) => {
      showing = name;
    },
    askController: async () => READER_CODE[showing],
    launchScreenshot: undefined,
    describeScreen: async () => READER_SCREENS[showing],
    screenshot: async (file) => writeFile(file, await pictureOf(showing)),
    tap: async () => undefined,
    swipe: async () => undefined,
    typeText: async () => undefined,
  };
}
