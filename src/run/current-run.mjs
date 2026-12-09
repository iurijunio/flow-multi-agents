// The run in progress (one at a time). Read by the CLI and by the Pi extension.
import { currentRunPath } from "./paths.mjs";
import { readVersioned, removeFile, writeVersioned } from "./versioned-file.mjs";

export function readCurrentRun(root) {
  const data = readVersioned(currentRunPath(root));
  if (data && (typeof data.id !== "string" || typeof data.temp !== "string")) {
    throw new Error("corrupted current-run file");
  }
  return data;
}

export const writeCurrentRun = (root, run) => writeVersioned(currentRunPath(root), run);
export const clearCurrentRun = (root) => removeFile(currentRunPath(root));
