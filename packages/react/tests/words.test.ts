import { describe, expect, it } from "vitest";
import { timeAgo } from "../src/words.js";

describe("timeAgo", () => {
  it("says how long ago in the largest unit that fits", () => {
    const now = new Date("2026-12-17T12:00:00Z");
    expect(timeAgo(new Date("2026-12-12T12:00:00Z"), now)).toBe("5 days ago");
    expect(timeAgo(new Date("2026-12-17T11:59:30Z"), now)).toBe("just now");
    expect(timeAgo(new Date("2026-12-17T09:00:00Z"), now)).toBe("3 hours ago");
  });
});
