// Policy (pure): which worker session a stage talks to.
// Feature: the run's own implementer session. Bugfix: the standing implementer session, replaced when
// the configured agent or model changes, or after RUNS_PER_SESSION runs.
import { STAGES } from "./stages.mjs";

const isImplementer = (stage) => STAGES[stage].role === "implementer";

export const RUNS_PER_SESSION = 3;

/** Why the standing session cannot take this run, or null. A run it already works on keeps it. */
export function retirement(standing, { id, role }) {
  if (standing.runs.includes(id)) return null;
  if (standing.agent !== role.agent || standing.model !== role.model) return "the implementer agent or model changed";
  return standing.runs.length >= RUNS_PER_SESSION ? `it already served ${RUNS_PER_SESSION} runs` : null;
}

/** Dispatch id to send the stage to, or null when a new worker must be started. */
export function reusableDispatch(state, stage, standing, { id, role }) {
  if (!isImplementer(stage)) return null;
  if (state.kind !== "bugfix") {
    return state.stages.find((entry) => isImplementer(entry.stage) && entry.dispatchId)?.dispatchId ?? null;
  }
  return standing && !retirement(standing, { id, role }) ? standing.dispatchId : null;
}

/** The standing session to remember after run `id` reached `dispatchId`. */
export function nextStanding(standing, { id, role, dispatchId, terminal }) {
  if (standing?.dispatchId !== dispatchId) return { dispatchId, terminal, agent: role.agent, model: role.model, runs: [id] };
  return { ...standing, runs: [...new Set([...standing.runs, id])] };
}

export const remembersStanding = (state, stage) => state.kind === "bugfix" && isImplementer(stage);

export const releasesStanding = (standingDispatch, releasedIds) =>
  standingDispatch !== null && releasedIds.includes(standingDispatch);
