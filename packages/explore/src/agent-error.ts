import type { AgentExit } from "./agent-process.js";

const ERROR_LINES = 5;
/** What a coding agent prints when it has no account to use. */
const SIGNED_OUT = /run \/login|not logged in|invalid api key|authentication (error|failed)/i;

/** How an agent failed, as a kind that stays the same whatever it printed, with the message for people. */
export interface AgentError {
  kind: "agent-didnt-start" | "agent-signed-out" | "agent-failed";
  message: string;
}

/** Whether a line an agent printed says it has no account to use. */
export const isSignedOutLine = (line: string) => SIGNED_OUT.test(line);

/**
 * How the agent named `name` failed, from how it exited and whether it said as it worked that it has no account;
 * undefined when it ended without an error.
 */
export function agentError(
  name: string,
  exit: AgentExit,
  { saidSignedOut }: { saidSignedOut: boolean },
): AgentError | undefined {
  if (exit.outcome === "failed-to-start") {
    return {
      kind: "agent-didnt-start",
      message: `${name} couldn't start (${exit.reason}). Is it installed?`,
    };
  }
  if (exit.code === 0 || exit.code === null) return undefined;
  const lines = exit.stderr.trim().split("\n").slice(-ERROR_LINES).join("\n");
  const message = `${name} stopped with an error${lines === "" ? "." : `:\n${lines}`}`;
  const isSignedOut = saidSignedOut || SIGNED_OUT.test(exit.stderr);
  return { kind: isSignedOut ? "agent-signed-out" : "agent-failed", message };
}
