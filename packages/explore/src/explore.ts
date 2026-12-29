import { mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import {
  type ConstellationMap,
  type ControllerName,
  FIRST_CURRENT_IDS_VERSION,
  MAP_FILE,
  parseMap,
  serializeMap,
  shownScreenCount,
  viewTitles,
} from "@codual/constellation-core";
import { type AgentError, agentError, isSignedOutLine } from "./agent-error.js";
import { type AgentExit, startAgent } from "./agent-process.js";
import type { AgentAdapter, Spend } from "./agents.js";
import { carryDecisions } from "./carry-decisions.js";
import { Exploration, type ExploredApp } from "./exploration.js";
import { explorationInstruction, type Focus } from "./instruction.js";
import { recordLaunchScreen } from "./launch.js";
import { makeMapFolder } from "./map-folder.js";
import { serveTools } from "./server.js";
import type { SettleTiming } from "./settled-screen.js";
import type { Budget, StopReason } from "./stops.js";
import { pausingWhileAsked, type TimeLimit, timeLimit } from "./time-limit.js";
import type { User } from "./user.js";

export const DEFAULT_BUDGET: Budget = { maxActions: 200, maxActionsWithoutNewScreen: 25 };
/**
 * How long an agent told to stop gets to finish its turn before it is stopped; long enough for a turn with a large
 * context, since only an agent that ends by itself reports what it cost. A run stopped by its signal doesn't wait.
 */
const WIND_DOWN_MS = 60_000;

export interface ExploreOptions {
  app: ExploredApp;
  appName: string;
  /** Where the map file and its images are written; a map already there is carried on from. */
  mapFolder: string;
  agent: AgentAdapter;
  /** The model the agent runs, by the agent's own id for it; the agent's default when not given. */
  model?: string | undefined;
  focus: Focus;
  minutes: number;
  budget?: Budget;
  /** Stops exploring early; the map found so far is kept. */
  signal?: AbortSignal | undefined;
  /** Hears how far exploring has come after each step, once the map file has it. */
  onProgress?: ((progress: ExploreProgress) => void) | undefined;
  now?: () => Date;
  settle?: SettleTiming;
  /** Who signs in at a password field and answers the agent; without one, that screen is skipped. */
  user?: User | undefined;
  /** Asks the running app which view controller shows the screen; undefined when it can't say. */
  askController?: (() => Promise<ControllerName | undefined>) | undefined;
}

export interface ExploreProgress {
  /** The screens on the map, an earlier run's included, counted as the map page shows them. */
  screens: number;
  actions: number;
}

/**
 * What a run leaves for the user to do, so a host can show it as needing them rather than as a normal finish: sign in
 * on a sign-in screen exploring stopped at, or skipped with no one to ask, or see why the map couldn't be tied to the
 * code.
 */
export type NeedsYou = { kind: "sign-in" } | { kind: "code-check-failed"; reason: string };

export interface ExploreResult {
  stop: StopReason;
  map: ConstellationMap;
  /** The screens on the map, counted as the map page shows them: one per code view. */
  screens: number;
  actions: number;
  /** Whether a sign-in screen was skipped because there was no user to ask. */
  skippedSignInUnasked: boolean;
  /** What is left for the user to do; empty when nothing is. */
  needsYou: NeedsYou[];
  seconds: number;
  /** Undefined when the agent didn't run or didn't say. */
  spend: Spend | undefined;
  mapFile: string;
  /** How the agent failed, with its last error lines, when it did. */
  agentError: AgentError | undefined;
}

/**
 * Looks at the first screen, then lets the agent explore until it calls done, a limit is reached or it exits. The map
 * is written after every step, so a page shows it as it grows and a run cut short loses nothing. It doesn't start the
 * agent when exploring stops at the first screen, such as at sign-in.
 */
export async function explore(options: ExploreOptions): Promise<ExploreResult> {
  const startedAt = Date.now();
  const budget = options.budget ?? DEFAULT_BUDGET;
  await makeMapFolder(options.mapFolder);
  const mapFile = path.join(options.mapFolder, MAP_FILE);
  const previous = await readMap(mapFile);
  const limit = timeLimit(options.minutes * 60_000, () => exploration.finish({ kind: "time-up" }));
  const user = options.user === undefined ? undefined : pausingWhileAsked(options.user, limit);
  const onStep = async () => {
    const map = exploration.map();
    await saveMap(mapFile, map);
    options.onProgress?.({ screens: shownScreenCount(map), actions: exploration.actions });
  };
  const exploration = new Exploration({ ...options, budget, previous, user, onStep });
  const interrupt = () => exploration.finish({ kind: "interrupted" });
  if (options.signal?.aborted === true) interrupt();
  options.signal?.addEventListener("abort", interrupt);
  try {
    const firstStop = await exploration
      .firstLook(() => recordLaunchScreen(exploration, options.app, options.mapFolder))
      .then(
        ({ stop }) => stop,
        (error: unknown) => {
          // Losing the app at the first look ends exploring like any other step, with what was seen saved.
          if (exploration.stopReason?.kind === "app-lost") return exploration.stopReason;
          throw error;
        },
      );
    const run =
      firstStop === undefined
        ? await runAgent(exploration, limit, { ...options, budget, missing: missingScreens(previous) })
        : undefined;
    return await finishRun(exploration, options, { startedAt, mapFile, previous, run });
  } finally {
    options.signal?.removeEventListener("abort", interrupt);
  }
}

interface Run {
  exit: AgentExit;
  spend: Spend | undefined;
  /** Whether the agent said, in what it printed as it worked, that it has no account to use. */
  saidSignedOut: boolean;
}

interface Finishing {
  startedAt: number;
  mapFile: string;
  /** The map the run started from, if any. */
  previous: ConstellationMap | undefined;
  run: Run | undefined;
}

async function finishRun(
  exploration: Exploration,
  options: ExploreOptions,
  { startedAt, mapFile, previous, run }: Finishing,
): Promise<ExploreResult> {
  const stop = await exploration.stopped;
  // A step under way when exploring stopped still belongs on the map.
  await exploration.idle();
  const map = exploration.map();
  await saveMap(mapFile, map);
  if (previous !== undefined && previous.version < FIRST_CURRENT_IDS_VERSION) {
    await carryDecisions(options.mapFolder, previous.screens, map.screens);
  }
  return {
    stop,
    map,
    screens: shownScreenCount(map),
    actions: exploration.actions,
    skippedSignInUnasked: exploration.skippedSignInUnasked,
    needsYou: stop.kind === "sign-in" || exploration.signInNeeded ? [{ kind: "sign-in" }] : [],
    seconds: Math.round((Date.now() - startedAt) / 1000),
    spend: run?.spend,
    mapFile,
    // An agent stopped for another reason may exit with an error from being stopped; that's not news.
    agentError:
      run !== undefined && stop.kind === "agent-exited"
        ? agentError(options.agent.name, run.exit, { saidSignedOut: run.saidSignedOut })
        : undefined,
  };
}

/** Runs the agent until exploring stops, then stops it; it never outlives this call. */
async function runAgent(
  exploration: Exploration,
  limit: TimeLimit,
  options: ExploreOptions & { budget: Budget; missing: string[] },
): Promise<Run> {
  const { agent, focus, minutes, budget, missing } = options;
  const served = await serveTools(exploration);
  const folder = await mkdtemp(path.join(tmpdir(), "constellation-agent-"));
  limit.start();
  try {
    const instruction = explorationInstruction({ focus, minutes, budget, missing });
    const command = agent.command(instruction, served.server, { model: options.model });
    for (const file of command.files) {
      await writeFile(path.join(folder, file.path), file.text, { mode: 0o600 });
    }
    const meter = agent.meter();
    let saidSignedOut = false;
    const onLine = (line: string) => {
      meter.read(line);
      saidSignedOut ||= isSignedOutLine(line);
    };
    const running = startAgent(command, { folder, passEnv: agent.passEnv, onLine });
    const exited = running.exited.finally(() => exploration.finish({ kind: "agent-exited" }));
    // Ends the wait for the agent's turn: once the agent is gone, or at once when whoever runs this stops it.
    const waitOver = new AbortController();
    const stopsWaiting = options.signal
      ? AbortSignal.any([options.signal, waitOver.signal])
      : waitOver.signal;
    try {
      const stop = await exploration.stopped;
      // With the app gone there is nothing left for the agent to do, so it isn't given its turn.
      if (stop.kind !== "app-lost") {
        const turnEnds = delay(WIND_DOWN_MS, undefined, { signal: stopsWaiting }).catch(() => {});
        await Promise.race([exited, turnEnds]);
      }
    } finally {
      waitOver.abort();
      running.stop();
    }
    return { exit: await exited, spend: meter.spend(), saidSignedOut };
  } finally {
    limit.clear();
    await served.close();
    await rm(folder, { recursive: true, force: true });
  }
}

/** The screens the last code check found in the code but not on the map, by name; none on the first run. */
const missingScreens = (map: ConstellationMap | undefined): string[] =>
  viewTitles(map?.code?.unreached.map((view) => view.view) ?? []);

/** The map an earlier run left, or undefined on the first run. */
async function readMap(file: string): Promise<ConstellationMap | undefined> {
  try {
    return parseMap(await readFile(file, "utf8"));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
}

/** Written beside the map, then renamed over it, so a page reading the map never sees half a file. */
async function saveMap(mapFile: string, map: ConstellationMap): Promise<void> {
  const written = `${mapFile}.${process.pid}.tmp`;
  await writeFile(written, serializeMap(map));
  await rename(written, mapFile);
}
