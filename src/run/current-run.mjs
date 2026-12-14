// The run in progress (one at a time). Read by the CLI and by the Pi extension.
import { existsSync, readdirSync } from "node:fs";
import { dirname } from "node:path";
import { currentRunPath, runDir } from "./paths.mjs";
import { STAGES } from "./stages.mjs";
import { readState } from "./state.mjs";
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

/** Remembers which terminal plays which role, so a guard can tell a worker from the coordinator. */
export function setWorker(root, { terminal, dispatchId, role }) {
  const run = readCurrentRun(root);
  if (!run) return;
  const known = run.workers ?? [];
  const same = (worker) => worker.dispatchId === dispatchId || (terminal && worker.terminal === terminal);
  const previous = known.find(same);
  const entry = { terminal: terminal ?? previous?.terminal, dispatchId, role };
  writeCurrentRun(root, { ...run, workers: [...known.filter((worker) => !same(worker)), entry] });
}

/** Worker tabs stay open after `close`, so the run states still say which role a terminal had. */
function roleInPastRuns(root, terminal) {
  const folder = dirname(runDir(root, "any"));
  if (!existsSync(folder)) return null;
  for (const id of readdirSync(folder)) {
    try {
      const entry = readState(root, id).stages.find((stage) => stage.terminal === terminal);
      if (entry) return STAGES[entry.stage].role;
    } catch {
      continue; // swallow: a folder without a readable state names no worker
    }
  }
  return null;
}

/** The role of the session running in this terminal, or null when it is not a known worker. */
export function roleOfTerminal(root, terminal) {
  if (!terminal) return null;
  return readCurrentRun(root)?.workers?.find((worker) => worker.terminal === terminal)?.role ?? roleInPastRuns(root, terminal);
}
