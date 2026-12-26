// Runner throws plain errors, so until it throws its own kinds they are read by its wording, here and nowhere else.

/** Why Runner couldn't open the app, or lost it, as a kind that stays the same whatever the message says. */
export type RunnerErrorKind =
  | "build-failed"
  | "device-busy"
  | "device-timed-out"
  | "device-failed-to-start"
  | "app-not-opened"
  | "app-closed"
  | "device-not-responding";

/** Building the app or the helper that drives it, or finding what to build. */
const BUILDING = [
  /^xcodebuild (build|-showBuildSettings|build-for-testing|-list)\b/,
  /builds (no app|several apps)|has no bundle id|has no scheme|which scheme builds|no app in this folder/,
  /made no test plan/,
];
/** Runner's lock on its device, held by another run. */
const LOCK_HELD = /^Another .+ run is using the simulator/;
/** The helper that drives the app, given up on after the device stayed busy as it started. */
const HELPER_BUSY = /^The UI-test helper stopped:[\s\S]*(failed preflight checks|reason: Busy)/;
/** Putting the app on the device once it has started. */
const OPENING = /^xcrun simctl (install|launch)\b/;
const TIMED_OUT = /timed out after|didn't answer within/;
/** Starting the device, or the helper on it. */
const STARTING = /simctl|simulator|UI-test helper/;
/** The app, or the helper driving it, went away: Runner's own messages, whole, not text that quotes them. */
const CLOSED = /^(The app is closed\.$|The UI-test helper stopped:)/;
const NOT_RESPONDING = /^The UI-test helper didn't answer within /;

/** The kind of an error Runner threw while building and opening the app; undefined for any other error. */
export function openingErrorKind(message: string): RunnerErrorKind | undefined {
  if (LOCK_HELD.test(message) || HELPER_BUSY.test(message)) return "device-busy";
  if (BUILDING.some((pattern) => pattern.test(message))) return "build-failed";
  if (OPENING.test(message)) return "app-not-opened";
  if (TIMED_OUT.test(message)) return "device-timed-out";
  if (STARTING.test(message)) return "device-failed-to-start";
  return undefined;
}

/** How Runner lost the app once it was open, which ends the run. */
export type LostAppKind = Extract<RunnerErrorKind, "app-closed" | "device-not-responding">;

/** The kind of an error Runner threw once the app was open, which ends the run; undefined for any other error. */
export function lostAppKind(message: string): LostAppKind | undefined {
  if (CLOSED.test(message)) return "app-closed";
  if (NOT_RESPONDING.test(message)) return "device-not-responding";
  return undefined;
}
