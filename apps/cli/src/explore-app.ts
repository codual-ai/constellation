// Exploring for programs that run it themselves: the same run as `constellation explore`, without a terminal.
import path from "node:path";
import { MAP_FOLDER } from "@codual/constellation-core";
import {
  AGENTS,
  type AgentName,
  type ApproveTokenCommand,
  type ExploreProgress,
  explore,
  type Focus,
  isOnPath,
  lostAppKind,
  openingErrorKind,
  readLogin,
  type User,
} from "@codual/constellation-explore";
import type { RunningApp } from "@codual/runner";
import { checkCode, checkedRun, type ExploredApp } from "./code-check.js";
import { classified, ExploreError } from "./explore-error.js";
import { cacheFolder, runnerFor } from "./runner.js";
import { approveTokenCommand } from "./token-command-approval.js";
import { askForViewControllers } from "./view-controllers.js";

export type {
  AgentError,
  AgentName,
  ApproveTokenCommand,
  ExploreProgress,
  ExploreResult,
  Focus,
  NeedsYou,
  SignInAnswer,
  User,
} from "@codual/constellation-explore";

export type { CodeCheck, ExploredApp } from "./code-check.js";
export { ExploreError, type ExploreErrorKind } from "./explore-error.js";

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
  /** The model the agent runs, by the agent's own id for it; the agent's default when not given. */
  model?: string;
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

/**
 * Builds the app in `folder`, opens it on Constellation's own simulator, lets the agent explore it, and ties the map
 * to the code. The map file is up to date after every step. Fails with an `ExploreError`, whose kind says why, when
 * the agent isn't installed, the app can't be built or opened, or the app or device stops answering; an agent that
 * fails later is in the result as `agentError`, with its own kind, beside the map found until then.
 */
export async function exploreApp(folder: string, options: ExploreAppOptions = {}): Promise<ExploredApp> {
  const { agent = "claude", focus = "everything", minutes = DEFAULT_MINUTES, onStage, signal } = options;
  if (!(await isOnPath(AGENTS[agent].program))) {
    throw new ExploreError(
      "agent-missing",
      `${agent} isn't installed, or isn't on your PATH. Install it, or choose another agent.`,
    );
  }
  const mapFolder = options.mapFolder ?? path.join(folder, MAP_FOLDER);
  const approve = options.approveTokenCommand ?? onlyApprovedBefore(folder);
  const { launch, secretVariables } = await classified(
    readLogin(folder, process.env, approve),
    () => undefined,
    signal,
  );
  const runner = runnerFor(secretVariables, options.buildFolder);
  onStage?.({ kind: "building", simulatorName: runner.simulatorName });
  const opening = runner.openApp(folder, { launch, ...(signal === undefined ? {} : { signal }) });
  const running = await classified(opening, openingErrorKind, signal);
  let explored: ExploredApp;
  try {
    explored = await exploreOpenApp(running, folder, { ...options, agent, focus, minutes, mapFolder });
  } catch (error) {
    // The run's own error is the one to hear, not one closing the app after it gave.
    await running.close().catch(() => undefined);
    throw error;
  }
  await classified(running.close(), lostAppKind, signal);
  return explored;
}

/** Explores the open app and ties the map to the code; the app is closed by whoever opened it. */
async function exploreOpenApp(
  running: RunningApp,
  folder: string,
  options: ExploreAppOptions & Required<Pick<ExploreAppOptions, "agent" | "focus" | "minutes" | "mapFolder">>,
): Promise<ExploredApp> {
  const { signal, mapFolder } = options;
  const controllers = await askForViewControllers(running, signal);
  try {
    const canAsk = controllers.kind === "asking";
    options.onStage?.({ kind: "exploring", noControllers: canAsk ? undefined : controllers.reason });
    const exploring = explore({
      app: running,
      appName: running.app.scheme,
      mapFolder,
      agent: AGENTS[options.agent],
      model: options.model,
      focus: options.focus,
      minutes: options.minutes,
      signal,
      user: options.user,
      askController: canAsk ? controllers.ask : undefined,
      onProgress: options.onProgress,
    });
    const result = await classified(exploring, lostAppKind, signal);
    options.onStage?.({ kind: "checking" });
    return await checkedRun(result, () => checkCode(folder, mapFolder));
  } finally {
    if (controllers.kind === "asking") await controllers.stop();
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
