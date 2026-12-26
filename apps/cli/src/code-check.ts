import { type CheckResult, checkProject } from "@codual/constellation-code";
import { shownScreenCount } from "@codual/constellation-core";
import type { ExploreResult, NeedsYou } from "@codual/constellation-explore";
import { ExploreError } from "./explore-error.js";

/** The map tied to the code, or why it couldn't be, such as no screens found in the code. */
export type CodeCheck = { kind: "checked"; result: CheckResult } | { kind: "failed"; reason: string };

export interface ExploredApp extends ExploreResult {
  code: CodeCheck;
}

/** Ties the map in `mapFolder` to the app's code in `folder`; never throws, since exploring has already succeeded. */
export async function checkCode(folder: string, mapFolder: string): Promise<CodeCheck> {
  try {
    return { kind: "checked", result: await checkProject(folder, mapFolder) };
  } catch (error) {
    return { kind: "failed", reason: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * The run's result once `check` has tied its map to the code. A run that lost the app is checked too, since the check
 * reads the code, not the device, and saves the map; the lost app is then thrown as the run's error.
 */
export async function checkedRun(
  result: ExploreResult,
  check: () => Promise<CodeCheck>,
): Promise<ExploredApp> {
  const explored = withCodeCheck(result, await check());
  if (result.stop.kind === "app-lost") throw new ExploreError(result.stop.error, result.stop.message);
  return explored;
}

/** The run's result after the code check: its map and count once checked, and a failed check among what needs you. */
export function withCodeCheck(result: ExploreResult, code: CodeCheck): ExploredApp {
  const map = code.kind === "checked" ? code.result.map : result.map;
  const failed: NeedsYou[] =
    code.kind === "failed" ? [{ kind: "code-check-failed", reason: code.reason }] : [];
  return { ...result, map, screens: shownScreenCount(map), code, needsYou: [...result.needsYou, ...failed] };
}
