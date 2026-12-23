import { readShowingScreen } from "@codual/constellation-code";
import { type ControllerName, controllerNameSchema } from "@codual/constellation-core";

/**
 * The view controller of the screen on top of an app, from what UIKit's `_printHierarchy` prints, named the way a
 * map names its screens' controllers. Undefined when the text shows no view controller, or only a name the map
 * can't hold, such as an empty one from garbled text.
 */
export function showingController(hierarchy: string): ControllerName | undefined {
  return controllerNameSchema.safeParse(readShowingScreen(hierarchy)?.screen).data;
}
