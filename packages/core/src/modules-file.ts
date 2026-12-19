import { z } from "zod";
import { sortedByKey } from "./map-file.js";
import { shortNameSchema } from "./short-name.js";

/** The file beside the map that holds the modules a person chose for its screens, and the modules they renamed. */
export const MODULES_FILE = "modules.json";

const modulesSchema = z.object({
  version: z.literal(1),
  /** The module chosen for each screen, by the screen's id. */
  modules: z.record(z.string().min(1), shortNameSchema),
  /** The names given to the modules worked out from the map, by the name each was worked out with. */
  renamed: z.record(z.string().min(1), shortNameSchema).default({}),
});

/** What a person decided about the modules: the one they chose for a screen, and the names they gave. */
export type ChosenModules = Readonly<Omit<z.infer<typeof modulesSchema>, "version">>;

/** Every module as the map works it out. */
export const NO_CHOSEN_MODULES: ChosenModules = { modules: {}, renamed: {} };

/** Reads the modules file's text; throws if it isn't JSON or isn't a valid modules file. */
export function parseModules(text: string): ChosenModules {
  const { modules, renamed } = modulesSchema.parse(JSON.parse(text));
  return { modules, renamed };
}

/** Writes the modules as file text, sorted so the file diffs cleanly in git. */
export function serializeModules({ modules, renamed }: ChosenModules): string {
  const file = { version: 1, modules: sortedByKey(modules), renamed: sortedByKey(renamed) };
  return `${JSON.stringify(modulesSchema.parse(file), null, 2)}\n`;
}

/**
 * The modules with the one shown as `from` named `to`, for every screen in it now and any found in it later. `areas`
 * are the modules the map works out by itself, under their own names.
 */
export function renameModule(
  { modules, renamed }: ChosenModules,
  from: string,
  to: string,
  areas: Iterable<string>,
): ChosenModules {
  const rename = (names: Readonly<Record<string, string>>) =>
    Object.entries(names).map(([key, name]) => [key, name === from ? to : name] as const);
  const isOwnName = new Set(areas).has(from) && !Object.hasOwn(renamed, from);
  const names = [...rename(renamed), ...(isOwnName ? [[from, to] as const] : [])];
  return {
    modules: Object.fromEntries(rename(modules)),
    // One back under its own name needs no entry.
    renamed: Object.fromEntries(names.filter(([area, name]) => area !== name)),
  };
}
