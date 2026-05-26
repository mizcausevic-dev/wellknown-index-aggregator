export { buildIndex, toIndexJson } from "./build.js";
export { loadDir } from "./load.js";
export {
  detectKind,
  readId,
  readVersion,
  readReferences,
  wellKnownPath
} from "./detect.js";
export type {
  InputDoc,
  DocKind,
  IndexEntry,
  IndexReport,
  Finding,
  BuildOptions
} from "./types.js";
