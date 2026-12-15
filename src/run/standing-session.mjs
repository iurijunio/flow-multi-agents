// The implementer session shared by all bugfix runs.
import { standingSessionPath } from "./paths.mjs";
import { readVersioned, removeFile, writeVersioned } from "./versioned-file.mjs";

function readSession(root) {
  const data = readVersioned(standingSessionPath(root));
  if (!data) return null;
  const isRunList = data.runs === undefined || (Array.isArray(data.runs) && data.runs.every((run) => typeof run === "string"));
  if (typeof data.dispatchId !== "string" || !isRunList) throw new Error("corrupted standing session file");
  return data;
}

export const readStandingDispatch = (root) => readSession(root)?.dispatchId ?? null;

/** The session with the runs it served, or null. A file from before these fields has served none. */
export function readStandingSession(root) {
  const data = readSession(root);
  return data ? { ...data, runs: data.runs ?? [] } : null;
}

export const writeStandingSession = (root, { dispatchId, terminal, agent, model, runs }) =>
  writeVersioned(standingSessionPath(root), { dispatchId, terminal: terminal ?? undefined, agent, model, runs });
export const clearStandingSession = (root) => removeFile(standingSessionPath(root));
