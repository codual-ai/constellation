import { describe, expect, it } from "vitest";
import { isChangingValue } from "../src/changing-values.js";

describe("isChangingValue", () => {
  it.each([
    "December 25, 2026",
    "25 Dec 2026",
    "Dec 25",
    "9:41",
    "Today at 21:30",
    "Friday, 12/25/2026",
    "4 tabs",
    "1,250",
    "3/4",
  ])("reads %j as a value that changes", (text) => {
    expect(isChangingValue(text)).toBe(true);
  });

  it.each([
    "Settings",
    "Year in review 2025",
    "Section 230",
    "May I help?",
    "March of the penguins",
    "Top 10 lists",
    "May I bring 2 guests?",
    "Version 1.20",
    "Model A12:34B",
  ])("reads %j as a name", (text) => {
    expect(isChangingValue(text)).toBe(false);
  });
});
