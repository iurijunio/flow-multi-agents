// The implementer session shared by all bugfix runs.
import { standingSessionPath } from "./paths.mjs";
import { readVersioned, removeFile, writeVersioned } from "./versioned-file.mjs";

function readSession(root) {
  const data = readVersioned(standingSessionPath(root));
  if (!data) return null;
  if (typeof data.dispatchId !== "string") throw new Error("corrupted standing session file");
  return data;
}

export const readStandingDispatch = (root) => readSession(root)?.dispatchId ?? null;
export const readStandingTerminal = (root) => readSession(root)?.terminal ?? null;

export const writeStandingDispatch = (root, dispatchId, terminal) =>
  writeVersioned(standingSessionPath(root), { dispatchId, terminal: terminal ?? undefined });
export const clearStandingSession = (root) => removeFile(standingSessionPath(root));
