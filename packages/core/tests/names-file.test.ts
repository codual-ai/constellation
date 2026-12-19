import { describe, expect, it } from "vitest";
import { parseNames, renameScreen, serializeNames } from "../src/names-file.js";

describe("names file", () => {
  it("writes the names sorted by screen id, and reads them back", () => {
    const text = serializeNames({ theme: "Colors", home: "Feed" });
    expect(text).toBe(
      '{\n  "version": 1,\n  "screens": {\n    "home": "Feed",\n    "theme": "Colors"\n  }\n}\n',
    );
    expect(parseNames(text)).toEqual({ home: "Feed", theme: "Colors" });
  });

  it("refuses a file that isn't one, and an empty name", () => {
    expect(() => parseNames("{}")).toThrow();
    expect(() => serializeNames({ home: " " })).toThrow();
  });

  it("gives a screen a name, and its own back", () => {
    const named = renameScreen({ home: "Feed" }, "theme", "Colors");
    expect(named).toEqual({ home: "Feed", theme: "Colors" });
    expect(renameScreen(named, "theme", undefined)).toEqual({ home: "Feed" });
  });
});
