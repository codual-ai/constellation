import type { ConstellationMap, Screen } from "@codual/constellation-core";
import type { ExploreResult } from "@codual/constellation-explore";
import { describe, expect, it } from "vitest";
import { checkedRun, withCodeCheck } from "../src/code-check.js";

const MAP: ConstellationMap = { version: 6, app: { name: "Notes", platform: "ios" }, screens: [], links: [] };
const RESULT: ExploreResult = {
  stop: { kind: "sign-in" },
  map: MAP,
  screens: 0,
  actions: 0,
  skippedSignInUnasked: true,
  needsYou: [{ kind: "sign-in" }],
  seconds: 1,
  spend: undefined,
  mapFile: "constellation.map.json",
  agentError: undefined,
};

describe("withCodeCheck", () => {
  it("adds a failed code check to what needs you, after what exploring left", () => {
    const checked = withCodeCheck(RESULT, { kind: "failed", reason: "No screens found in the code." });
    expect(checked.needsYou).toEqual([
      { kind: "sign-in" },
      { kind: "code-check-failed", reason: "No screens found in the code." },
    ]);
  });

  it("takes the checked map, counting the screens one code view draws once, and needs nothing more of you", () => {
    const sheet = (id: string): Screen => ({
      id,
      name: id,
      states: [
        {
          kind: "default",
          key: "",
          image: `images/${"a".repeat(64)}.webp`,
          seenAt: "2026-11-29T10:00:00.000Z",
        },
      ],
      tappables: [],
      source: { file: "Sheet.swift", line: 3 },
      view: "Sheet",
    });
    const checkedMap = { ...MAP, screens: [sheet("create"), sheet("edit")] };
    const result = { map: checkedMap, matches: [], skippedLinks: 0 };
    const checked = withCodeCheck({ ...RESULT, needsYou: [] }, { kind: "checked", result });
    expect(checked.map).toBe(checkedMap);
    expect(checked.screens).toBe(1);
    expect(checked.needsYou).toEqual([]);
  });
});

describe("checkedRun", () => {
  it("still ties the map to the code when the app was lost, then throws the lost app as the run's error", async () => {
    const lost: ExploreResult = {
      ...RESULT,
      stop: { kind: "app-lost", error: "device-not-responding", message: "The helper didn't answer." },
    };
    let checks = 0;
    const check = async () => {
      checks += 1;
      return { kind: "failed", reason: "No screens found in the code." } as const;
    };
    await expect(checkedRun(lost, check)).rejects.toMatchObject({
      name: "ExploreError",
      kind: "device-not-responding",
      message: "The helper didn't answer.",
    });
    expect(checks).toBe(1);
  });

  it("returns the checked run when exploring ended for any other reason", async () => {
    const checked = await checkedRun(RESULT, async () => ({ kind: "failed", reason: "No code." }));
    expect(checked.code).toEqual({ kind: "failed", reason: "No code." });
  });
});
