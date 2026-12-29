import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/** Ignores everything in the folder, itself included, so the generated map stays out of git. */
const GIT_IGNORE = "# Written by Constellation: its output is generated, so git ignores it.\n*\n";

/**
 * Makes the folder the map and its images are written to, with a `.gitignore` in it that ignores the folder: the map
 * changes on every run and its screenshots can show private data. A `.gitignore` already there is left as it is.
 */
export async function makeMapFolder(mapFolder: string): Promise<void> {
  await mkdir(mapFolder, { recursive: true });
  await writeFile(path.join(mapFolder, ".gitignore"), GIT_IGNORE, { flag: "wx" }).catch((error: unknown) => {
    if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
  });
}
