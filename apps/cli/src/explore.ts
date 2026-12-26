import path from "node:path";
import { parseArgs } from "node:util";
import { formatCheck } from "@codual/constellation-code";
import { MAP_FOLDER } from "@codual/constellation-core";
import { AGENT_NAMES, FOCUSES, formatSummary } from "@codual/constellation-explore";
import { z } from "zod";
import { type CodeCheck, DEFAULT_MINUTES, type ExploreStage, exploreApp } from "./explore-app.js";
import { projectFolder } from "./folder.js";
import { cacheFolder } from "./runner.js";
import { ALLOW_TOKEN_COMMAND, approveTokenCommand } from "./token-command-approval.js";
import { askInTerminal } from "./user.js";

const MAX_MINUTES = 240;
const MINUTES_ERROR = `--minutes must be a number above 0, up to ${MAX_MINUTES}.`;
const CHOICES = new Intl.ListFormat("en-GB", { type: "disjunction" });
const choiceError = (option: string, choices: readonly string[]) =>
  `--${option} must be ${CHOICES.format(choices)}.`;

const optionsSchema = z.object({
  minutes: z.coerce.number(MINUTES_ERROR).positive(MINUTES_ERROR).max(MAX_MINUTES, MINUTES_ERROR),
  focus: z.enum(FOCUSES, choiceError("focus", FOCUSES)),
  agent: z.enum(AGENT_NAMES, choiceError("agent", AGENT_NAMES)),
});

/**
 * `constellation explore`: opens the app, lets the user's coding agent explore it with Constellation's tools, and
 * writes the map and its screenshots.
 */
export async function explore(args: readonly string[]): Promise<void> {
  const { positionals, values } = parseArgs({
    args: [...args],
    allowPositionals: true,
    options: {
      minutes: { type: "string", default: String(DEFAULT_MINUTES) },
      focus: { type: "string", default: "everything" },
      agent: { type: "string", default: "claude" },
      out: { type: "string" },
      [ALLOW_TOKEN_COMMAND]: { type: "boolean", default: false },
    },
  });
  const folder = await projectFolder(positionals[0]);
  const options = optionsSchema.safeParse(values);
  if (!options.success) throw new Error(options.error.issues.map((issue) => issue.message).join("\n"));
  const { minutes, focus, agent } = options.data;
  const stop = new AbortController();
  const interrupt = () => stop.abort(new Error("Stopped."));
  process.on("SIGINT", interrupt);
  process.on("SIGTERM", interrupt);
  const terminal = process.stdin.isTTY
    ? { input: process.stdin, output: process.stdout, onInterrupt: interrupt }
    : undefined;
  try {
    const result = await exploreApp(folder, {
      agent,
      focus,
      minutes,
      mapFolder: path.resolve(values.out ?? path.join(folder, MAP_FOLDER)),
      signal: stop.signal,
      user: terminal === undefined ? undefined : askInTerminal(terminal),
      approveTokenCommand: (command) =>
        approveTokenCommand(command, {
          projectFolder: folder,
          cacheFolder: cacheFolder(),
          isAllowedForThisRun: values[ALLOW_TOKEN_COMMAND],
          terminal,
          signal: stop.signal,
        }),
      onStage: (stage) => process.stdout.write(stageText(stage, { agent, minutes })),
    });
    process.stdout.write(`\n${formatSummary(result)}\n\n${codeText(result.code)}\n`);
    if (result.agentError !== undefined) throw new Error(result.agentError.message);
  } finally {
    process.off("SIGINT", interrupt);
    process.off("SIGTERM", interrupt);
  }
}

function stageText(stage: ExploreStage, { agent, minutes }: { agent: string; minutes: number }): string {
  switch (stage.kind) {
    case "building":
      return `Building the app and opening it on ${stage.simulatorName}…\n`;
    case "exploring": {
      const note =
        stage.noControllers === undefined
          ? ""
          : `Couldn't ask the app which view controller shows each screen, so the map won't name them: ${stage.noControllers}\n`;
      return `${note}Exploring with ${agent} for up to ${minutes} min…\n`;
    }
    case "checking":
      return "Checking the map against the code…\n";
  }
}

/** What the code check found; one that couldn't run (no screens found in the code) doesn't fail the exploring. */
const codeText = (code: CodeCheck) =>
  code.kind === "checked"
    ? formatCheck(code.result)
    : `Couldn't check the map against the code: ${code.reason}`;
