import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeMapFolder } from "../src/map-folder.js";
import { tempFolder } from "./helpers/fake-app.js";

const gitIgnoreIn = (folder: string) => readFile(path.join(folder, ".gitignore"), "utf8");

describe("makeMapFolder", () => {
  it("makes the folder with a .gitignore that ignores everything in it", async () => {
    const mapFolder = path.join(await tempFolder(), "app", ".constellation");
    await makeMapFolder(mapFolder);
    const lines = (await gitIgnoreIn(mapFolder)).split("\n");
    expect(lines[0]).toMatch(/^# Written by Constellation/);
    expect(lines.filter((line) => line !== "" && !line.startsWith("#"))).toEqual(["*"]);
  });

  it("leaves a .gitignore already in the folder as it is", async () => {
    const mapFolder = path.join(await tempFolder(), ".constellation");
    await mkdir(mapFolder);
    await writeFile(path.join(mapFolder, ".gitignore"), "images/\n");
    await makeMapFolder(mapFolder);
    expect(await gitIgnoreIn(mapFolder)).toBe("images/\n");
  });
});
