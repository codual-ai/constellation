// The map file for programs that read a project's map themselves: where it is in the project, the check that
// reads it, how many screens it shows, and the modules and names a person gave its screens, kept beside it. Also
// which of its screens' view controllers a running app shows.

export {
  type ChosenModules,
  type ConstellationMap,
  type ControllerName,
  MAP_FILE,
  MAP_FOLDER,
  MODULES_FILE,
  NAMES_FILE,
  NO_CHOSEN_MODULES,
  parseMap,
  parseModules,
  parseNames,
  renameModule,
  renameScreen,
  type Screen,
  type ScreenNames,
  serializeModules,
  serializeNames,
  shownScreenCount,
} from "@codual/constellation-core";
export { showingController } from "./showing-controller.js";
