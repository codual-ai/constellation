import { describe, expect, it } from "vitest";
import { type ConstellationMap, type Screen, shownScreenCount } from "../src/map-file.js";

const sheet = (id: string, view: string | undefined): Screen => ({
  id,
  name: id,
  states: [
    { kind: "default", key: "", image: `images/${"a".repeat(64)}.webp`, seenAt: "2026-11-29T10:00:00.000Z" },
  ],
  tappables: [],
  ...(view === undefined ? {} : { source: { file: `${view}.swift`, line: 3 }, view }),
});

describe("the map entry", () => {
  it("counts the screens a map shows, the screens one code view draws once, as the map page does", () => {
    const map: ConstellationMap = {
      version: 6,
      app: { name: "Notes", platform: "ios" },
      screens: [
        sheet("create", "Sheet"),
        sheet("edit", "Sheet"),
        sheet("home", "Home"),
        sheet("unread", undefined),
      ],
      links: [],
    };
    expect(shownScreenCount(map)).toBe(3);
  });
});
