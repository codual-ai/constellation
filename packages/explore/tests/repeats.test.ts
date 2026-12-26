import type { ControllerName } from "@codual/constellation-core";
import { describe, expect, it } from "vitest";
import { Exploration, type ExplorationOptions, type Sighting } from "../src/exploration.js";
import { describeSighting } from "../src/tools.js";
import { NO_WAIT, tempFolder } from "./helpers/fake-app.js";
import { READER_CODE, type ReaderScreen, readerApp } from "./helpers/reader-app.js";
import { type RecordedScreen, recordedApp } from "./helpers/recorded.js";
import { tappable } from "./helpers/tappables.js";

async function reading(start: ReaderScreen, overrides: Partial<ExplorationOptions> = {}) {
  const app = readerApp(start);
  const exploration = new Exploration({
    app,
    appName: "Reader",
    mapFolder: await tempFolder(),
    budget: { maxActions: 50, maxActionsWithoutNewScreen: 10 },
    settle: NO_WAIT,
    askController: app.askController,
    ...overrides,
  });
  const visit = (name: ReaderScreen) => {
    app.show(name);
    return exploration.look();
  };
  return { exploration, visit };
}

describe("Exploration with the code that shows each screen", () => {
  it("saves a screen it already has as a state at most, not as another screen", async () => {
    const { exploration, visit } = await reading("search");
    const first = await exploration.look();
    const typing = await visit("search-typing");
    const results = await visit("search-results");
    expect([typing.view, results.view]).toEqual(["seen before", "seen before"]);
    const { screens } = exploration.map();
    expect(screens.map((screen) => screen.id)).toEqual([first.screen.id]);
    expect(screens[0]?.states.map((state) => state.key)).toEqual([
      'field "searchField:Search Field"; status "Recently searched"',
      'field "searchField:Search Field"',
    ]);
  });

  it("keeps one example of each article one code draws, offering only what the one in view has", async () => {
    const { exploration, visit } = await reading("article-penguin");
    await exploration.look();
    const moons = await visit("article-moons");
    expect(moons.tappables.map((tappable) => tappable.name)).toEqual([
      "Back",
      "Article Search Button",
      "Tabs Button",
      "Titan",
    ]);
    const { screens } = exploration.map();
    expect(screens).toHaveLength(1);
    expect(screens[0]?.name).toBe("Article");
    expect(screens[0]?.states).toHaveLength(1);
  });

  it("names a page by its look where its code's name says nothing in words", async () => {
    for (const name of ["ViewController", "UIViewController"]) {
      const generic: ControllerName = { kind: "viewController", name };
      const { exploration, visit } = await reading("article-loading", { askController: async () => generic });
      await exploration.look();
      await visit("article-from-home");
      expect(exploration.map().screens.map((screen) => screen.name)).toEqual(["Barred owl"]);
    }
  });

  it("names a screen without code by its heading, never by its way back's title", async () => {
    const { exploration } = await reading("article-penguin", { askController: async () => undefined });
    await exploration.look();
    expect(exploration.map().screens.map((screen) => screen.name)).toEqual(["Penguin"]);
  });

  it("names a page under a bar that shows no title by its code, not by the way back's title", async () => {
    const { exploration, visit } = await reading("article-loading");
    await exploration.look();
    await visit("revision-diff");
    const { screens } = exploration.map();
    expect(screens.map((screen) => screen.name)).toEqual(["Article", "Diff container"]);
  });

  it("names a screen titled by a date by its code, since the date names the day, not the screen", async () => {
    const { exploration } = await reading("daily-game");
    await exploration.look();
    expect(exploration.map().screens.map((screen) => screen.name)).toEqual(["Daily game"]);
  });

  it("keeps one screen, named by its code, for things someone made that its title names", async () => {
    const { exploration, visit } = await reading("list-groceries");
    await exploration.look();
    await visit("list-holiday");
    expect(exploration.map().screens.map((screen) => screen.name)).toEqual(["List detail"]);
  });

  it("keeps a screen whose title a mode hides, such as a search under way, as that screen and its name", async () => {
    const { exploration, visit } = await reading("search");
    const first = await exploration.look();
    const searching = await visit("search-active");
    expect(searching.screen.id).toBe(first.screen.id);
    expect(exploration.map().screens.map((screen) => screen.name)).toEqual(["Search"]);
    const saved = await reading("saved");
    await saved.exploration.look();
    await saved.visit("saved-searching");
    await saved.visit("article-penguin");
    await saved.visit("saved-searching");
    const screens = saved.exploration.map().screens;
    expect(screens.map((screen) => screen.name)).toEqual(["Saved", "Article"]);
    expect(screens[0]?.states.map((state) => state.key)).toEqual([
      'field "searchField:Search Field"',
      'title hidden; field "searchField:Search Field"',
    ]);
  });

  it("keeps a page the same code pushes on top, with a way back the screen beneath lacked, apart", async () => {
    const { exploration, visit } = await reading("saved");
    const saved = await exploration.look();
    const item = await visit("saved-item");
    expect(item.screen.id).not.toBe(saved.screen.id);
  });

  it("never takes a page whose bar shows a title, even one that changes, or a sign-in form for such a mode", async () => {
    const lists = await reading("all-lists");
    const all = await lists.exploration.look();
    const groceries = await lists.visit("list-groceries");
    expect(groceries.screen.id).not.toBe(all.screen.id);
    const account = await reading("account-sign-in", {
      user: { signIn: async () => "skip", ask: async () => "" },
    });
    const signIn = await account.exploration.look();
    const loading = await account.visit("account-loading");
    expect(loading.screen.id).not.toBe(signIn.screen.id);
  });

  it("keeps a page under a bar that shows no title apart when it isn't reached from a titled screen of its code", async () => {
    const { exploration, visit } = await reading("search-active");
    const searching = await exploration.look();
    const titled = await visit("search");
    expect(titled.screen.id).not.toBe(searching.screen.id);
  });

  it("keeps one article screen whatever way led there, with finding in the page as its state", async () => {
    const { exploration, visit } = await reading("article-penguin");
    await exploration.look();
    await visit("article-from-home");
    await visit("article-finding");
    const { screens } = exploration.map();
    expect(screens).toHaveLength(1);
    expect(screens[0]?.states.map((state) => state.key)).toEqual([
      "",
      'field "textField:Find In Page Field"',
    ]);
  });

  it("keeps a panel the same code opens as a state of the screen beneath, with what the panel offers", async () => {
    const { exploration, visit } = await reading("places");
    const places = await exploration.look();
    const filter = await visit("places-filter");
    expect(filter.view).toBe("overlay");
    expect(filter.screen.id).toBe(places.screen.id);
    expect(filter.tappables.map((tappable) => tappable.name)).toEqual([
      "Top read articles",
      "Saved articles",
    ]);
    const [screen] = exploration.map().screens;
    expect(screen?.states.map((state) => state.kind)).toEqual(["default", "overlay"]);
  });

  it("keeps a sign-in panel as its own screen, so skipping it leaves the screen beneath to explore", async () => {
    const { exploration, visit } = await reading("places");
    const places = await exploration.look();
    const signIn = await visit("places-sign-in");
    expect(signIn.view).toBe("new");
    expect(signIn.screen.id).not.toBe(places.screen.id);
    expect((await visit("places")).tappables.length).toBeGreaterThan(0);
  });

  it("keeps a sign-in form apart from the screen with its code and title, so skipping it leaves that screen", async () => {
    const { exploration, visit } = await reading("account");
    const account = await exploration.look();
    expect((await visit("account-sign-in")).screen.id).not.toBe(account.screen.id);
    expect((await visit("account")).tappables.map((tappable) => tappable.name)).toEqual(["Settings"]);
  });

  it("knows a screen without bars gone back to, rather than taking it for a panel", async () => {
    const { exploration, visit } = await reading("dashboard");
    const dashboard = await exploration.look();
    await visit("account");
    const back = await visit("dashboard");
    expect(back.view).toBe("seen before");
    expect(back.screen.id).toBe(dashboard.screen.id);
  });

  it("stops exploring once the app is gone", async () => {
    const app = readerApp("places");
    const exploration = new Exploration({
      app: { ...app, tap: () => Promise.reject(new Error("The app is closed.")) },
      appName: "Reader",
      mapFolder: await tempFolder(),
      budget: { maxActions: 50, maxActionsWithoutNewScreen: 10 },
      settle: NO_WAIT,
    });
    await exploration.look();
    await expect(exploration.tap({ element: "Filter" })).rejects.toThrow("The app is closed.");
    expect(await exploration.stopped).toEqual({
      kind: "app-lost",
      error: "app-closed",
      message: "The app is closed.",
    });
  });

  it("asks nothing more of the app once it is gone, whatever steps were waiting", async () => {
    const app = readerApp("places");
    let reads = 0;
    const exploration = new Exploration({
      app: {
        ...app,
        describeScreen: () => {
          reads += 1;
          return Promise.reject(new Error("The UI-test helper didn't answer within 60 s."));
        },
      },
      appName: "Reader",
      mapFolder: await tempFolder(),
      budget: { maxActions: 50, maxActionsWithoutNewScreen: 10 },
      settle: NO_WAIT,
    });
    const looks = await Promise.allSettled([exploration.look(), exploration.look(), exploration.look()]);
    expect(looks.map((look) => look.status)).toEqual(["rejected", "rejected", "rejected"]);
    expect(reads).toBe(1);
  });

  it("keeps two pages of one web view apart when their titles differ", async () => {
    const { exploration, visit } = await reading("help-page");
    await exploration.look();
    await visit("file-page");
    expect(exploration.map().screens.map((screen) => screen.name)).toEqual(["Help", "File"]);
  });

  it("names a screen by its code when another code's screen shows the same title", async () => {
    const { exploration, visit } = await reading("search");
    await exploration.look();
    await visit("search-settings");
    expect(exploration.map().screens.map((screen) => screen.name)).toEqual(["Search", "Search settings"]);
  });
});

