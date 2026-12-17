import { describe, expect, it } from "vitest";
import { MODULE_NAME_MAX_LENGTH, parseModules, serializeModules } from "../src/modules-file.js";

describe("modules file", () => {
  it("writes the modules sorted by screen id, and reads them back", () => {
    const text = serializeModules({ theme: "Settings", home: "Feed" });
    expect(text).toBe(
      '{\n  "version": 1,\n  "modules": {\n    "home": "Feed",\n    "theme": "Settings"\n  }\n}\n',
    );
    expect(parseModules(text)).toEqual({ home: "Feed", theme: "Settings" });
  });

  it("refuses a file that isn't one, and a name that's empty or too long", () => {
    expect(() => parseModules("{}")).toThrow();
    expect(() => serializeModules({ home: " " })).toThrow();
    expect(() => serializeModules({ home: "x".repeat(MODULE_NAME_MAX_LENGTH + 1) })).toThrow();
  });
});
