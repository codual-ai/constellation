import { lostAppKind } from "@codual/constellation-explore";
import { describe, expect, it } from "vitest";
import { classified, ExploreError } from "../src/explore-error.js";

describe("classified", () => {
  const failing = (error: unknown) => Promise.reject(error);

  it("gives the error the kind its message reads as, keeping the message and the error as its cause", async () => {
    const cause = new Error("The app is closed.");
    const error = await classified(failing(cause), lostAppKind, undefined).catch((caught) => caught);
    expect(error).toBeInstanceOf(ExploreError);
    expect(error).toMatchObject({ kind: "app-closed", message: "The app is closed.", cause });
  });

  it("calls any error once the run was stopped a stop", async () => {
    const stop = new AbortController();
    stop.abort();
    await expect(classified(failing(new Error("aborted")), lostAppKind, stop.signal)).rejects.toMatchObject({
      kind: "stopped",
    });
  });

  it("keeps the kind of an error that already has one", async () => {
    const missing = new ExploreError("agent-missing", "claude isn't installed.");
    await expect(classified(failing(missing), lostAppKind, undefined)).rejects.toBe(missing);
  });
});
