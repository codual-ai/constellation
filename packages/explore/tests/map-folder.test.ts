import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAP_FILE } from "@codual/constellation-core";
import { describe, expect, it } from "vitest";
import { makeMapFolder } from "../src/map-folder.js";
import { tempFolder } from "./helpers/fake-app.js";

const gitIgnoreIn = (folder: string) => readFile(path.join(folder, ".gitignore"), "utf8");

describe("makeMapFolder", () => {
  it("makes a new folder of any name with a .gitignore that ignores everything in it", async () => {
    const mapFolder = path.join(await tempFolder(), "app", "maps");
    await makeMapFolder(mapFolder);
    const lines = (await gitIgnoreIn(mapFolder)).split("\n");
    expect(lines[0]).toMatch(/^# Written by Constellation/);
    expect(lines.filter((line) => line !== "" && !line.startsWith("#"))).toEqual(["*"]);
  });

  it("adds the .gitignore to a map folder an earlier run left without one", async () => {
    const mapFolder = path.join(await tempFolder(), ".constellation");
    await mkdir(mapFolder);
    await writeFile(path.join(mapFolder, MAP_FILE), "{}");
    await makeMapFolder(mapFolder);
    expect(await gitIgnoreIn(mapFolder)).toMatch(/^\*$/m);
  });

  it("leaves a .gitignore already in the folder as it is", async () => {
    const mapFolder = path.join(await tempFolder(), ".constellation");
    await mkdir(mapFolder);
    await writeFile(path.join(mapFolder, ".gitignore"), "images/\n");
    await makeMapFolder(mapFolder);
    expect(await gitIgnoreIn(mapFolder)).toBe("images/\n");
  });

  it("doesn't ignore a folder of the user's own that the map is written to", async () => {
    const ownFolder = await tempFolder();
    await makeMapFolder(ownFolder);
    await expect(access(path.join(ownFolder, ".gitignore"))).rejects.toThrow();
  });
});
