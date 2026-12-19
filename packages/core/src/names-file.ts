import { z } from "zod";
import { sortedByKey } from "./map-file.js";
import { shortNameSchema } from "./short-name.js";

/** The file beside the map that holds the names a person gave its screens. */
export const NAMES_FILE = "names.json";

const namesSchema = z.object({
  version: z.literal(1),
  screens: z.record(z.string().min(1), shortNameSchema),
});

/** The name a person gave each screen, by its id. */
export type ScreenNames = Readonly<z.infer<typeof namesSchema>["screens"]>;

/** Reads the names file's text; throws if it isn't JSON or isn't a valid names file. */
export function parseNames(text: string): ScreenNames {
  return namesSchema.parse(JSON.parse(text)).screens;
}

/** Writes the names as file text, sorted by screen id so the file diffs cleanly in git. */
export function serializeNames(names: ScreenNames): string {
  return `${JSON.stringify(namesSchema.parse({ version: 1, screens: sortedByKey(names) }), null, 2)}\n`;
}

/** The names with `name` given to one screen, or with its own name back when it's undefined. */
export function renameScreen(names: ScreenNames, screenId: string, name: string | undefined): ScreenNames {
  const { [screenId]: _was, ...others } = names;
  return name === undefined ? others : { ...others, [screenId]: name };
}
