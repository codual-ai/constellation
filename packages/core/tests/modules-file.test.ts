import { describe, expect, it } from "vitest";
import { NO_CHOSEN_MODULES, parseModules, renameModule, serializeModules } from "../src/modules-file.js";
import { NAME_MAX_LENGTH } from "../src/short-name.js";

const chosen = (modules: Record<string, string>, renamed: Record<string, string> = {}) => ({
  modules,
  renamed,
});

describe("modules file", () => {
  it("writes the modules and their new names sorted, and reads them back", () => {
    const modules = chosen({ theme: "Settings", home: "Feed" }, { List: "Reading", Help: "Support" });
    const text = serializeModules(modules);
    expect(JSON.stringify(JSON.parse(text))).toBe(
      '{"version":1,"modules":{"home":"Feed","theme":"Settings"},"renamed":{"Help":"Support","List":"Reading"}}',
    );
    expect(text.endsWith("}\n")).toBe(true);
    expect(parseModules(text)).toEqual(modules);
  });

  it("reads a file from before modules could be renamed", () => {
    expect(parseModules('{"version":1,"modules":{"home":"Feed"}}')).toEqual(chosen({ home: "Feed" }));
  });

  it("refuses a file that isn't one, and a name that's empty or too long", () => {
    expect(() => parseModules("{}")).toThrow();
    expect(() => serializeModules(chosen({ home: " " }))).toThrow();
    expect(() => serializeModules(chosen({ home: "x".repeat(NAME_MAX_LENGTH + 1) }))).toThrow();
  });
});

describe("renaming a module", () => {
  const AREAS = ["Home", "List"];

  it("renames it where it was chosen and where the map works it out", () => {
    const renamed = renameModule(chosen({ detail: "List", home: "Feed" }), "List", "Reading", AREAS);
    expect(renamed).toEqual(chosen({ detail: "Reading", home: "Feed" }, { List: "Reading" }));
  });

  it("renames it again from its new name, and leaves nothing behind once it's back to its own", () => {
    const once = renameModule(NO_CHOSEN_MODULES, "List", "Reading", AREAS);
    const twice = renameModule(once, "Reading", "Articles", AREAS);
    expect(twice.renamed).toEqual({ List: "Articles" });
    expect(renameModule(twice, "Articles", "List", AREAS)).toEqual(NO_CHOSEN_MODULES);
  });

  it("renames both modules once one was given the other's name", () => {
    const joined = renameModule(NO_CHOSEN_MODULES, "List", "Home", AREAS);
    expect(renameModule(joined, "Home", "Main", AREAS).renamed).toEqual({ List: "Main", Home: "Main" });
  });
});
