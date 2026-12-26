import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  groupBy,
  MODULES_FILE,
  NAMES_FILE,
  parseModules,
  parseNames,
  type Screen,
  serializeModules,
  serializeNames,
} from "@codual/constellation-core";
import { codeOf } from "./screen-identity.js";

/**
 * Moves what people decided about an older map's screens, the names they gave (`names.json`) and the modules they
 * chose (`modules.json`), to the ids the screens have now, since both files are keyed by screen id. A decision already
 * made for a screen now, while exploring, stands. One whose screen can't be matched, or whose screens are one screen
 * now with different decisions, is dropped.
 */
export async function carryDecisions(
  mapFolder: string,
  older: readonly Screen[],
  current: readonly Screen[],
): Promise<void> {
  const newIds = matchedScreens(older, current);
  const currentIds = new Set(current.map((screen) => screen.id));
  const carry = (decisions: Readonly<Record<string, string>>) => carried(decisions, newIds, currentIds);
  await rewrite(path.join(mapFolder, NAMES_FILE), (text) => serializeNames(carry(parseNames(text))));
  await rewrite(path.join(mapFolder, MODULES_FILE), (text) => {
    const { modules, renamed } = parseModules(text);
    return serializeModules({ modules: carry(modules), renamed });
  });
}

/**
 * The id each older screen has now: the screen the same code shows, if the older map had only one with that code, or
 * else the one with its name. When no screen now has its code, the only screen with its name among those whose code
 * isn't known. Ids that stayed the same, as the launch screen's, still match.
 */
export function matchedScreens(older: readonly Screen[], current: readonly Screen[]): Map<string, string> {
  const currentIds = new Set(current.map((screen) => screen.id));
  const byCode = groupBy(current, codeOf);
  const byCodeAndName = groupBy(current, codeAndName);
  const olderByCode = groupBy(older, codeOf);
  const uncodedByName = groupBy(
    current.filter((screen) => screen.controller === undefined),
    (screen) => screen.name,
  );
  const matchOf = (screen: Screen) => {
    const sameCode = byCode.get(codeOf(screen)) ?? [];
    if (sameCode.length === 0) return onlyOne(uncodedByName.get(screen.name) ?? []);
    const isOnlyOneBefore = olderByCode.get(codeOf(screen))?.length === 1;
    return (
      (isOnlyOneBefore ? onlyOne(sameCode) : undefined) ??
      onlyOne(byCodeAndName.get(codeAndName(screen)) ?? [])
    );
  };
  const newIds = new Map<string, string>();
  for (const screen of older) {
    const newId = currentIds.has(screen.id) ? screen.id : matchOf(screen)?.id;
    if (newId !== undefined) newIds.set(screen.id, newId);
  }
  return newIds;
}

/**
 * The decisions keyed by the ids screens have now: those made for a screen now as they are, then the older ones moved
 * to their screen's new id, where the older screens it was agree.
 */
function carried(
  decisions: Readonly<Record<string, string>>,
  newIds: ReadonlyMap<string, string>,
  currentIds: ReadonlySet<string>,
) {
  const entries = Object.entries(decisions);
  const standing = new Map(entries.filter(([id]) => currentIds.has(id)));
  const moved = entries.flatMap(([id, decision]) => {
    const newId = currentIds.has(id) ? undefined : newIds.get(id);
    return newId === undefined || standing.has(newId) ? [] : [{ newId, decision }];
  });
  const agreed = [...groupBy(moved, ({ newId }) => newId)].flatMap(([newId, decided]) => {
    const [first] = decided;
    const isAgreed = first !== undefined && decided.every(({ decision }) => decision === first.decision);
    return isAgreed ? [[newId, first.decision] as const] : [];
  });
  return Object.fromEntries([...standing, ...agreed]);
}

/** Rewrites the file at `file` with `change`, whole, as the map is saved; a file that isn't there is left so. */
async function rewrite(file: string, change: (text: string) => string): Promise<void> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return;
    throw error;
  }
  const written = `${file}.${process.pid}.tmp`;
  await writeFile(written, change(text));
  await rename(written, file);
}

const onlyOne = <T>(items: readonly T[]): T | undefined => (items.length === 1 ? items[0] : undefined);

const codeAndName = (screen: Screen) => JSON.stringify([codeOf(screen), screen.name]);
