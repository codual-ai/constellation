import { describe, expect, it } from "vitest";
import { lostAppKind, openingErrorKind } from "../src/runner-errors.js";

describe("openingErrorKind", () => {
  it.each<[string, string | undefined]>([
    ["Another Constellation run is using the simulator. Let it finish, then try again.", "device-busy"],
    ["The UI-test helper stopped:\nTest runner failed preflight checks", "device-busy"],
    ["xcodebuild build failed:\nerror: no such module", "build-failed"],
    ["The scheme builds several apps (A, B). Pick a scheme that builds one.", "build-failed"],
    ["Building the UI-test helper made no test plan.", "build-failed"],
    ["xcrun simctl launch failed:\nFBSOpenApplicationServiceErrorDomain", "app-not-opened"],
    ["xcrun simctl boot timed out after 2 min.", "device-timed-out"],
    ["No iOS 27 simulator is installed. Add one in Xcode's settings.", "device-failed-to-start"],
    ["Nothing is built here.", undefined],
  ])("reads %j as %s", (message, kind) => {
    expect(openingErrorKind(message)).toBe(kind);
  });
});

describe("lostAppKind", () => {
  it.each<[string, string | undefined]>([
    ["The app is closed.", "app-closed"],
    ["The UI-test helper stopped:\nlast lines", "app-closed"],
    ["The UI-test helper didn't answer within 30 s.", "device-not-responding"],
    ['Nothing on screen has the id or label "Go".', undefined],
    ['Nothing on screen has the id or label "The UI-test helper stopped: today".', undefined],
  ])("reads %j as %s", (message, kind) => {
    expect(lostAppKind(message)).toBe(kind);
  });
});