describe("Exploration asking the app which code shows each look", () => {
  it("keeps two screens apart that look alike but other code shows", async () => {
    const asked: ControllerName[] = [READER_CODE.search, READER_CODE["search-settings"]];
    const { exploration } = await reading("search-typing", { askController: async () => asked.shift() });
    const first = await exploration.look();
    const second = await exploration.look();
    expect(second.screen.id).not.toBe(first.screen.id);
  });

  it("takes the code last seen with the same look when the app can't say", async () => {
    const asked = [READER_CODE.search, undefined];
    const { exploration } = await reading("search", { askController: async () => asked.shift() });
    const first = await exploration.look();
    const second = await exploration.look();
    expect(second.screen.id).toBe(first.screen.id);
  });
});

describe("Exploration where one code shows screens without bars", () => {
  async function sharingCode(start: RecordedScreen) {
    const app = recordedApp(start);
    const exploration = new Exploration({
      app,
      appName: "Cards",
      mapFolder: await tempFolder(),
      budget: { maxActions: 50, maxActionsWithoutNewScreen: 10 },
      settle: NO_WAIT,
      askController: async () => ({ kind: "viewController", name: "HostingController" }),
    });
    const visit = (name: RecordedScreen) => {
      app.show(name);
      return exploration.look();
    };
    return { exploration, visit };
  }

  it("tells the screens apart by their skeletons", async () => {
    const { exploration, visit } = await sharingCode("tables-empty");
    await exploration.look();
    for (const name of ["join", "create-table", "table-open"] as const) await visit(name);
    expect(exploration.map().screens).toHaveLength(4);
  });

  it("knows the screen again once a menu over it closes", async () => {
    const { exploration, visit } = await sharingCode("table-open");
    const open = await exploration.look();
    expect((await visit("menu")).view).toBe("overlay");
    const again = await visit("table-open");
    expect(again.view).toBe("seen before");
    expect(again.screen.id).toBe(open.screen.id);
  });
});

describe("describeSighting", () => {
  it("lists the screen's untried controls before the links in its text", () => {
    const tappables = [tappable("link:Titan"), tappable("button:Tabs Button"), tappable("link:Rhea")];
    const sighting: Sighting = {
      screen: { id: "article", name: "Article", purpose: "Article", states: [], tappables },
      view: "seen before",
      elements: [],
      tappables,
      elsewhere: undefined,
      stop: undefined,
    };
    expect(describeSighting(sighting)).toContain(
      'Untried here: "button:Tabs Button", "link:Titan", "link:Rhea".',
    );
  });
});
