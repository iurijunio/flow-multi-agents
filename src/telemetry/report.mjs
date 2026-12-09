// Token report of one run, per role, plus a hint when the coordinator costs more than the workers.
import { claudeUsage } from "./claude.mjs";
import { opencodeUsage } from "./opencode.mjs";
import { piUsage } from "./pi.mjs";
import { billable, formatUsage } from "./usage.mjs";

const READERS = { pi: piUsage, opencode: opencodeUsage };

// A reader that fails (tool changed its format, no sqlite) must not stop `close`: say so, per role.
function line(label, read) {
  try {
    const usage = read();
    return { label, usage, text: usage ? `${label}: ${formatUsage(usage)} (${usage.sessions} session(s))` : `${label}: no data found` };
  } catch (error) {
    return { label, usage: null, text: `${label}: unavailable (${error.message})` };
  }
}

/** `state` is the run state; `config` the harness config. */
export function tokensReport(root, state, config) {
  if (!state.startedAt) return "run has no start time (created before token tracking); nothing to report";
  const window = { since: state.startedAt, until: state.closedAt ?? Infinity };
  const where = state.worktree?.path ?? root;
  const rows = [line("coordinator (claude, with its subagents)", () => claudeUsage(root, window))];
  for (const [role, { agent }] of Object.entries(config.roles)) rows.push(line(`${role} (${agent})`, () => READERS[agent]?.(where, window) ?? null));
  const [coordinator, ...workers] = rows;
  const workerTotal = workers.reduce((sum, row) => sum + (row.usage ? billable(row.usage) : 0), 0);
  const hint = coordinator.usage && workerTotal > 0 && billable(coordinator.usage) > workerTotal
    ? ["HINT: the coordinator used more tokens than all workers; check long reads, repeated reports or work done by hand, then `note coordinator tokens <what>`."]
    : [];
  return [...rows.map((row) => row.text), ...hint].join("\n");
}
