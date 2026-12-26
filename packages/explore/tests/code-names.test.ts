import type { ControllerName } from "@codual/constellation-core";
import { describe, expect, it } from "vitest";
import { namesFromCode } from "../src/code-names.js";
import { mapScreen, viewController } from "./helpers/screens.js";

const shownBy = (name: string, controller: ControllerName | undefined) => mapScreen(name, name, controller);
const controller = viewController;

describe("namesFromCode", () => {
  it("reads a name that is code, or counts something, as its code's name in words", () => {
    const names = namesFromCode([
      shownBy("Reader.RDYearInReviewHosting", controller("RDYearInReviewHostingController")),
      shownBy("4 tabs", controller("RDArticleTabsHostingController", "RDArticleTabsView")),
      shownBy("Reader.SinglePageWebView", undefined),
      shownBy("Database Population", controller("RDDatabasePopulationHostingController")),
      shownBy("Cantata, BWV 110", controller("RDArticleViewController")),
      shownBy("Reader.PDFViewer", controller("PDFViewController")),
    ]);
    expect(Object.fromEntries(names)).toEqual({
      "Reader.RDYearInReviewHosting": "Year in review",
      "4 tabs": "Article tabs",
      "Reader.SinglePageWebView": "Single page web",
      "Database Population": "Database population",
      "Reader.PDFViewer": "PDF",
    });
  });

  it("keeps a name when its code says nothing, or when it only looks like code", () => {
    const names = namesFromCode([
      shownBy("4 tabs", controller("ViewController")),
      shownBy("Welcome.", undefined),
      shownBy("1.2.3", undefined),
      shownBy("example.com", undefined),
    ]);
    expect(names.size).toBe(0);
  });

  it("names two screens other code shows under one title apart, keeping the title where it says the code", () => {
    const names = namesFromCode([
      shownBy("Reader languages", controller("RDLanguagesViewController")),
      { ...shownBy("Reader languages", controller("RDPreferredLanguagesViewController")), id: "preferred" },
    ]);
    expect(Object.fromEntries(names)).toEqual({ preferred: "Preferred languages" });
  });

  it("names apart two screens whose names differ only in capitals once code reads in words", () => {
    const settings: ControllerName = {
      kind: "swiftUIView",
      module: "Reader",
      name: "RDYearInReviewSettingsView",
    };
    const names = namesFromCode([
      shownBy("Year in Review", settings),
      shownBy("Reader.RDYearInReviewHosting", controller("RDYearInReviewHostingController")),
    ]);
    expect(Object.fromEntries(names)).toEqual({
      "Year in Review": "Year in review settings",
      "Reader.RDYearInReviewHosting": "Year in review",
    });
  });

  it("keeps a shared title where the code's name is about something else", () => {
    const names = namesFromCode([
      shownBy("Help", controller("RDHelpViewController")),
      { ...shownBy("Help", controller("RDSinglePageWebViewController")), id: "web" },
    ]);
    expect(names.size).toBe(0);
  });
});
