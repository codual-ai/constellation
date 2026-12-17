import { z } from "zod";
import { compareText } from "./map-file.js";

/** The file beside the map that holds the module a person chose for each screen, by the screen's id. */
export const MODULES_FILE = "modules.json";

/** The most characters a module's name can have. */
export const MODULE_NAME_MAX_LENGTH = 60;

/** A module's name, such as "Settings": short, on one line. */
export const moduleNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(MODULE_NAME_MAX_LENGTH)
  .regex(/^[^\n\r]+$/);

const modulesSchema = z.object({
  version: z.literal(1),
  modules: z.record(z.string().min(1), moduleNameSchema),
});

/** The module chosen for each screen, by its id. */
export type ChosenModules = Readonly<z.infer<typeof modulesSchema>["modules"]>;

/** Reads the modules file's text; throws if it isn't JSON or isn't a valid modules file. */
export function parseModules(text: string): ChosenModules {
  return modulesSchema.parse(JSON.parse(text)).modules;
}

/** Writes the modules as file text, sorted by screen id so the file diffs cleanly in git. */
export function serializeModules(modules: ChosenModules): string {
  const sorted = Object.fromEntries(Object.entries(modules).sort(([a], [b]) => compareText(a, b)));
  return `${JSON.stringify(modulesSchema.parse({ version: 1, modules: sorted }), null, 2)}\n`;
}
