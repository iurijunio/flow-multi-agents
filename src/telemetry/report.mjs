// Token report of one run, per role, plus a hint when the coordinator costs more than the workers.
import { adapterOf } from "../adapters/index.mjs";
import { ROLES } from "../roles/roles.mjs";
import { billable, formatUsage } from "./usage.mjs";

// A reader that fails (tool changed its format, no sqlite) must not stop `close`: say so, per role.
function line(label, read) {
  try {
    const usage = read();
    return { label, usage, text: usage ? `${label}: ${formatUsage(usage)} (${usage.sessions} session(s))` : `${label}: no data found` };
  } catch (error) {
    return { label, usage: null, text: `${label}: unavailable (${error.message})` };
  }
}

/** `state` is the run state; `config` the harness config. The coordinator works in the project root. */
export function tokensReport(root, state, config) {
  if (!state.startedAt) return "run has no start time (created before token tracking); nothing to report";
  const window = { since: state.startedAt, until: state.closedAt ?? Infinity };
  const rowOf = (role) => line(`${role} (${config.roles[role].agent})`, () => adapterOf(config, role).usage(role === "coordinator" ? root : state.worktree?.path ?? root, window));
  const coordinator = rowOf("coordinator");
  const workers = ROLES.filter((role) => role !== "coordinator").map(rowOf);
  const rows = [coordinator, ...workers];
  const workerTotal = workers.reduce((sum, row) => sum + (row.usage ? billable(row.usage) : 0), 0);
  const hint = coordinator.usage && workerTotal > 0 && billable(coordinator.usage) > workerTotal
    ? ["HINT: the coordinator used more tokens than all workers; check long reads, repeated reports or work done by hand, then `note coordinator tokens <what>`."]
    : [];
  return [...rows.map((row) => row.text), ...hint].join("\n");
}
