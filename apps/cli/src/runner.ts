import { homedir } from "node:os";
import path from "node:path";
import { createRunner, type Runner } from "@codual/runner";

/** Constellation's own folder for the user: its builds, and the token commands they allowed. */
export const cacheFolder = () =>
  process.env.CONSTELLATION_CACHE_DIR || path.join(homedir(), "Library", "Caches", "codual-constellation");

/**
 * Constellation's own simulator, building in its own cache unless `buildFolder` says where; CONSTELLATION_CACHE_DIR
 * moves its own cache.
 */
export function runnerFor(secretVariables: readonly string[], buildFolder = cacheFolder()): Runner {
  return createRunner({ name: "Constellation", cacheDir: buildFolder, secretVariables });
}
