import type { ConstellationMap } from "@codual/constellation-core";
import { describe, expect, it } from "vitest";
import type { ExploreResult } from "../src/explore.js";
import { formatSummary } from "../src/summary.js";
import { tappable } from "./helpers/tappables.js";

const IMAGE = `images/${"a".repeat(64)}.webp`;
const SEEN = "2026-11-29T10:00:00.000Z";

describe("formatSummary", () => {
  it("lists what is left on a panel open over a screen, beside the screen's own", () => {
    const map: ConstellationMap = {
      version: 6,
      app: { name: "Places", platform: "ios" },
      screens: [
        {
          id: "places",
          name: "Places",
          states: [
            { kind: "default", key: "", image: IMAGE, seenAt: SEEN },
            {
              kind: "overlay",
              key: "menu: Saved",
              image: IMAGE,
              seenAt: SEEN,
              tappables: [tappable("Saved")],
            },
          ],
          tappables: [tappable("Filter", "tried")],
        },
      ],
      links: [],
    };
    const result: ExploreResult = {
      stop: { kind: "actions-spent" },
      map,
      screens: 1,
      actions: 1,
      skippedSignInUnasked: false,
      needsYou: [],
      seconds: 1,
      spend: undefined,
      mapFile: "constellation.map.json",
      agentError: undefined,
    };
    expect(formatSummary(result)).toContain("  Places: untried Saved (ran out of actions)");
  });
});
