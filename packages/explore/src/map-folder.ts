import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAP_FOLDER } from "@codual/constellation-core";

/** Ignores every file in the folder, this one included, so the generated map stays out of git. */
const GIT_IGNORE = "# Written by Constellation: its output is generated, so git ignores it.\n*\n";

/**
 * Makes the folder the map and its images are written to, with a `.gitignore` in it that ignores the folder: the map
 * changes on every run and its screenshots can show private data. A `.gitignore` already there is left as it is, and
 * so is a folder that was there before under another name, since `--out` may point at a folder holding the user's
 * own files.
 */
export async function makeMapFolder(mapFolder: string): Promise<void> {
  const created = await mkdir(mapFolder, { recursive: true });
  if (created === undefined && path.basename(mapFolder) !== MAP_FOLDER) return;
  await writeFile(path.join(mapFolder, ".gitignore"), GIT_IGNORE, { flag: "wx" }).catch((error: unknown) => {
    if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
  });
}
