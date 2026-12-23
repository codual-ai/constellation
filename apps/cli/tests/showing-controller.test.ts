import { expect, it } from "vitest";
import { showingController } from "../src/map-file.js";

const HIERARCHY = `<Notes.RootViewController: 0x102ac0700>, state: appeared, view: <UILayoutContainerView: 0x1016ee5a0>
   | <UINavigationController: 0x102988600>, state: appeared, view: <UILayoutContainerView: 0x105754400>
   |    | <Notes.NoteListViewController: 0x102abca00>, state: appeared, view: <UIView: 0x110965f80>
   | <UINavigationController: 0x10298a400>, state: disappeared, view: <UILayoutContainerView: 0x105757400> not in the window
   |    | <Notes.FoldersViewController: 0x102b74000>, state: disappeared, view: <UIView: 0x119c50e00> not in the window`;

const PRESENTED = `${HIERARCHY}
   + <UINavigationController: 0x11f309200>, state: appeared, view: <UILayoutContainerView: 0x1190bc000>, presented with: <_UIOverFullscreenPresentationController: 0x1190bda00>
   |    | <Notes.SettingsViewController: 0x11f174f00>, state: appeared, view: <UIView: 0x127973000>`;

it("names the screen on top, inside its navigation controller", () => {
  expect(showingController(HIERARCHY)).toEqual({
    kind: "viewController",
    module: "Notes",
    name: "NoteListViewController",
  });
});

it("names a screen presented over the others", () => {
  expect(showingController(PRESENTED)).toEqual({
    kind: "viewController",
    module: "Notes",
    name: "SettingsViewController",
  });
});

it("gives undefined for text with no view controller", () => {
  expect(showingController("")).toBeUndefined();
});

it("gives undefined for a name the map can't hold", () => {
  expect(showingController("<Notes.: 0x1>, state: appeared, view: <UIView: 0x2>")).toBeUndefined();
});
