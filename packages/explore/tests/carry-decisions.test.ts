import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NAMES_FILE, parseNames, serializeNames } from "@codual/constellation-core";
import { describe, expect, it } from "vitest";
import { carryDecisions, matchedScreens } from "../src/carry-decisions.js";
import { tempFolder } from "./helpers/fake-app.js";
import { mapScreen, viewController } from "./helpers/screens.js";

const screen = mapScreen;
const code = (name: string) => viewController(name);

describe("matchedScreens", () => {
  it("matches by the code that shows a screen, and by name too where the older map had more than one", () => {
    const article = screen("article", "Penguin", code("ArticleViewController"));
    const older = [
      screen("old-penguin", "Penguin", code("ArticleViewController")),
      screen("old-moons", "Moons", code("ArticleViewController")),
      screen("launch", "Splash"),
    ];
    const newIds = matchedScreens(older, [article, screen("launch", "Splash")]);
    expect(Object.fromEntries(newIds)).toEqual({ "old-penguin": "article", launch: "launch" });
    const settings = screen("settings", "Preferences", code("SettingsViewController"));
    const olderSettings = screen("old-settings", "Settings", code("SettingsViewController"));
    expect(Object.fromEntries(matchedScreens([olderSettings], [settings]))).toEqual({
      "old-settings": "settings",
    });
  });

  it("tells screens one code shows apart by name, and drops what it can't tell apart", () => {
    const current = [
      screen("languages", "Languages", code("LanguagesViewController")),
      screen("search", "Search", code("WebViewController")),
      screen("help", "Help", code("WebViewController")),
      screen("about-a", "About"),
      screen("about-b", "About"),
    ];
    const older = [
      screen("old-help", "Help", code("WebViewController")),
      screen("old-faq", "FAQ", code("WebViewController")),
      screen("old-about", "About"),
      screen("old-gone", "Gone", code("GoneViewController")),
      screen("old-languages", "Languages"),
    ];
    expect(Object.fromEntries(matchedScreens(older, current))).toEqual({ "old-help": "help" });
  });

  it("matches by name alone only among screens whose code isn't known now", () => {
    const current = [
      screen("settings", "Settings"),
      screen("languages", "Languages", code("LanguagesViewController")),
    ];
    const older = [
      screen("old-settings", "Settings", code("SettingsViewController")),
      screen("old-languages", "Languages", code("PreferredLanguagesViewController")),
    ];
    expect(Object.fromEntries(matchedScreens(older, current))).toEqual({ "old-settings": "settings" });
  });
});

describe("carryDecisions", () => {
  it("keeps a name given while exploring, and drops older names that disagree for one screen now", async () => {
    const folder = await tempFolder();
    const names = { "old-a": "First", "old-b": "Second", "old-c": "Kept", "old-d": "Lost", now: "Given now" };
    await writeFile(path.join(folder, NAMES_FILE), serializeNames(names));
    const older = [
      screen("old-a", "Tabs", code("TabsViewController")),
      screen("old-b", "Tabs", code("TabsViewController")),
      screen("old-c", "Help", code("HelpViewController")),
      screen("old-d", "Now", code("NowViewController")),
    ];
    const current = [
      screen("tabs", "Tabs", code("TabsViewController")),
      screen("help", "Help", code("HelpViewController")),
      screen("now", "Now", code("NowViewController")),
    ];
    await carryDecisions(folder, older, current);
    const carried = parseNames(await readFile(path.join(folder, NAMES_FILE), "utf8"));
    expect(carried).toEqual({ help: "Kept", now: "Given now" });
  });

  it("leaves the folder as it is when no one has named or grouped a screen", async () => {
    const folder = await tempFolder();
    await carryDecisions(folder, [screen("old", "Home")], [screen("home", "Home")]);
    await expect(readFile(path.join(folder, NAMES_FILE), "utf8")).rejects.toMatchObject({ code: "ENOENT" });
  });
});
