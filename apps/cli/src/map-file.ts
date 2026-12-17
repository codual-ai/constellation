// The map file for programs that read a project's map themselves, such as the Codual desktop app: where it is in the
// project, the check that reads it, and the modules a person chose for its screens, kept beside it.

export {
  type ChosenModules,
  type ConstellationMap,
  MAP_FILE,
  MAP_FOLDER,
  MODULES_FILE,
  parseMap,
  parseModules,
  type Screen,
  serializeModules,
} from "@codual/constellation-core";
