import { describe, expect, it } from "vitest";
import { agentError } from "../src/agent-error.js";

const exited = (code: number | null, stderr = "") => ({ outcome: "exited" as const, code, stderr });
const QUIET = { saidSignedOut: false };

describe("agentError", () => {
  it("is none for an agent that ended without an error, or was stopped", () => {
    expect(agentError("claude", exited(0), QUIET)).toBeUndefined();
    expect(agentError("claude", exited(null), QUIET)).toBeUndefined();
  });

  it("knows an agent that couldn't start", () => {
    expect(
      agentError("claude", { outcome: "failed-to-start", reason: "spawn claude ENOENT" }, QUIET),
    ).toEqual({
      kind: "agent-didnt-start",
      message: "claude couldn't start (spawn claude ENOENT). Is it installed?",
    });
  });

  it("knows an agent with no account from what it printed, whatever its case", () => {
    expect(agentError("claude", exited(1, "Invalid API key · Please run /login"), QUIET)?.kind).toBe(
      "agent-signed-out",
    );
    expect(agentError("codex", exited(1, "Error: Not logged in"), QUIET)?.kind).toBe("agent-signed-out");
  });

  it("knows an agent with no account from any line it printed, not only the last ones it shows", () => {
    const stderr = "Not logged in\none\ntwo\nthree\nfour\nfive";
    expect(agentError("codex", exited(1, stderr), QUIET)?.kind).toBe("agent-signed-out");
  });

  it("knows an agent with no account from what it said as it worked, though it printed no error", () => {
    expect(agentError("claude", exited(1), { saidSignedOut: true })?.kind).toBe("agent-signed-out");
  });

  it("calls any other error a failure, with its last lines", () => {
    expect(agentError("claude", exited(2, "one\ntwo"), QUIET)).toEqual({
      kind: "agent-failed",
      message: "claude stopped with an error:\none\ntwo",
    });
  });
});
