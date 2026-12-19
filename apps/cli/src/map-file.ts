// The map file for programs that read a project's map themselves, such as the Codual desktop app: where it is in the
// project, the check that reads it, and the modules and names a person gave its screens, kept beside it.

export {
  type ChosenModules,
  type ConstellationMap,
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
} from "@codual/constellation-core";
