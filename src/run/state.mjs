// State of one delivery (state.json). The only reader, writer and builder of the format.
import { KINDS } from "./kinds.mjs";
import { statePath } from "./paths.mjs";
import { readVersioned, writeVersioned } from "./versioned-file.mjs";

export function readState(root, id) {
  const state = readVersioned(statePath(root, id));
  if (!state) throw new Error(`unknown run: ${id}`);
  if (!KINDS.includes(state.kind) || !Array.isArray(state.stages) || !Array.isArray(state.tempBefore)) {
    throw new Error(`corrupted state for run ${id}`);
  }
  return state;
}

export const writeState = (root, id, state) => writeVersioned(statePath(root, id), state);

export const newState = (kind, tempBefore) => ({ kind, stages: [], tempBefore });

export function recordStage(state, { stage, started, dispatchId }) {
  return { ...state, stages: [...state.stages, { stage, started, dispatchId }] };
}
