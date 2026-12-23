// Exploring for programs that run it themselves: the same run as `constellation explore`, without a terminal.
import path from "node:path";
import { type CheckResult, checkProject } from "@codual/constellation-code";
import { MAP_FOLDER } from "@codual/constellation-core";
import {
  AGENTS,
  type AgentName,
  type ApproveTokenCommand,
  type ExploreProgress,
  type ExploreResult,
  explore,
  type Focus,
  isOnPath,
  readLogin,
  type User,
} from "@codual/constellation-explore";
import { cacheFolder, runnerFor } from "./runner.js";
import { approveTokenCommand } from "./token-command-approval.js";
import { askForViewControllers } from "./view-controllers.js";

export type {
  AgentName,
  ApproveTokenCommand,
  ExploreProgress,
  ExploreResult,
  Focus,
  SignInAnswer,
  User,
} from "@codual/constellation-explore";

export const DEFAULT_MINUTES = 10;

/** What a run is doing now. */
export type ExploreStage =
  | { kind: "building"; simulatorName: string }
  /** The app opened; `noControllers` is why the map won't name view controllers, when it can't. */
  | { kind: "exploring"; noControllers: string | undefined }
  /** Tying the map to the code. */
  | { kind: "checking" };

export interface ExploreAppOptions {
  /** The coding agent that explores, on the user's own account. */
  agent?: AgentName;
  focus?: Focus;
  /** The longest the agent explores; building isn't counted, nor is waiting for `user`. */
  minutes?: number;
  /** Where the map is kept, `.constellation` in the project by default; a map already there is carried on from. */
  mapFolder?: string;
  /**
   * The Runner cache folder to build the app in, such as another tool's, to reuse a build it made; Constellation's own
   * by default. The token commands allowed stay in Constellation's own folder either way. Two builds of the same app
   * at once in one folder can fail, so wait while the other tool builds.
   */
  buildFolder?: string;
  /** Stops the run. The map found so far is kept, so the next run carries on from it. */
  signal?: AbortSignal;
  /** Who signs in and answers the agent; without one, a sign-in screen is skipped. */
  user?: User | undefined;
  /** Allows the project's own token command; without it, only one approved in a terminal before runs. */
  approveTokenCommand?: ApproveTokenCommand;
  onStage?: (stage: ExploreStage) => void;
  /** Hears how far exploring has come after each step, once the map file has it. */
  onProgress?: (progress: ExploreProgress) => void;
}

/** The map tied to the code, or why it couldn't be, such as no screens found in the code. */
export type CodeCheck = { kind: "checked"; result: CheckResult } | { kind: "failed"; reason: string };

export interface ExploredApp extends ExploreResult {
  code: CodeCheck;
}

/**
 * Builds the app in `folder`, opens it on Constellation's own simulator, lets the agent explore it, and ties the map
 * to the code. The map file is up to date after every step. Fails when the app can't be built or opened, or the
 * agent isn't installed; an agent that fails later is in the result, beside the map found until then.
 */
export async function exploreApp(folder: string, options: ExploreAppOptions = {}): Promise<ExploredApp> {
  const { agent = "claude", focus = "everything", minutes = DEFAULT_MINUTES, onStage, signal } = options;
  if (!(await isOnPath(AGENTS[agent].program))) {
    throw new Error(`${agent} isn't installed, or isn't on your PATH. Install it, or choose another agent.`);
  }
  const mapFolder = options.mapFolder ?? path.join(folder, MAP_FOLDER);
  const { launch, secretVariables } = await readLogin(
    folder,
    process.env,
    options.approveTokenCommand ?? onlyApprovedBefore(folder),
  );
  const runner = runnerFor(secretVariables, options.buildFolder);
  onStage?.({ kind: "building", simulatorName: runner.simulatorName });
  const running = await runner.openApp(folder, { launch, ...(signal === undefined ? {} : { signal }) });
  try {
    const controllers = await askForViewControllers(running, signal);
    try {
      const canAsk = controllers.kind === "asking";
      onStage?.({ kind: "exploring", noControllers: canAsk ? undefined : controllers.reason });
      const result = await explore({
        app: running,
        appName: running.app.scheme,
        mapFolder,
        agent: AGENTS[agent],
        focus,
        minutes,
        signal,
        user: options.user,
        askController: canAsk ? controllers.ask : undefined,
        onProgress: options.onProgress,
      });
      onStage?.({ kind: "checking" });
      const code = await checkCode(folder, mapFolder);
      return { ...result, map: code.kind === "checked" ? code.result.map : result.map, code };
    } finally {
      if (controllers.kind === "asking") await controllers.stop();
    }
  } finally {
    await running.close();
  }
}

const onlyApprovedBefore =
  (projectFolder: string): ApproveTokenCommand =>
  (command) =>
    approveTokenCommand(command, {
      projectFolder,
      cacheFolder: cacheFolder(),
      isAllowedForThisRun: false,
      terminal: undefined,
      signal: new AbortController().signal,
    });

async function checkCode(folder: string, mapFolder: string): Promise<CodeCheck> {
  try {
    return { kind: "checked", result: await checkProject(folder, mapFolder) };
  } catch (error) {
    return { kind: "failed", reason: error instanceof Error ? error.message : String(error) };
  }
}
